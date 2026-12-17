use omw_link::{parse_key, Session, Status};
use std::{net::Ipv4Addr, sync::Mutex};
use tauri::State;

type Current = Mutex<Option<(String, Session)>>;

#[tauri::command]
async fn connect(
    id: String,
    host: String,
    port: u16,
    code: String,
    current: State<'_, Current>,
) -> Result<(), String> {
    let ip: Ipv4Addr = host.parse().map_err(|_| "请输入 IPv4 地址")?;
    if id.is_empty() || port == 0 || ip.is_unspecified() || ip.is_multicast() || ip.is_broadcast() {
        return Err("服务器地址或端口无效".into());
    }
    let key = parse_key(&code)?;
    let mut slot = current.lock().map_err(|_| "无法读取连接状态")?;
    if let Some((_, session)) = slot.as_ref() {
        if !matches!(session.status(), Status::Rejected | Status::Unreachable) {
            return Err("请先断开当前服务器".into());
        }
    }
    *slot = Some((id, Session::start((ip, port).into(), key)));
    Ok(())
}

#[tauri::command]
fn disconnect(current: State<'_, Current>) -> Result<(), String> {
    current.lock().map_err(|_| "无法断开连接")?.take();
    Ok(())
}

#[tauri::command]
fn snapshot(current: State<'_, Current>) -> Result<Option<(String, Status)>, String> {
    let slot = current.lock().map_err(|_| "无法读取连接状态")?;
    Ok(slot
        .as_ref()
        .map(|(id, session)| (id.clone(), session.status())))
}

fn main() {
    tauri::Builder::default()
        .manage(Current::default())
        .invoke_handler(tauri::generate_handler![connect, disconnect, snapshot])
        .run(tauri::generate_context!())
        .expect("无法启动工作空间");
}
