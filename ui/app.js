import {updater,beforeRestart,cancelRestart,startupTarget} from './updates.js';
import {profile, save, remove, restore, display} from './model.js';

const $ = id => document.getElementById(id);
const storageKey = 'workspace.hosts.v1';
const invoke = window.__TAURI__?.core.invoke;
let list = restore(localStorage.getItem(storageKey));
let selected = list[0];
let editing, draftId, dragged;
let busy = false, generation = 0;
let data = {state:'offline'};
const active = () => display(data).active;
const address = r => `${r.host}:${r.port}`;
const same = (a,b) => !!a && !!b && address(a) === address(b);
const delay = ms => display({state:'connected',ms}).latency;
const rows = () => [...$('routes').children];
function node(tag,text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function message(error='',notice='') {
  $('error').textContent = error;
  $('notice').textContent = notice;
}
function renderList() {
  $('list').replaceChildren();
  $('empty').hidden = list.length !== 0;
  for (const item of list) {
    const button = node('button','');
    const label = item.routes.length > 1 ? `${item.routes.length} 条线路` : item.routes[0].host;
    button.append(node('strong',item.name),node('small',label));
    button.setAttribute('aria-current',String(item.id === selected?.id));
    button.onclick = () => show(item);
    $('list').append(button);
  }
}
function lock() {
  for (const el of document.querySelectorAll('main button,main input')) el.disabled = busy;
  for (const el of document.querySelectorAll('#add,#list button,#delete')) el.disabled = busy || active();
  $('auto').disabled = busy || !$('remember').checked;
  $('loginPass').disabled = busy || $('keyField').hidden;
  $('addRoute').disabled = busy || rows().length >= 8;
  rows().forEach((row,i,all) => {
    const [,up,down,,del] = row.querySelectorAll('button');
    up.disabled = busy || !i;
    down.disabled = busy || i === all.length-1;
    del.disabled = busy || all.length === 1;
  });
}
async function operation(fn) {
  if (busy) return;
  busy = true; generation++; message(); lock();
  try {
    if (!invoke) throw Error('请在 Mac 客户端中操作。');
    await fn();
  } catch(e) {
    message(typeof e === 'string' ? e : e.message || '操作失败，请重试。');
  } finally { busy = false; lock(); }
}
function status(next) {
  data = next;
  const view = display(data);
  document.body.dataset.state = data.state;
  $('state').textContent = view.label;
  $('latency').textContent = view.latency;
  $('action').textContent = selected.username ? view.action : '补充账号';
  $('keyField').hidden = active() || !selected.username;
  $('loginPass').required = !selected.remember;
  $('loginPass').placeholder = selected.remember ? '留空使用钥匙串，输入新密码可替换' : '输入 Agent 密码';
  $('hint').textContent = active() ? (data.current ? '已加密 · 每 3 秒检测一次' : '正在按优先级重试') : '自动按线路顺序连接';
  $('policy').textContent = data.manual ? '本次手动' : '自动 · 按优先级';
  $('resume').hidden = !data.manual;
  $('scan').hidden = !selected.username;
  const route = selected.routes.find(r => same(r,data.current));
  $('address').textContent = route ? `${route.name} · ${address(route)}` : `${selected.routes.length} 条线路`;
  $('lines').replaceChildren();
  for (const r of selected.routes) {
    const line = node('div','');
    const current = same(r,data.current);
    const report = data.reports?.find(p => same(p.route,r));
    const info = node('div','');
    info.append(node('strong',r.name),node('small',address(r)));
    info.title = address(r);
    line.className = 'line ' + (current ? 'current' : report?.error ? 'failed' : report ? 'ok' : '');
    const result = node('span',current ? view.latency : report ? report.error || delay(report.ms) : '未检测');
    const test = node('button','检测');
    test.hidden = !selected.username;
    test.onclick = () => scan(r);
    const action = node(current ? 'b' : 'button',current ? '使用中' : '切换');
    action.hidden = !active();
    if (!current) action.onclick = () => switchTo(r,line,result);
    line.append(info,result,test,action);
    $('lines').append(line);
  }
  lock();
}
function show(item,next={state:'offline'}) {
  selected = item; editing = null;
  $('password').value = $('loginPass').value = '';
  $('editor').hidden = true; $('detail').hidden = false;
  $('title').textContent = item.name;
  message(); renderList(); status(next);
}
function options() {
  if (!$('remember').checked) $('auto').checked = false;
  const sameUser = editing?.username && editing.username === $('username').value.trim();
  const reusable = sameUser && (active() || (editing.remember && $('remember').checked))
    && !(!editing.remember && $('remember').checked);
  $('password').required = !reusable;
  $('password').placeholder = reusable ? '留空沿用原密码' : '输入 Agent 密码';
  $('tip').textContent = $('remember').checked ? '密码存入 macOS 钥匙串。最多自动连接一台服务器。' : '勾选记住密码后，可设置启动时自动连接。';
  lock();
}
function addRoute(r) {
  const row = $('routeRow').content.firstElementChild.cloneNode(true);
  row.original = r;
  const [name,host,port] = row.querySelectorAll('input');
  const [grip,up,down,test,del] = row.querySelectorAll('button');
  name.value = r?.name ?? (rows().length === 1 ? '外网' : `备用 ${rows().length}`);
  host.value = r?.host ?? '';
  port.value = r?.port ?? rows()[0]?.querySelector('[type=number]').value ?? 18746;
  grip.ondragstart = e => {
    if (busy) return e.preventDefault();
    dragged = row; e.dataTransfer.setData('text/plain','route'); e.dataTransfer.effectAllowed = 'move';
  };
  grip.ondragend = () => { dragged = null; rows().forEach(x => x.classList.remove('over')); };
  row.ondragover = e => { if (dragged && !busy) { e.preventDefault(); row.classList.add('over'); } };
  row.ondragleave = () => row.classList.remove('over');
  row.ondrop = e => {
    e.preventDefault(); row.classList.remove('over');
    if (!dragged || dragged === row || busy) return;
    if (rows().indexOf(dragged) < rows().indexOf(row)) row.after(dragged); else row.before(dragged);
    dragged = null; lock();
  };
  up.onclick = () => { row.previousElementSibling.before(row); lock(); };
  down.onclick = () => { row.nextElementSibling.after(row); lock(); };
  del.onclick = () => { row.remove(); lock(); };
  test.onclick = () => testDraft([row]);
  $('routes').append(row); lock();
  if (!r) host.focus();
}
function edit(item) {
  editing = item; draftId = item?.id ?? crypto.randomUUID();
  message(); $('password').value = $('loginPass').value = '';
  $('detail').hidden = true; $('editor').hidden = false;
  $('formTitle').textContent = item ? '编辑服务器' : '添加服务器';
  $('submit').textContent = active() ? '保存' : '保存并连接';
  $('cancel').hidden = !selected;
  $('name').value = item?.name ?? '';
  $('username').value = item?.username ?? '';
  $('remember').checked = !!item?.remember; $('auto').checked = !!item?.auto;
  $('routes').replaceChildren();
  (item?.routes ?? [{name:'内网',host:'',port:18746}]).forEach(addRoute);
  options(); $('name').focus();
}
function draft(lines) {
  const routes = lines.map(row => {
    const [name,host,port] = [...row.querySelectorAll('input')].map(x => x.value);
    return {name,host,port};
  });
  return profile({...editing,id:draftId,name:$('name').value,username:$('username').value,
    remember:$('remember').checked,auto:$('auto').checked,routes});
}
function testDraft(lines) {
  void operation(async () => {
    const endpoint = draft(lines);
    const outputs = lines.map(row => row.querySelector('output'));
    outputs.forEach(o => { o.className = 'pending'; o.textContent = '检测中…'; });
    try {
      const reports = await invoke('test_connection',{endpoint,password:$('password').value || null});
      reports.forEach(({ms,error},i) => {
        outputs[i].className = error ? 'failed' : '';
        outputs[i].textContent = error || `连接成功 · ${delay(ms)}`;
      });
    } finally { outputs.forEach(o => { if (o.className === 'pending') o.textContent = ''; }); }
  });
}
function persist(next) {
  localStorage.setItem(storageKey,JSON.stringify(next)); list = next;
}
async function connect(endpoint,password) {
  const old = list.find(x => x.id === endpoint.id);
  message('',active() ? '正在保存…' : '正在按优先级连接…');
  const index = editing && data.current ? rows().findIndex(row => same(row.original,data.current)) : -1;
  const changed = endpoint.routes[index];
  const target = changed && !same(changed,data.current) ? changed : null;
  const next = await invoke('connect',{endpoint,password,target});
  const item = profile({...endpoint,pin:next.identity});
  const updated = save(list,item);
  try { persist(updated); } catch {
    list = updated; show(item,next);
    throw Error('已连接，但本机配置写入失败。请检查存储空间并重新保存。');
  }
  show(item,next);
  if (old?.remember && (!item.remember || old.username !== item.username || old.legacy)) {
    try { await invoke('forget',{endpoint:old}); }
    catch { message('已保存，但旧密码未清除，请在钥匙串中检查。'); }
  }
}
function switchTo(route,line,result) {
  void operation(async () => {
    if (line) { line.className = 'line pending'; result.textContent = '切换中…'; }
    try { status(await invoke('switch_route',{id:selected.id,route})); }
    catch(e) { status(data); throw e; }
  });
}
function scan(route) {
  void operation(async () => {
    const routes = route ? [route] : selected.routes;
    const endpoint = {...selected,routes};
    const password = active() ? null : $('loginPass').value || null;
    message('','正在验证线路…');
    const reports = await invoke('test_connection',{endpoint,password});
    const rest = (data.reports || []).filter(p => !routes.some(r => same(r,p.route)));
    status({...data,reports:[...rest,...reports]});
    message(reports.filter(p => p.error).map(p => `${address(p.route)}：${p.error}`).join('；'),
      `检测完成，${reports.filter(p => !p.error).length}/${routes.length} 条可用`);
  });
}
$('editor').oninput = () => {
  message(); options(); rows().forEach(r => r.querySelector('output').textContent = '');
};
$('addRoute').onclick = () => addRoute();
$('add').onclick = () => edit();
$('edit').onclick = () => edit(selected);
$('cancel').onclick = () => show(selected,data);
$('test').onclick = () => testDraft(rows());
$('scan').onclick = () => scan();
$('resume').onclick = () => switchTo(null);
$('editor').onsubmit = e => {
  e.preventDefault(); void operation(() => connect(draft(rows()),$('password').value || null));
};
$('pair').onsubmit = e => {
  e.preventDefault();
  if (!selected.username) return edit(selected);
  void operation(async () => {
    if (active()) { await invoke('disconnect'); show(selected); }
    else await connect(selected,$('loginPass').value || null);
  });
};
$('delete').onclick = () => {
  $('confirm').returnValue = '';
  $('confirm').showModal();
};
$('confirm').onclose = () => {
  if ($('confirm').returnValue !== 'remove') return;
  void operation(async()=>{
    if (selected.remember) await invoke('forget',{endpoint:selected});
    persist(remove(list,selected.id));
    selected=list[0]; renderList();
    if (selected) show(selected); else edit();
  });
};
async function refresh() {
  if (busy || !active() || !$('editor').hidden) return;
  const ticket = generation;
  try {
    const snapshot = await invoke('snapshot');
    if (ticket !== generation || !$('editor').hidden) return;
    const next = snapshot?.[1] ?? {state:'offline'};
    if (JSON.stringify(next) !== JSON.stringify(data)) status(next);
  } catch { message('暂时无法读取连接状态。'); }
}
async function notifyUpdate() {
  const current = await invoke('app_version');
  $('version').textContent = `v${current}`;
  const panel = $('updatePanel'), status = $('updateStatus'), bar = $('updateProgress');
  const dialog = $('update');
  panel.hidden = false;
  function prompt() {
    if (busy || $('confirm').open || dialog.open) return;
    const warning = !$('editor').hidden ? '未保存的编辑会丢失。' : '';
    const connection = !active() ? '' : selected.remember ? '重启后会尝试重新连接当前服务器。' : '未记住密码，重启后需手动连接。';
    $('updateInfo').textContent = `更新包已验证。${connection}${warning}选择「稍后再说」可继续使用当前版本。`;
    dialog.showModal();
  }
  const manager = updater((cmd,args) => {
    if (cmd === 'install_update') {
      beforeRestart(localStorage,args.version,active() ? selected : null);
      return invoke(cmd,args).catch(error => { cancelRestart(localStorage); throw error; });
    }
    const progress = new window.__TAURI__.core.Channel();
    progress.onmessage = ([bytes,total]) => {
      if (manager.phase() !== 'checking') return;
      bar.hidden = false;
      if (total) {
        bar.value = Math.min(100,Math.floor(bytes*100/total));
        status.textContent = bar.value === 100 ? '正在验证更新…' : `正在下载更新 · ${bar.value}%`;
      } else {
        bar.removeAttribute('value');
        status.textContent = `正在下载 · ${(bytes/1048576).toFixed(1)} MB`;
      }
    };
    return invoke('prepare_update',{progress});
  },({state,version,detail}) => {
    bar.hidden = true;
    panel.className = state;
    status.disabled = ['checking','installing'].includes(state);
    $('download').hidden = state !== 'error';
    status.textContent = ({checking:'正在检查更新…',current:'已是最新版 · 再次检查',
      ready:`v${version} 已就绪 · 查看更新`,installing:'正在安装并重启…',error:detail})[state];
    if (state === 'ready') {
      $('available').textContent = `v${version}`;
      if (detail !== 'later' && $('editor').hidden && document.hasFocus()) prompt();
    }
  });
  status.onclick = () => manager.phase() === 'ready' ? prompt() : manager.check();
  $('later').onclick = () => { dialog.close(); manager.later(); };
  $('restart').onclick = () => {
    if (busy || manager.phase() !== 'ready') return;
    dialog.close();
    void operation(() => manager.install());
  };
  $('download').onclick = () => invoke('open_release').catch(() => {
    status.textContent = '无法打开浏览器，请稍后重试';
  });
  await manager.check();
}

renderList();
if (selected) show(selected); else edit();
if (invoke) {
  void operation(async () => {
    const snapshot = await invoke('snapshot');
    if (snapshot) {
      const item = list.find(p => p.id === snapshot[0]);
      if (item) return show(item,snapshot[1]);
      await invoke('disconnect');
    }
    const target = startupTarget(localStorage,await invoke('app_version'),list);
    if (target) {
      show(target);
      if (!target.remember || !target.username) return;
      message('','正在自动连接…');
      const next = await invoke('auto_connect',{endpoint:target});
      show(target,next);
    }
  });
  setInterval(refresh,1000);
  window.addEventListener('online',() => { if (active()) void invoke('recheck').catch(()=>{}); });
  void notifyUpdate().catch(()=>{});
}
