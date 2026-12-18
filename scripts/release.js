import {execFileSync} from 'node:child_process';
import {createHash,createPublicKey,verify} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {setTimeout as pause} from 'node:timers/promises';
import {installer, newer, stable} from '../ui/updates.js';

const linux = 'omw-server-linux-x86_64.tar.gz';
const archive = 'Oh-My-Workspace-arm64.app.tar.gz';
const files = [installer, linux, archive, 'latest.json'];
// Verify the CLI's prehashed Minisign payload and its authenticated comment
// before publishing. The native updater independently verifies on each Mac.
export function verifyArchive(data, signature, publicKey, version) {
  const decode = s => Buffer.from(s,'base64');
  const lines = s => decode(s).toString('utf8').trimEnd().split(/\r?\n/);
  const pub = decode(lines(publicKey)[1] || '');
  const [,encoded,comment,global] = lines(signature);
  const sig = decode(encoded || '');
  if (pub.length!==42 || sig.length!==74 || sig.toString('ascii',0,2)!=='ED' ||
      !pub.subarray(2,10).equals(sig.subarray(2,10)) || !comment?.startsWith('trusted comment: ') || !global) {
    throw Error('签名格式错误或公钥不匹配');
  }
  const key = createPublicKey({format:'der',type:'spki',key:Buffer.concat([
    Buffer.from('302a300506032b6570032100','hex'),pub.subarray(10)
  ])});
  const signed = comment.slice('trusted comment: '.length);
  const body = sig.subarray(10);
  if (!verify(null,createHash('blake2b512').update(data).digest(),key,body) ||
      !verify(null,Buffer.concat([body,Buffer.from(signed)]),key,decode(global)) ||
      signed.split('\t').find(f=>f.startsWith('version:')) !== `version:${version}`) {
    throw Error('更新包签名或签名版本不匹配');
  }
}
export function manifest(tag, signature) {
  if (!stable(tag) || !signature.trim()) throw Error('版本或更新签名无效');
  const url = `https://github.com/oh-my-coco/oh-my-workspace/releases/download/${tag}/${archive}`;
  return {version:tag.slice(1),platforms:{'darwin-aarch64':{url,signature:signature.trim()}}};
}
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
  const {version,plugins} = JSON.parse(readFileSync('src-tauri/tauri.conf.json','utf8'));
  const signature = readFileSync(archive+'.sig','utf8').trim();
  verifyArchive(readFileSync(archive),signature,plugins.updater.pubkey,version);
  const update = manifest(tag,signature);
  writeFileSync('latest.json',JSON.stringify(update,null,2)+'\n');
  const digests = Object.fromEntries(files.map(name => [name,
    'sha256:' + createHash('sha256').update(readFileSync(name)).digest('hex')]));
  const before = list();
  requireNewTag(tag,version,before);
  if (!before.some(r => published(r) && r.tag_name === tag)) {
    const notes = `v0.1.9 界面改用 daisyUI 5 官方暗色主题，页面更紧凑、标题加粗；点击服务器卡片弹出详情对话框，不再在列表中展开。窗口保持竖屏 9:16，保存并连接成功后密码自动存入 macOS 钥匙串，启动时自动连接可单独开启。\n\n从 v0.1.8 升级只需更新 Mac 客户端。若从 v0.1.7 或更早版本升级，请同时使用新版 Linux 服务端安装包，并重新输入一次密码；从 v0.1.4 或更早版本还需先下载 DMG，将应用放入「应用程序」。Mac 版支持后台下载并验证更新，只有点击「重启并更新」才会安装。[安装与迁移说明](https://github.com/oh-my-coco/oh-my-workspace/blob/${tag}/README.md)\n\nMac：Apple 芯片，macOS 13+，临时签名，未经过 Apple 公证。Linux：x86_64。\n\nSHA-256:\n\n` + files.map(name => `- ${name}: \`${digests[name].slice(7)}\``).join('\n');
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
