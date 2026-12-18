import { zh } from './zh.js'
export function route(input) {
  const name = input.name.trim()
  const host = input.host.trim().toLowerCase()
  const port = Number(input.port)
  const parts = host.split('.')
  const ip =
    parts.length === 4 &&
    parts.every((p) => /^(0|[1-9]\d{0,2})$/.test(p) && Number(p) <= 255) &&
    !['0.0.0.0', '255.255.255.255'].includes(host) &&
    !(+parts[0] >= 224 && +parts[0] <= 239)
  const dns =
    host.length <= 253 &&
    /[a-z]/.test(host) &&
    parts.every((p) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(p))
  if (!name || name.length > 24) throw Error(zh.routeRequired)
  if (!ip && !dns) throw Error(`${name}：${zh.invalidHost}`)
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw Error(`${name}：${zh.invalidPort}`)
  return { name, host, port }
}
export function profile(input) {
  const { id } = input
  const name = input.name.trim()
  if (!id || typeof id !== 'string' || !name || name.length > 40)
    throw Error(zh.invalidName)
  const old = input.routes === undefined
  const routes = old
    ? [route({ ...input, name: zh.defaultRoute })]
    : input.routes.map(route)
  if (!routes.length || routes.length > 8) throw Error(zh.range)
  if (new Set(routes.map((r) => `${r.host}:${r.port}`)).size !== routes.length)
    throw Error(zh.duplicate)
  const item = { id, name, routes }
  if (input.username === undefined) return item
  const username = input.username.trim()
  if (!/^[a-zA-Z0-9_.-]{1,64}$/.test(username)) throw Error(zh.invalidUser)
  const remember = input.remember === true
  if (input.pin !== undefined) {
    if (!/^[0-9a-f]{64}$/.test(input.pin)) throw Error(zh.badPin)
    item.pin = input.pin
  } else if (old || input.legacy) {
    const { host, port } = old
      ? routes[0]
      : route({ ...input.legacy, name: zh.original })
    item.legacy = { host, port }
  }
  return { ...item, username, remember, auto: remember && input.auto === true }
}

export function save(list, input) {
  const item = profile(input)
  const others = item.auto
    ? list.map((p) => (p.auto ? { ...p, auto: false } : p))
    : list
  if (!others.some((p) => p.id === item.id)) return [...others, item]
  return others.map((p) => (p.id === item.id ? item : p))
}
export const remove = (list, id) => list.filter((p) => p.id !== id)
export function restore(json) {
  try {
    return JSON.parse(json).flatMap((row) => {
      try {
        return [profile(row)]
      } catch {
        return []
      }
    })
  } catch {
    return []
  }
}

const states = {
  offline: [zh.offline, zh.connect],
  connecting: [zh.connecting, zh.stopConnect],
  connected: [zh.connected, zh.disconnect],
  reconnecting: [zh.reconnecting, zh.stop],
  rejected: [zh.rejected, zh.reconnect, zh.authError],
  unreachable: [zh.unreachable, zh.reconnect, zh.networkError],
}
export function display({ state, ms }) {
  const [label, action, error] = states[state] || states.offline
  const latency =
    state === 'connected' ? (ms === 0 ? '< 1 ms' : `${ms} ms`) : '—'
  return {
    label,
    action,
    error,
    latency,
    active: ['connecting', 'connected', 'reconnecting'].includes(state),
  }
}
