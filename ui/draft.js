import { profile } from './model.js'
import { zh } from './zh.js'
export const address = (r) => `${r.host}:${r.port}`
export const same = (a, b) => !!a && !!b && address(a) === address(b)
export function newRoute(name, port = 18746) {
  return { key: crypto.randomUUID(), name, port, host: '' }
}
export function draftFor(item) {
  return {
    id: crypto.randomUUID(),
    name: '',
    username: '',
    auto: false,
    ...item,
    remember: true,
    password: '',
    routes: item
      ? item.routes.map((r) => ({
          ...r,
          key: crypto.randomUUID(),
          original: { ...r },
        }))
      : [newRoute(zh.lan)],
  }
}
export function reusable(d, old, active) {
  return (
    !!old?.username &&
    old.username === d.username.trim() &&
    (active || (old.remember && d.remember)) &&
    !(d.remember && !old.remember)
  )
}
export function submission(d, current, active, old, one) {
  const routes = one ? [one] : d.routes
  const endpoint = profile({ ...d, routes })
  if (!d.password && !reusable(d, old, active)) throw Error(zh.enter)
  const changed =
    endpoint.routes[routes.findIndex((r) => same(r.original, current))]
  return {
    endpoint,
    password: d.password || null,
    target: changed && !same(changed, current) ? changed : null,
  }
}
