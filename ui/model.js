export function route(input) {
  const name = input.name.trim();
  const host = input.host.trim().toLowerCase();
  const port = Number(input.port);
  const parts = host.split('.');
  const ip = parts.length === 4 && parts.every(p => /^(0|[1-9]\d{0,2})$/.test(p) && Number(p) <= 255)
    && !['0.0.0.0','255.255.255.255'].includes(host) && !(+parts[0] >= 224 && +parts[0] <= 239);
  const dns = host.length <= 253 && /[a-z]/.test(host) && parts.every(p => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(p));
  if (!name || name.length > 24) throw Error('请为每条线路填写名称，最多 24 个字。');
  if (!ip && !dns) throw Error(`${name}：请填 IPv4 地址或域名，不要加协议、端口或路径。`);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error(`${name}：端口范围为 1 到 65535。`);
  return {name,host,port};
}
export function profile(input) {
  const {id} = input;
  const name = input.name.trim();
  if (!id || typeof id !== 'string' || !name || name.length > 40) throw Error('请输入服务器名称，最多 40 个字。');
  const old = input.routes === undefined;
  const routes = old ? [route({...input,name:'默认线路'})] : input.routes.map(route);
  if (!routes.length || routes.length > 8) throw Error('请保留 1–8 条线路。');
  if (new Set(routes.map(r => `${r.host}:${r.port}`)).size !== routes.length) throw Error('线路的地址和端口不能重复。');
  const item = {id,name,routes};
  if (input.username === undefined) return item;
  const username = input.username.trim();
  if (!/^[a-zA-Z0-9_.-]{1,64}$/.test(username)) throw Error('账号限 1–64 位英文字母、数字、点、横线或下划线。');
  const remember = input.remember === true;
  if (input.pin !== undefined) {
    if (!/^[0-9a-f]{64}$/.test(input.pin)) throw Error('服务器身份记录无效。');
    item.pin = input.pin;
  } else if (old || input.legacy) {
    const {host,port} = old ? routes[0] : route({...input.legacy,name:'原地址'});
    item.legacy = {host,port};
  }
  return {...item,username,remember,auto:remember && input.auto === true};
}

export function save(list, input) {
  const item = profile(input);
  const others = item.auto ? list.map(p => p.auto ? {...p,auto:false} : p) : list;
  if (!others.some(p => p.id === item.id)) return [...others,item];
  return others.map(p => p.id === item.id ? item : p);
}
export const remove = (list, id) => list.filter(p => p.id !== id);
export function restore(json) {
  try { return JSON.parse(json).flatMap(row => {
    try { return [profile(row)]; } catch { return []; }
  }); } catch { return []; }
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
