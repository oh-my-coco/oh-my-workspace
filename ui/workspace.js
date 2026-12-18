import { reactive } from 'vue'
import { display, profile, restore, save, remove } from './model.js'
import { startupTarget } from './updates.js'
import { same } from './draft.js'
import { zh } from './zh.js'
const key = 'workspace.hosts.v1'
const offline = () => ({ state: 'offline', reports: [] })
export function workspace(invoke, storage, notice) {
  let generation = 0,
    polling = false,
    lost = false
  const list = restore(storage.getItem(key))
  const m = reactive({
    list,
    id: list[0]?.id,
    data: offline(),
    busy: '',
    fault: '',
    get selected() {
      return m.list.find((p) => p.id === m.id)
    },
    get active() {
      return display(m.data).active
    },
    select,
    start,
    refresh,
    connect,
    disconnect,
    change,
    scan,
    erase,
    operate,
    recheck() {
      if (m.active) void invoke('recheck').catch(() => {})
    },
  })
  function select(item, data = offline()) {
    m.id = item?.id
    m.data = data
    generation++
  }
  async function operate(label, fn, minor = false) {
    if (m.busy) return
    generation++
    m.busy = label
    try {
      return await fn()
    } catch (e) {
      const msg = typeof e === 'string' ? e : e.message || zh.failed
      if (minor) notice(msg, true)
      else m.fault = msg
    } finally {
      m.busy = ''
    }
  }
  function start(version) {
    return operate('autoLogin', async () => {
      const snapshot = await invoke('snapshot')
      if (snapshot) {
        const item = m.list.find((x) => x.id === snapshot[0])
        if (item) return select(item, snapshot[1])
        await invoke('disconnect')
      }
      const item = startupTarget(storage, version, m.list)
      if (!item) return
      select(item)
      if (item.remember && item.username)
        select(item, await invoke('auto_connect', { endpoint: item }))
    })
  }
  async function refresh() {
    if (polling || m.busy || !m.active) return
    polling = true
    const ticket = generation
    try {
      const result = await invoke('snapshot')
      if (ticket !== generation) return
      if (!result) m.data = offline()
      else if (result[0] === m.id) m.data = result[1]
      lost = false
    } catch {
      if (!lost && ticket === generation) notice(zh.lost, true)
      lost = true
    } finally {
      polling = false
    }
  }
  function connect({ endpoint, password = null, target = null }) {
    return operate(m.active ? 'saving' : 'connecting', async () => {
      const old = m.list.find((p) => p.id === endpoint.id)
      // Restore preserves legacy flags. Only a successful login upgrades an old record.
      endpoint = profile({ ...endpoint, remember: true })
      const next = await invoke('connect', { endpoint, password, target })
      const item = profile({ ...endpoint, pin: next.identity })
      m.list = save(m.list, item)
      select(item, next)
      try {
        storage.setItem(key, JSON.stringify(m.list))
      } catch {
        m.fault = zh.storage
        return true
      }
      if (old?.remember && (old.username !== item.username || old.legacy)) {
        try {
          await invoke('forget', { endpoint: old })
        } catch {
          m.fault = zh.cleanup
        }
      }
      return true
    })
  }
  function disconnect() {
    return operate('disconnect', async () => {
      await invoke('disconnect')
      select(m.selected)
    })
  }
  function change(route) {
    return operate(
      'switching',
      async () => {
        m.data = await invoke('switch_route', { id: m.id, route })
      },
      true,
    )
  }
  function scan(endpoint, password, draft = false) {
    return operate(
      'testing',
      async () => {
        const reports = await invoke('test_connection', {
          endpoint,
          password: password || null,
        })
        if (!draft) {
          const rest = (m.data.reports || []).filter(
            (a) => !reports.some((b) => same(a.route, b.route)),
          )
          m.data.reports = rest.concat(reports)
        }
        return reports
      },
      true,
    )
  }
  function erase() {
    return operate('remove', async () => {
      const item = m.selected
      if (!item || m.active) return
      if (item.remember) await invoke('forget', { endpoint: item })
      const next = remove(m.list, item.id)
      try {
        storage.setItem(key, JSON.stringify(next))
      } catch {
        throw Error(zh.notSaved)
      }
      m.list = next
      select(next[0])
      return true
    })
  }
  return m
}
