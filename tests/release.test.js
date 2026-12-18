import test from 'node:test';
import assert from 'node:assert/strict';
import {oldInstallers, requireNewTag} from '../scripts/release.js';
import {installer} from '../ui/updates.js';
import * as release from '../scripts/release.js';
import {readFileSync} from 'node:fs';
test('release signs only the app archive and verifies before publishing',()=>{
  const flow=readFileSync(new URL('../.github/workflows/macos.yml',import.meta.url),'utf8');
  assert.equal((flow.match(/secrets\.OMW_UPDATER_PRIVATE_KEY/g)||[]).length,1);
  assert.ok(flow.includes('signer sign --app-version'));
  assert.equal(typeof release.verifyArchive,'function');
  assert.throws(()=>release.verifyArchive(Buffer.from('wrong'),'bad','bad','0.1.5'));
});
test('signed manifest pins the arm64 package to its exact release',()=>{
  assert.equal(typeof release.manifest,'function');
  assert.throws(()=>release.manifest('v0.1.5',''));
  assert.throws(()=>release.manifest('v0.1.5-beta','sig'));
  const m=release.manifest('v0.1.5','sig\n');
  assert.equal(m.version,'0.1.5');
  assert.deepEqual(m.platforms['darwin-aarch64'],{signature:'sig',url:'https://github.com/oh-my-coco/oh-my-workspace/releases/download/v0.1.5/Oh-My-Workspace-arm64.app.tar.gz'});
});

const asset = {name:installer, state:'uploaded', size:50, id:7};
const latest = {tag_name:'v0.1.10', assets:[asset], draft:false, prerelease:false};
const server = {...asset, id:9, name:'omw-server-linux-x86_64.tar.gz', digest:'sha256:def'};
const old = {...latest, tag_name:'v0.1.9',assets:[{...asset,id:6},{id:8,name:'other.zip'},{...server,id:5}]};
test('never publish an older version or a version different from the app',()=>{
  assert.doesNotThrow(()=> requireNewTag('v0.1.10','0.1.10',[old]));
  assert.throws(()=>requireNewTag('v0.1.9','0.1.9',[latest]));
  assert.throws(()=>requireNewTag('v0.1.10','0.1.9',[]));
  assert.throws(()=>requireNewTag('v0.1.10-rc','0.1.10-rc',[]));
});
test('only remove older Mac installers after the new release and its digest are confirmed',()=>{
  const list = [old,latest,{...old,draft:true},{...old,prerelease:true},{...old,tag_name:'unrelated'}];
  const updates = ['Oh-My-Workspace-arm64.app.tar.gz','latest.json'].map((name,i)=>({...asset,id:i+10,name,digest:'sha256:'+i}));
  const ready = {...latest,assets:[{...asset,digest:'sha256:abc'},server,...updates]};
  const digests = Object.fromEntries(ready.assets.map(a=>[a.name,a.digest]));
  for(const missing of ready.assets) {
    assert.throws(()=>oldInstallers(list,{...ready,assets:ready.assets.filter(a=>a!==missing)},latest.tag_name,digests));
    assert.throws(()=>oldInstallers(list,ready,latest.tag_name,{...digests,[missing.name]:'bad'}));
  }
  assert.deepEqual(oldInstallers([{...old,assets:updates}],ready,latest.tag_name,digests),[10,11]);
  assert.deepEqual(oldInstallers(list,ready,latest.tag_name,digests),[6,5]);
  assert.throws(()=>oldInstallers(list,{...ready,assets:[ready.assets[0]]},latest.tag_name,digests));
  for(const bad of [latest,old,{...ready,draft:true},{...ready,assets:[]},{...ready,tag_name:'v0.1.11'}]) {
    assert.throws(()=>oldInstallers(list,bad,latest.tag_name,digests));
  }
});
