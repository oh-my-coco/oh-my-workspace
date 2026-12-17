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
  // v0.1.1 addresses remain editable but never auto-connect until configured.
  if (input.username === undefined) return {id,name,host,port};
  const username = input.username.trim();
  if (!/^[a-zA-Z0-9_.-]{1,64}$/.test(username)) throw Error('账号限 1–64 位英文字母、数字、点、横线或下划线。');
  const remember = input.remember === true;
  return {id,name,host,port,username,remember,auto:remember && input.auto === true};
}

export function save(list, input) {
  const item = profile(input);
  const others = item.auto ? list.map(p => p.auto ? {...p,auto:false} : p) : list;
  if (!others.some(p => p.id === item.id)) return [...others,item];
  return others.map(p => p.id === item.id ? item : p);
}
export const remove = (list, id) => list.filter(p => p.id !== id);
export function restore(json) {
  try { return JSON.parse(json).map(profile); } catch { return []; }
}

const states = {
  offline: ['未连接', '连接服务器'], connecting: ['正在连接', '取消连接'],
  connected: ['已连接', '断开连接'], reconnecting: ['正在重连', '停止重连'],
  rejected: ['登录失败', '重新连接', '请核对 Agent 账号和密码。'],
  unreachable: ['连接失败', '重新连接', '收不到 Agent 的响应，请检查地址、端口和网络。']
};
export function display({state, ms}) {
  const [label, action, error] = states[state] || states.offline;
  const latency = state === 'connected' ? (ms === 0 ? '< 1 ms' : `${ms} ms`) : '—';
  return {label, action, error, latency, active: ['connecting','connected','reconnecting'].includes(state)};
}
