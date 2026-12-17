function profile(input) {
  const {id} = input;
  const name = input.name.trim();
  const host = input.host.trim();
  const port = Number(input.port);
  if (!id || typeof id !== 'string' || !name || name.length > 40) throw Error('请输入服务器名称，最多 40 个字。');
  const parts = host.split('.');
  if (parts.length !== 4 || parts.some(p => !/^(0|[1-9]\d{0,2})$/.test(p) || Number(p) > 255)) {
    throw Error('请输入 IPv4 地址，不用加 http:// 或端口。');
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('端口范围为 1 到 65535。');
  return {id, name, host, port};
}

export function save(list, input) {
  const item = profile(input);
  if (!list.some(p => p.id === item.id)) return [...list, item];
  return list.map(p => p.id === item.id ? item : p);
}
export const remove = (list, id) => list.filter(p => p.id !== id);
export function restore(json) {
  try { return JSON.parse(json).map(profile); } catch { return []; }
}

const states = {
  offline: ['未连接', '连接服务器'], connecting: ['正在连接', '取消连接'],
  connected: ['已连接', '断开连接'], reconnecting: ['正在重连', '停止重连'],
  rejected: ['配对失败', '重新连接', '身份验证失败，请核对服务器地址和配对码。'],
  unreachable: ['连接失败', '重新连接', '收不到 Agent 的响应，请检查地址、端口和网络。']
};
export function display({state, ms}) {
  const [label, action, error] = states[state] || states.offline;
  const latency = state === 'connected' ? (ms === 0 ? '< 1 ms' : `${ms} ms`) : '—';
  return {label, action, error, latency, active: ['connecting','connected','reconnecting'].includes(state)};
}
