import {checkUpdate} from './updates.js';
import {save, remove, restore, display} from './model.js';

const $ = id => document.getElementById(id);
const storageKey = 'workspace.hosts.v1';
const invoke = window.__TAURI__?.core.invoke;
let list = restore(localStorage.getItem(storageKey));
let selected = list[0];
let editingId;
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

function lock(value) {
  for (const button of document.querySelectorAll('aside button,.tools button')) button.disabled = value;
}

function status(data) {
  const view = display(data);
  active = view.active;
  lock(active);
  document.body.dataset.state = data.state;
  $('state').textContent = view.label;
  $('latency').textContent = view.latency;
  $('code').disabled = active;
  $('keyField').hidden = active;
  $('action').disabled = false;
  $('action').textContent = view.action;
  $('error').textContent = view.error || '';
  $('hint').textContent = ({connected:'已加密 · 每 3 秒检测一次', connecting:'正在验证服务器身份…',
    reconnecting:'网络中断，正在自动重试…'})[data.state] || '配对码不会保存在本机。';
}

function show(item) {
  selected = item;
  $('code').value = '';
  $('editor').hidden = true;
  $('detail').hidden = false;
  $('title').textContent = item.name;
  $('address').textContent = `${item.host}:${item.port}`;
  renderList();
  status({state:'offline'});
}

function edit(item) {
  editingId = item?.id;
  $('error').textContent = $('code').value = '';
  $('detail').hidden = true;
  $('editor').hidden = false;
  $('formTitle').textContent = item ? '编辑服务器' : '添加服务器';
  $('cancel').hidden = !selected;
  $('name').value = item?.name ?? '';
  $('host').value = item?.host ?? '';
  $('port').value = item?.port ?? 18746;
  $('name').focus();
}

function persist(next) {
  localStorage.setItem(storageKey, JSON.stringify(next));
  list = next;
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
  try {
    persist(remove(list,selected.id));
    selected = list[0];
    renderList();
    if (selected) show(selected); else edit();
  } catch { $('error').textContent = '未能删除本机记录。'; }
};
$('editor').onsubmit = event => {
  event.preventDefault();
  try {
    const id = editingId ?? crypto.randomUUID();
    persist(save(list,{id,name:$('name').value,host:$('host').value,port:$('port').value}));
    show(list.find(s => s.id === id));
    $('code').focus();
  } catch (e) { $('error').textContent = e.message; }
};

// Ignore snapshots already in flight when the user disconnects.
async function refresh(version) {
  if (!invoke) return;
  try {
    const result = await invoke('snapshot');
    if (version !== generation) return;
    if (!result) return status({state:'offline'});
    const [id, data] = result;
    if (selected?.id !== id) {
      const item = list.find(s => s.id === id);
      if (!item) { await invoke('disconnect'); return status({state:'offline'}); }
      show(item);
    }
    status(data);
  } catch {
    if (version !== generation) return;
    status({state:'reconnecting'});
    $('error').textContent = '暂时读不到连接状态。';
  }
  if (active) timer = setTimeout(() => refresh(version), 800);
}

$('pair').onsubmit = async event => {
  event.preventDefault();
  if (!invoke) { $('error').textContent = '请在 Mac 客户端中连接服务器。'; return; }
  const version = ++generation;
  clearTimeout(timer);
  $('action').disabled = true;
  lock(true);
  try {
    if (active) {
      await invoke('disconnect');
      status({state:'offline'});
    } else {
      const code = $('code').value.trim();
      $('code').value = '';
      const {id,host,port} = selected;
      await invoke('connect',{id,host,port,code});
      status({state:'connecting'});
      await refresh(version);
    }
  } catch (e) {
    await refresh(version);
    $('error').textContent = typeof e === 'string' ? e : '客户端连接服务异常，请重试。';
  }
};

renderList();
if (selected) show(selected); else edit();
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

if (invoke) {
  void refresh(generation);
  void notifyUpdate().catch(() => {});
}
