import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {setTimeout as pause} from 'node:timers/promises';
import {installer, newer, stable} from '../ui/updates.js';

const published = r => !r.draft && !r.prerelease && stable(r.tag_name);
export function requireNewTag(tag, version, releases) {
  if (!stable(tag) || tag !== `v${version}`) throw Error('标签和应用版本不符');
  if (releases.some(r => published(r) && newer(r.tag_name,tag))) {
    throw Error('已有更高版本，拒绝覆盖最新版');
  }
}

export function oldInstallers(releases, latest, tag, digest) {
  const ready = latest.assets.some(a => a.name === installer && a.state === 'uploaded' &&
    a.size > 0 && a.digest === digest);
  if (!published(latest) || latest.tag_name !== tag || !ready) {
    throw Error('新版安装包尚未确认，保留全部旧包');
  }
  return releases.filter(r => published(r) && newer(tag,r.tag_name))
    .flatMap(r => r.assets.filter(a => a.name === installer).map(a => a.id));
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
  const digest = 'sha256:' + createHash('sha256').update(readFileSync(installer)).digest('hex');
  const before = list();
  requireNewTag(tag,version,before);
  if (!before.some(r => published(r) && r.tag_name === tag)) {
    const notes = `适用于 Apple 芯片 Mac，macOS 13 或更高。下载下方 DMG，退出旧版后拖入“应用程序”替换。开发版使用临时签名，未经过 Apple 公证。\n\n启动时会检查更新，不会自动安装。\n\nDMG SHA-256: \`${digest.slice(7)}\``;
    console.log(gh('release','create',tag,installer,'--verify-tag','--latest',
      '--title',`Oh My Workspace ${tag}`,'--notes',notes));
  }
  // A rerun may finish cleanup, but must never replace an existing release.
  for (let attempt=1; ; attempt++) {
    let ids;
    try {
      const latest = JSON.parse(gh('api',`${api}/latest`));
      ids = oldInstallers(list(),latest,tag,digest);
    } catch (error) {
      if (attempt >= 5) throw error;
      await pause(3000);
      continue;
    }
    for (const id of ids) {
      if (!Number.isSafeInteger(id)) throw Error('无效的安装包编号');
      gh('api','--method','DELETE',`${api}/assets/${id}`);
    }
    if (ids.length && oldInstallers(list(),JSON.parse(gh('api',`${api}/latest`)),tag,digest).length) {
      throw Error('旧安装包清理未完成');
    }
    console.log(`${tag} 已确认，清理 ${ids.length} 个旧安装包`);
    return;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await publish();
