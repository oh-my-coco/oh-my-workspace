import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const line = { host: 'home.test', name: 'LAN', port: 10001 },
  backup = { ...line, host: 'wan.test' }
const saved = {
  id: 'one',
  name: 'Demo',
  username: 'user',
  pin: 'a'.repeat(64),
  remember: true,
  auto: true,
  routes: [line, backup],
}
test('在线编辑按原线路跟踪目标，拖动后也不误用备用地址', async () => {
  assert.ok(existsSync('ui/draft.js'), '需要独立的编辑草稿')
  const { draftFor, submission } = await import('../ui/draft.js')
  const d = draftFor(saved)
  d.routes.reverse()
  d.routes[1].host = 'LAN.test'
  d.password = 'temporary'
  const payload = submission(d, line, true)
  assert.equal(payload.target.host, 'lan.test')
  assert.equal(saved.routes[0].host, 'home.test')
  assert.ok(!JSON.stringify(payload.endpoint).includes('temporary'))
  assert.deepEqual(Object.keys(payload.target).sort(), ['host', 'name', 'port'])
  d.routes.pop()
  assert.equal(submission(d, line, true).target, null)
})
