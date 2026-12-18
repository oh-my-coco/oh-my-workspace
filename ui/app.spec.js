import { test, expect, vi, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { zh } from './zh'
let wrapper
const key = 'workspace.hosts.v1'
const route = { host: 'studio.test', port: 18746, name: 'LAN' }
const profile = {
  name: 'Studio',
  username: 'dev',
  id: 'one',
  remember: true,
  auto: false,
  pin: 'a'.repeat(64),
  routes: [route],
}
const buttons = () => [...document.querySelectorAll('button')]
const btn = (s) =>
  buttons().find(
    (b) =>
      b.textContent.replace(/\s+/g, ' ').trim() === s ||
      b.getAttribute('aria-label') === s,
  )
async function press(node) {
  node.click()
  await flushPromises()
  await flushPromises()
}
async function click(s) {
  const b = btn(s)
  expect(b, s).toBeTruthy()
  await press(b)
}
async function openServer(name = profile.name) {
  const card = buttons().find(
    (b) =>
      b.getAttribute('aria-haspopup') === 'dialog' &&
      b.textContent.includes(name),
  )
  expect(card, 'server card ' + name).toBeTruthy()
  await press(card)
}
async function enter(selector, value) {
  const e = document.querySelector(selector)
  expect(e, selector).toBeTruthy()
  e.value = value
  e.dispatchEvent(new Event('input', { bubbles: true }))
  await flushPromises()
}
async function boot(list = [], api = () => null) {
  localStorage.clear()
  localStorage.setItem(key, JSON.stringify(list))
  const invoke = vi.fn(async (c, a) =>
    c === 'app_version' ? '0.1.6' : api(c, a),
  )
  window.__TAURI__ = { core: { invoke, Channel: class {} } }
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  wrapper = mount((await import('./App.vue')).default, {
    attachTo: document.body,
    global: {
      plugins: [createI18n({ legacy: false, locale: 'zh', messages: { zh } })],
    },
  })
  await flushPromises()
  await flushPromises()
  return invoke
}
afterEach(() => {
  wrapper?.unmount()
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  delete window.__TAURI__
})
test('首次进入直接添加，取消不写配置', async () => {
  await boot()
  await click(zh.add)
  expect(
    document.querySelector('[role=dialog] input[type=password]'),
  ).toBeTruthy()
  await click(zh.addRoute)
  expect(
    document.querySelectorAll('input[aria-label="线路名称"]'),
  ).toHaveLength(2)
  await click(zh.cancel)
  expect(localStorage.getItem(key)).toBe('[]')
})
test('点击服务器卡片弹出详情对话框，不在列表中展开线路', async () => {
  await boot([profile])
  expect(document.querySelector('[role=dialog]')).toBeFalsy()
  expect(document.body.textContent).not.toContain(route.host)
  await openServer()
  const dialog = document.querySelector('[role=dialog]')
  expect(dialog).toBeTruthy()
  expect(dialog.textContent).toContain(zh.details)
  expect(dialog.textContent).toContain(route.host)
  await click(zh.close)
  expect(document.querySelector('[role=dialog]')).toBeFalsy()
})
test('删除先确认，取消不访问钥匙串，确认后移除', async () => {
  const api = await boot([profile])
  await openServer()
  await click(zh.remove)
  expect(document.querySelector('[role=alertdialog]').textContent).toContain(
    zh.question,
  )
  await click(zh.cancel)
  expect(api).not.toHaveBeenCalledWith('forget', expect.anything())
  await click(zh.remove)
  await click(zh.confirm)
  expect(api).toHaveBeenCalledWith('forget', { endpoint: profile })
  expect(localStorage.getItem(key)).toBe('[]')
  expect(document.querySelector('[role=dialog]')).toBeFalsy()
})
test('更新就绪稍后不安装，重新打开确认才安装', async () => {
  const api = await boot([], (c) => (c === 'prepare_update' ? '0.2.0' : null))
  if (!btn(zh.later)) await click(zh.updateReady)
  await click(zh.later)
  expect(api.mock.calls.some(([c]) => c === 'install_update')).toBe(false)
  await click(zh.updateReady)
  await click(zh.restart)
  expect(api).toHaveBeenCalledWith('install_update', { version: '0.2.0' })
})

test('已保存服务器从钥匙串连接、单测、切换、恢复自动、断开', async () => {
  const backup = { name: 'WAN', host: 'public.test', port: 18748 }
  const item = { ...profile, routes: [route, backup] }
  const snapshot = {
    identity: item.pin,
    current: route,
    ms: 3,
    state: 'connected',
    manual: false,
    reports: [],
  }
  const api = await boot([item], (cmd, args) => {
    if (cmd === 'connect') return snapshot
    if (cmd === 'test_connection') return [{ route: backup, ms: 15 }]
    if (cmd === 'switch_route')
      return { ...snapshot, current: args.route || route, manual: !!args.route }
    return null
  })
  await openServer()
  await click(zh.connect)
  expect(api).toHaveBeenCalledWith('connect', {
    endpoint: item,
    password: null,
    target: null,
  })
  await click(zh.check + ' WAN')
  expect(document.body.textContent).toContain('15 ms')
  await click(zh.switchTo)
  expect(api).toHaveBeenCalledWith('switch_route', {
    id: item.id,
    route: backup,
  })
  await click(zh.restore)
  expect(api).toHaveBeenCalledWith('switch_route', { id: item.id, route: null })
  await click(zh.disconnect)
  expect(btn(zh.connect)).toBeTruthy()
})
test('编辑失败不关表单；重试后只保存规范化配置，不含密码', async () => {
  let fail = true
  const api = await boot([profile], (c) => {
    if (c === 'connect') {
      if (fail) throw 'auth'
      return {
        state: 'connected',
        identity: profile.pin,
        current: route,
        ms: 3,
      }
    }
  })
  await openServer()
  await click(zh.edit)
  await enter('#password', 'test-only')
  await click(zh.submit)
  expect(document.querySelector('[role=alertdialog]').textContent).toContain(
    'auth',
  )
  await click(zh.ok)
  expect(document.querySelector('#password').value).toBe('test-only')
  fail = false
  await click(zh.submit)
  expect(api).toHaveBeenCalledWith('connect', {
    endpoint: profile,
    password: 'test-only',
    target: null,
  })
  expect(localStorage.getItem(key)).not.toContain('test-only')
  await openServer()
  expect(btn(zh.disconnect)).toBeTruthy()
})
test('正在编辑时更新就绪不抢焦点，取消后可手动打开', async () => {
  let ready
  const api = await boot([], (c, a) => {
    if (c === 'prepare_update') return new Promise((r) => (ready = r))
  })
  await click(zh.add)
  api.mock.calls
    .find(([c]) => c === 'prepare_update')[1]
    .progress.onmessage([50, 100])
  await flushPromises()
  expect(document.body.textContent).toContain('50%')
  ready('0.2.0')
  await flushPromises()
  expect(btn(zh.restart)).toBeFalsy()
  await click(zh.cancel)
  await click(zh.updateReady)
  expect(btn(zh.restart)).toBeTruthy()
})

test('打开新建窗口并取消后不保留上一个表单密码', async () => {
  await boot([profile])
  await openServer()
  await enter('#loginPass', 'transient')
  await click(zh.close)
  await click(zh.add)
  await click(zh.cancel)
  await openServer()
  expect(document.querySelector('#loginPass').value).toBe('')
})
test.each([false, true])(
  '新建自动保存密码，自动连接独立选择：%s',
  async (auto) => {
    const api = await boot([], (cmd) => {
      if (cmd === 'test_connection') return [{ route, ms: 2 }]
      if (cmd === 'connect')
        return {
          identity: profile.pin,
          state: 'connected',
          current: route,
          ms: 4,
        }
    })
    await click(zh.add)
    await enter('#name', 'Studio')
    await enter('#username', 'dev')
    await enter('#password', 'transient')
    await enter('[aria-label="IP 地址或域名"]', route.host)
    const toggle = document.querySelector('#auto')
    expect(toggle.disabled).toBe(false)
    expect(document.querySelector('[aria-label="记住密码"]')).toBeFalsy()
    expect(toggle.checked).toBe(false)
    if (auto) {
      toggle.click()
      await flushPromises()
    }
    await click(zh.test)
    expect(api.mock.calls.some(([c]) => c === 'test_connection')).toBe(true)
    expect(localStorage.getItem(key)).toBe('[]')
    await click(zh.submit)
    const [row] = JSON.parse(localStorage.getItem(key))
    expect(row).toMatchObject({
      username: 'dev',
      pin: profile.pin,
      remember: true,
      auto,
    })
    expect(localStorage.getItem(key)).not.toContain('transient')
  },
)

test('单线路只填地址和端口，多线路才需要排序、删除和单独检测', async () => {
  await boot()
  await click(zh.add)
  const dialog = document.querySelector('[role=dialog]')
  expect(dialog.textContent).not.toContain('Agent')
  expect(dialog.querySelector('label[for=username]').textContent).toBe('账号')
  expect(dialog.querySelector('label[for=password]').textContent).toBe('密码')
  expect(dialog.querySelector('label[for^=port-]').textContent).toBe('端口')
  for (const key of ['drag', 'up', 'down', 'removeRoute'])
    expect(btn(zh[key])).toBeFalsy()
  await click(zh.addRoute)
  for (const key of ['drag', 'up', 'down', 'removeRoute'])
    expect(btn(zh[key])).toBeTruthy()
  await click(zh.down)
  expect(dialog.querySelector('[aria-label="线路名称"]').value).toBe(zh.wan)
  await click(zh.removeRoute)
  await click(zh.confirm)
  expect(btn(zh.drag)).toBeFalsy()
})
test('服务器分组直接展示登录账号且不回填密码', async () => {
  await boot([profile])
  const section = document.querySelector('section')
  expect(section.textContent).toContain('账号')
  expect(section.textContent).toContain(profile.username)
  expect(section.textContent).not.toContain('Agent')
  expect(document.querySelector('#loginPass')).toBeFalsy()
  await openServer()
  expect(document.querySelector('#loginPass').value).toBe('')
})

test('旧档案未保存密码：验证失败不改记录，再次连接成功才启用钥匙串', async () => {
  const old = { ...profile, remember: false }
  let fail = true
  const api = await boot([old], (c) => {
    if (c === 'connect') {
      if (fail) throw 'error'
      return { state: 'connected', identity: old.pin, current: route, ms: 1 }
    }
  })
  await openServer()
  const input = document.querySelector('#loginPass')
  expect(input.placeholder).toBe(zh.enter)
  await enter('#loginPass', 'test-only')
  await click(zh.connect)
  expect(JSON.parse(localStorage.getItem(key))[0].remember).toBe(false)
  await click(zh.ok)
  fail = false
  await click(zh.connect)
  expect(api).toHaveBeenCalledWith('connect', {
    endpoint: profile,
    password: 'test-only',
    target: null,
  })
  expect(JSON.parse(localStorage.getItem(key))).toEqual([profile])
})
