import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path) =>
  readFileSync(new URL('../' + path, import.meta.url), 'utf8')
test('the packaged page has the controls and the native commands it uses', () => {
  const page = read('ui/index.html')
  const js =
    read('ui/workspace.js') +
    read('ui/App.vue') +
    read('ui/components/UpdateControl.vue')
  const rust = read('src-tauri/src/main.rs')
  const config = JSON.parse(read('src-tauri/tauri.conf.json'))
  const pkg = JSON.parse(read('package.json'))
  const css = read('ui/app.css')
  assert.equal(config.plugins?.updater?.requireSignedVersion, true)
  // generate_context! references serde_json directly for non-empty plugin settings.
  const dependencies = read('src-tauri/Cargo.toml')
    .split('[dependencies]')[1]
    .split(/\n\[/)[0]
  assert.match(dependencies, /^serde_json\s*=/m)
  assert.match(page, /src="\.\/app.js"/)
  assert.match(page, /data-theme="dark"/)
  assert.match(read('ui/app.js'), /mount\(['"]#app['"]\)/)
  assert.match(read('ui/zh.js'), /重启并更新/)
  assert.match(css, /@plugin 'daisyui'/)
  assert.match(css, /themes: dark --default/)
  assert.ok(pkg.devDependencies.daisyui, 'daisyUI 依赖')
  for (const name of ['reka-ui', 'vue-sonner', 'class-variance-authority', 'cn'])
    assert.equal(pkg.dependencies?.[name], undefined, name + ' 已移除')
  assert.equal(pkg.dependencies?.['vee-validate'], undefined)
  assert.ok(!js.includes('配对码'))
  for (const cmd of [
    'connect',
    'auto_connect',
    'switch_route',
    'recheck',
    'test_connection',
    'forget',
    'disconnect',
    'snapshot',
    'app_version',
    'open_release',
    'prepare_update',
    'install_update',
  ]) {
    assert.match(js, new RegExp(`invoke\\(\\s*['\"]${cmd}['\"]`))
    assert.ok(rust.includes(`fn ${cmd}(`))
  }
})
