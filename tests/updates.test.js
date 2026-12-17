import test from 'node:test';
import assert from 'node:assert/strict';
import {checkUpdate} from '../ui/updates.js';

const release = {tag_name:'v0.1.10', draft:false, prerelease:false,
  assets:[{name:'Oh-My-Workspace-arm64.dmg',state:'uploaded',size:120}]};
const respond = data => async (url,opts) => {
  assert.equal(url,'https://api.github.com/repos/oh-my-coco/oh-my-workspace/releases/latest');
  assert.equal(opts.credentials,'omit');
  return Response.json(data);
};

test('only newer stable releases with a ready Mac installer are offered', async () => {
  assert.equal(await checkUpdate('0.1.9',respond(release)), 'v0.1.10');
  for (const version of ['0.1.10','0.2.0','1.0.0']) {
    assert.equal(await checkUpdate(version,respond(release)),null);
  }
  for (const patch of [{draft:true},{prerelease:true},{assets:[]},{tag_name:'v1.0.0-beta'},
      {tag_name:'v9.0.0/elsewhere'},{assets:[{...release.assets[0],state:'starter'}]}]) {
    assert.equal(await checkUpdate('0.1.1',respond({...release,...patch})),null);
  }
});
test('offline, invalid responses and rate limiting never block startup',async () => {
  for (const request of [async()=>{throw Error('offline')},async()=>new Response('',{status:403}),
    async()=>new Response('not JSON'), respond(null)]) {
    assert.equal(await checkUpdate('0.1.1',request),null);
  }
});
