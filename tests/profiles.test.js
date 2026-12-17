import {test} from 'node:test';
import assert from 'node:assert/strict';
import {save, remove, restore, display} from '../ui/model.js';

const input = {id:'one', name:' Linux ', host:'10.0.0.12', port:'18746', code:'not for storage'};
test('only persist name, address, port and id; edit and remove by id', () => {
  const list = save([], input);
  assert.deepEqual(list, [{id:'one',name:'Linux',host:'10.0.0.12',port:18746}]);
  const updated = save(list, {...input, name:'Studio'});
  assert.equal(updated.length,1);
  assert.equal(restore(JSON.stringify(updated))[0].name,'Studio');
  assert.deepEqual(remove(updated,'one'),[]);
  assert.deepEqual(restore('bad data'),[]);
});
test('only one automatic login, no stored secrets or implicit auto-login',()=>{
  const first = save([], {...input,username:'alice',password:'not persisted',remember:true,auto:true});
  assert.equal(first[0].auto,true);
  assert.ok(!JSON.stringify(first).includes('not persisted'));
  const second = save(first,{...input,id:'two',username:'bob',remember:true,auto:true});
  assert.deepEqual(second.map(x=>x.auto),[false,true]);
  assert.equal(restore(JSON.stringify([{...input,username:'a',auto:true}]))[0].auto,false);
  assert.throws(()=>save([],{...input,username:'bad spaces'}));
});
test('invalid endpoints are not saved' , () => {
  for(const patch of [{host:'http://localhost'},{host:'256.0.0.1'},{port:0},{port:65536},{name:' '}]) {
    assert.throws(() => save([], {...input,...patch}));
  }
});
test('no stale delay on disconnect or reconnect', () => {
  assert.equal(display({state:'connected',ms:0}).latency,'< 1 ms');
  assert.equal(display({state:'connected',ms:7}).latency,'7 ms');
  for(const state of ['offline','connecting','reconnecting','unreachable','rejected']) {
    assert.equal(display({state,ms:7}).latency,'—');
  }
});
