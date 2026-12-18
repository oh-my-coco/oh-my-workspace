import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
test('固定竖屏，打包加载构建后的客户端', () => {
  const { app, build } = JSON.parse(readFileSync('src-tauri/tauri.conf.json'))
  const w = app.windows[0]
  assert.equal(w.width * 16, w.height * 9)
  assert.equal(w.resizable, false)
  assert.equal(w.maximizable, false)
  assert.equal(build.frontendDist, '../dist')
  assert.equal(build.beforeBuildCommand, 'npm run build')
})
