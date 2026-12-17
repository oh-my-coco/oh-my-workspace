import test from 'node:test';
import assert from 'node:assert/strict';
import {oldInstallers, requireNewTag} from '../scripts/release.js';
import {installer} from '../ui/updates.js';

const asset = {name:installer, state:'uploaded', size:50, id:7};
const latest = {tag_name:'v0.1.10', assets:[asset], draft:false, prerelease:false};
const agent = {...asset, id:9, name:'omw-agent-linux-x86_64.tar.gz', digest:'sha256:def'};
const old = {...latest, tag_name:'v0.1.9',assets:[{...asset,id:6},{id:8,name:'other.zip'},{...agent,id:5}]};
test('never publish an older version or a version different from the app',()=>{
  assert.doesNotThrow(()=> requireNewTag('v0.1.10','0.1.10',[old]));
  assert.throws(()=>requireNewTag('v0.1.9','0.1.9',[latest]));
  assert.throws(()=>requireNewTag('v0.1.10','0.1.9',[]));
  assert.throws(()=>requireNewTag('v0.1.10-rc','0.1.10-rc',[]));
});
test('only remove older Mac installers after the new release and its digest are confirmed',()=>{
  const list = [old,latest,{...old,draft:true},{...old,prerelease:true},{...old,tag_name:'unrelated'}];
  const ready = {...latest,assets:[{...asset,digest:'sha256:abc'},agent]};
  const digests = {[installer]:'sha256:abc',[agent.name]:agent.digest};
  assert.deepEqual(oldInstallers(list,ready,latest.tag_name,digests),[6,5]);
  assert.throws(()=>oldInstallers(list,{...ready,assets:[ready.assets[0]]},latest.tag_name,digests));
  for(const bad of [latest,old,{...ready,draft:true},{...ready,assets:[]},{...ready,tag_name:'v0.1.11'}]) {
    assert.throws(()=>oldInstallers(list,bad,latest.tag_name,digests));
  }
});
