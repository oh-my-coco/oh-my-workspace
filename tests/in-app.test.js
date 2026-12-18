import test from 'node:test';
import assert from 'node:assert/strict';
import * as updates from '../ui/updates.js';
test('更新重启只恢复原来的服务器一次，不改默认连接',()=>{
  const list=[{id:'office',auto:true,remember:true,username:'a'},{id:'home',remember:true,username:'b'}];
  const values=new Map();
  const store={setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k),removeItem:k=>values.delete(k)};
  updates.beforeRestart(store,'0.1.6',list[1]);
  assert.equal(updates.startupTarget(store,'0.1.6',list),list[1]);
  assert.equal(updates.startupTarget(store,'0.1.6',list),list[0]);
  updates.beforeRestart(store,'0.1.6',null);
  assert.equal(updates.startupTarget(store,'0.1.6',list),undefined);
  updates.beforeRestart(store,'0.1.6',list[1]);
  assert.equal(updates.startupTarget(store,'0.1.6',[list[0]]),undefined);
  updates.beforeRestart(store,'0.1.6',list[1]);
  assert.equal(updates.startupTarget(store,'0.1.5',list),list[0]);
});

test('download waits for confirmation; later and double clicks cannot trigger extra installs', async()=>{
  const calls=[];
  const manager=updates.updater(async cmd=>{
    calls.push(cmd);
    if(cmd==='prepare_update') return '0.1.6';
  },()=>{});
  await manager.install();
  await Promise.all([manager.check(),manager.check()]);
  manager.later();
  assert.deepEqual(calls,['prepare_update']);
  assert.equal(manager.phase(),'ready');
  await Promise.all([manager.install(),manager.install()]);
  assert.deepEqual(calls,['prepare_update','install_update']);
});
test('failed verification cannot install and can be retried',async()=>{
  const calls=[];
  const manager=updates.updater(async cmd=>{
    calls.push(cmd);
    if(calls.length===1) throw Error('signature');
    return null;
  },()=>{});
  await manager.check();
  assert.equal(manager.phase(),'error');
  await manager.install();
  await manager.check();
  assert.equal(manager.phase(),'current');
  assert.deepEqual(calls,['prepare_update','prepare_update']);
});
