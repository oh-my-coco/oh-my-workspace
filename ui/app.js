import {checkUpdate} from './updates.js';
import {save, remove, restore, display} from './model.js';

const $ = id => document.getElementById(id);
const storageKey = 'workspace.hosts.v1';
const invoke = window.__TAURI__?.core.invoke;
let list = restore(localStorage.getItem(storageKey));
let selected = list[0];
let editing;
let busy = false;
let active = false;
let timer;
let generation = 0;

function renderList() {
  $('list').replaceChildren();
  $('empty').hidden = list.length !== 0;
  for (const item of list) {
    const button = document.createElement('button');
    const title = document.createElement('strong');
    const host = document.createElement('small');
    title.textContent = item.name;
    host.textContent = item.host;
    button.append(title,host);
    button.title = item.name + ' · ' + item.host;
    button.setAttribute('aria-current', String(item.id === selected?.id));
    button.onclick = () => show(item);
    $('list').append(button);
  }
}

function lock() {
  for (const button of document.querySelectorAll('aside button,.tools button')) button.disabled = active || busy;
  for (const field of document.querySelectorAll('main form input,main form button')) field.disabled = busy;
  $('auto').disabled = busy || !$('remember').checked;
  $('loginPass').disabled = busy || $('keyField').hidden;
}
function message(error='',notice='') {
  $('error').textContent = error;
  $('notice').textContent = notice;
}
function status(data) {
  const view = display(data);
  active = view.active;
  document.body.dataset.state = data.state;
  $('state').textContent = view.label;
  $('latency').textContent = view.latency;
  $('action').textContent = selected?.username ? view.action : '补充账号';
  $('keyField').hidden = active || !selected?.username;
  $('loginPass').required = !selected?.remember;
  $('loginPass').placeholder = selected?.remember ? '留空使用钥匙串，输入新密码可替换' : '输入 Agent 密码';
  $('hint').textContent = ({connected:'已加密 · 每 3 秒检测一次', connecting:'正在验证账号和密码…',
    reconnecting:'网络中断，正在自动重试…'})[data.state] || (!selected?.username ? '旧记录需要补充 Agent 账号。' :
    selected.remember ? '密码由 macOS 钥匙串保管。' : '本次密码不会保存。');
  message(view.error);
  lock();
}
function show(item) {
  selected = item;
  $('password').value = $('loginPass').value = '';
  $('editor').hidden = true;
  $('detail').hidden = false;
  $('title').textContent = item.name;
  $('address').textContent = `${item.username ? item.username+'@' : ''}${item.host}:${item.port}`;
  renderList();
  status({state:'offline'});
}
const sameAccount = (a,b) => a && a.host===b.host && a.port===Number(b.port) && a.username===b.username;
const fields = () => ({host:$('host').value.trim(),port:$('port').value,username:$('username').value.trim()});
function options() {
  if (!$('remember').checked) $('auto').checked=false;
  $('auto').disabled = !$('remember').checked;
  const saved=editing?.remember && sameAccount(editing,fields()) && $('remember').checked;
  $('password').required=!saved;
  $('password').placeholder=saved ? '留空使用钥匙串' : '输入 Agent 密码';
  $('tip').textContent = $('remember').checked ? '密码存入 macOS 钥匙串。最多自动连接一台服务器。' :
    '勾选记住密码后，可设置启动时自动连接。';
}
function edit(item) {
  editing = item;
  message();
  $('password').value = $('loginPass').value = '';
  $('detail').hidden = true;
  $('editor').hidden = false;
  $('formTitle').textContent = item ? '编辑服务器' : '添加服务器';
  $('cancel').hidden = !selected;
  $('name').value = item?.name ?? '';
  $('host').value = item?.host ?? '';
  $('port').value = item?.port ?? 18746;
  $('username').value = item?.username ?? '';
  $('remember').checked = !!item?.remember;
  $('auto').checked = !!item?.auto;
  options();
  $('name').focus();
}
$('editor').oninput = () => {message();options();};
function persist(next) {
  localStorage.setItem(storageKey, JSON.stringify(next));
  list = next;
}
async function operation(fn) {
  if (busy) return;
  message(); busy = true; lock();
  try {
    if (!invoke) throw Error('请在 Mac 客户端中操作。');
    await fn();
  } catch (e) {
    if (!$('detail').hidden && !active) status({state:'offline'});
    message(typeof e==='string' ? e : e.message || '操作失败，请重试。');
  } finally {busy=false;lock();}
}
$('add').onclick = () => edit();
$('edit').onclick = () => edit(selected);
$('cancel').onclick = () => show(selected);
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
async function refresh(version) {
  try {
    const result = await invoke('snapshot');
    if (version!==generation) return;
    if (!result) return status({state:'offline'});
    const [id,data] = result;
    if (selected?.id!==id) {
      const item=list.find(p=>p.id===id);
      if (!item) { await invoke('disconnect'); return status({state:'offline'}); }
      show(item);
    }
    status(data);
  } catch {
    if (version!==generation) return;
    status({state:'reconnecting'});
    message('暂时读不到连接状态。');
  }
  if (active) timer=setTimeout(()=>refresh(version),800);
}
async function connect(endpoint,password,next) {
  const version=++generation;
  clearTimeout(timer);
  if (next) $('submit').textContent='正在连接…';
  else status({state:'connecting'});
  try {
    await invoke('connect',{endpoint,password,remember:!!endpoint.remember});
  } catch (e) {
    active=false;
    throw e;
  } finally { $('submit').textContent='保存并连接'; }
  if (next) {
    try {
      if (editing?.remember && (!endpoint.remember || !sameAccount(editing,endpoint))) {
        await invoke('forget',{endpoint:editing});
      }
      persist(next);
    } catch (e) {
      await invoke('disconnect');
      throw e;
    }
  }
  show(endpoint);
  await refresh(version);
}
function fromForm(test) {
  if (!$('editor').reportValidity()) return;
  const id = editing?.id ?? crypto.randomUUID();
  const input={...fields(),id,name:$('name').value,remember:$('remember').checked,auto:$('auto').checked};
  const password=$('password').value || null;
  void operation(async()=>{
    const next=save(list,input);
    const endpoint=next.find(s=>s.id===id);
    if (test) {
      $('test').textContent='测试中…';
      try {
        const ms=await invoke('test_connection',{endpoint,password});
        message('',`测试成功 · 往返延迟 ${ms || '< 1'} ms，未保存。`);
      } finally { $('test').textContent='测试连接'; }
    } else {
      $('password').value='';
      await connect(endpoint,password,next);
    }
  });
}
$('test').onclick = () => fromForm(true);
$('editor').onsubmit = event => {event.preventDefault();fromForm(false);};
$('pair').onsubmit = event => {
  event.preventDefault();
  if (!selected.username) return edit(selected);
  const pass=$('loginPass').value || null;
  $('loginPass').value='';
  void operation(async()=>{
    if (!active) return connect(selected,pass);
    const version=++generation;
    clearTimeout(timer);
    try {await invoke('disconnect');status({state:'offline'});}
    catch(e) {await refresh(version);throw e;}
  });
};

async function notifyUpdate() {
  const version = await invoke('app_version');
  $('version').textContent = `v${version}`;
  const tag = await checkUpdate(version);
  if (!tag) return;
  $('available').textContent = tag;
  $('updateInfo').textContent = `当前版本 v${version}。下载后手动替换应用即可。`;
  $('later').onclick = () => $('update').close();
  $('download').onclick = async () => {
    try {
      await invoke('open_release');
      $('update').close();
    } catch {
      $('updateInfo').textContent = '无法打开浏览器，请前往项目的 Releases 页面下载。';
    }
  };
  if ($('confirm').open) $('confirm').addEventListener('close', () => $('update').showModal(), {once:true});
  else $('update').showModal();
}

renderList();
if (selected) show(selected); else edit();
if (invoke) {
  void operation(async()=>{
    if (await invoke('snapshot')) return refresh(generation);
    const target=list.find(p=>p.auto && p.remember && p.username);
    if (target) {show(target);await connect(target,null);}
  });
  void notifyUpdate().catch(()=>{});
}
