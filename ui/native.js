import { zh } from './zh'
export const getNative = () => window.__TAURI__?.core
export async function invoke(command, args) {
  const core = getNative()
  if (!core) throw Error(zh.native)
  return core.invoke(command, args)
}
