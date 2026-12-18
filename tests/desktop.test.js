import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL('../'+path, import.meta.url),'utf8');
test('the packaged page has the controls and the native commands it uses', () => {
  const page = read('ui/index.html');
  const js = read('ui/app.js') + read('ui/updates.js');
  const rust = read('src-tauri/src/main.rs');
  const config = JSON.parse(read('src-tauri/tauri.conf.json'));
  assert.equal(config.plugins?.updater?.requireSignedVersion,true);
  // generate_context! references serde_json directly for non-empty plugin settings.
  const dependencies = read('src-tauri/Cargo.toml').split('[dependencies]')[1].split(/\n\[/)[0];
  assert.match(dependencies,/^serde_json\s*=/m);
  assert.match(page,/重启并更新/);
  assert.match(page, /type="password"/);
  assert.match(page, /src="app.js"/);
  for (const id of ['username','password','remember','auto','test','routes','addRoute','lines','scan','resume']) assert.ok(page.includes(`id="${id}"`));
  assert.ok(!page.includes('配对码'));
  for (const [,id] of js.matchAll(/\$\('([\w-]+)'\)/g)) assert.ok(page.includes(`id="${id}"`),id);
  for (const cmd of ['connect','auto_connect','switch_route','recheck','test_connection','forget','disconnect','snapshot','app_version','open_release','prepare_update','install_update']) {
    assert.ok(js.includes(`invoke('${cmd}'`));
    assert.ok(rust.includes(`fn ${cmd}(`));
  }
});