import { test, expect, vi } from 'vitest'

const route = { name: 'LAN', host: 'home.test', port: 18746 }
const saved = {
  id: 'demo',
  name: 'Home',
  routes: [route],
  username: 'dev',
  remember: true,
  auto: true,
  pin: 'b'.repeat(64),
}
const key = 'workspace.hosts.v1'
const online = {
  state: 'connected',
  ms: 5,
  current: route,
  identity: saved.pin,
}
async function setup(invoke) {
  localStorage.clear()
  localStorage.setItem(key, JSON.stringify([saved]))
  const { workspace } = await import('./workspace.js')
  return workspace(invoke, localStorage, vi.fn())
}
test('静默启动不写密码，失败换线保留连接，断开后忽略迟到快照', async () => {
  let late
  const api = vi
    .fn()
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce(online)
    .mockRejectedValueOnce('failed')
    .mockImplementationOnce(() => new Promise((r) => (late = r)))
    .mockResolvedValueOnce(null)
  const m = await setup(api)
  await m.start('0.1.6')
  expect(api.mock.calls[1]).toEqual(['auto_connect', { endpoint: saved }])
  expect(m.active).toBe(true)
  await m.change(route)
  expect(m.data).toEqual(online)
  const p = m.refresh()
  await m.disconnect()
  late(['demo', online])
  await p
  expect(m.active).toBe(false)
})
