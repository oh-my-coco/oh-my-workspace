import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {setTimeout as pause} from 'node:timers/promises';
import {installer, newer, stable} from '../ui/updates.js';

const linux = 'omw-agent-linux-x86_64.tar.gz';
const files = [installer, linux];
const published = r => !r.draft && !r.prerelease && stable(r.tag_name);
export function requireNewTag(tag, version, releases) {
  if (!stable(tag) || tag !== `v${version}`) throw Error('标签和应用版本不符');
  if (releases.some(r => published(r) && newer(r.tag_name,tag))) {
    throw Error('已有更高版本，拒绝覆盖最新版');
  }
}

export function oldInstallers(releases, latest, tag, digests) {
  const ready = files.every(name => digests[name] && latest.assets.some(a =>
    a.name === name && a.state === 'uploaded' && a.size > 0 && a.digest === digests[name]));
  if (!published(latest) || latest.tag_name !== tag || !ready) {
    throw Error('新版安装包尚未确认，保留全部旧包');
  }
  return releases.filter(r => published(r) && newer(tag,r.tag_name))
    .flatMap(r => r.assets.filter(a => files.includes(a.name)).map(a => a.id));
}

const gh = (...args) => execFileSync('gh',args,{encoding:'utf8',maxBuffer:32*1024*1024});
const api = 'repos/oh-my-coco/oh-my-workspace/releases';
function list() {
  const releases = [];
  for (let page = 1; ; page++) {
    const batch = JSON.parse(gh('api',`${api}?per_page=100&page=${page}`));
    releases.push(...batch);
    if (batch.length < 100) return releases;
  }
}

async function publish() {
  const tag = process.env.GITHUB_REF_NAME;
  const {version} = JSON.parse(readFileSync('src-tauri/tauri.conf.json','utf8'));
  const digests = Object.fromEntries(files.map(name => [name,
    'sha256:' + createHash('sha256').update(readFileSync(name)).digest('hex')]));
  const before = list();
  requireNewTag(tag,version,before);
  if (!before.some(r => published(r) && r.tag_name === tag)) {
    const notes = `启动自动连接改为静默读取钥匙串，不再重复写入密码。若提示自动连接已暂停，请留空密码框，点「连接服务器」，确认应用可信后在系统弹窗选择「始终允许」。无需重装 Linux Agent。[安装与迁移说明](https://github.com/oh-my-coco/oh-my-workspace/blob/${tag}/README.md)\n\nMac：Apple 芯片，macOS 13+，临时签名，未经过 Apple 公证。Linux：x86_64。\n\nSHA-256:\n\n` + files.map(name => `- ${name}: \`${digests[name].slice(7)}\``).join('\n');
    console.log(gh('release','create',tag,...files,'--verify-tag','--latest',
      '--title',`Oh My Workspace ${tag}`,'--notes',notes));
  }
  // A rerun may finish cleanup, but must never replace an existing release.
  for (let attempt=1; ; attempt++) {
    let ids;
    try {
      const latest = JSON.parse(gh('api',`${api}/latest`));
      ids = oldInstallers(list(),latest,tag,digests);
    } catch (error) {
      if (attempt >= 5) throw error;
      await pause(3000);
      continue;
    }
    for (const id of ids) {
      if (!Number.isSafeInteger(id)) throw Error('无效的安装包编号');
      gh('api','--method','DELETE',`${api}/assets/${id}`);
    }
    if (ids.length && oldInstallers(list(),JSON.parse(gh('api',`${api}/latest`)),tag,digests).length) {
      throw Error('旧安装包清理未完成');
    }
    console.log(`${tag} 已确认，清理 ${ids.length} 个旧安装包`);
    return;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await publish();
