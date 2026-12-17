import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL('../'+path, import.meta.url),'utf8');
test('the packaged page has the controls and the native commands it uses', () => {
  const page = read('ui/index.html');
  const js = read('ui/app.js');
  const rust = read('src-tauri/src/main.rs');
  assert.match(page, /type="password"/);
  assert.match(page, /src="app.js"/);
  for (const [,id] of js.matchAll(/\$\('([\w-]+)'\)/g)) assert.ok(page.includes(`id="${id}"`),id);
  for (const cmd of ['connect','disconnect','snapshot','app_version','open_release']) {
    assert.ok(js.includes(`invoke('${cmd}'`));
    assert.ok(rust.includes(`fn ${cmd}(`));
  }
});
