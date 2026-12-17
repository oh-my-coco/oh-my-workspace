use omw_link::{Link, Login, Session, Status};
use std::{
    net::{Ipv4Addr, SocketAddr},
    sync::Mutex,
};
use tauri::State;

type Current = Mutex<Option<(String, Session)>>;
const AUTH_ERROR: &str = "登录失败，请核对 Agent 账号和密码。";
const NETWORK_ERROR: &str = "收不到有效响应，请检查地址、端口及 Agent 版本（需 v0.1.2 或更高）。";

#[derive(serde::Deserialize)]
struct Endpoint {
    id: String,
    host: Ipv4Addr,
    port: u16,
    username: String,
}
impl Endpoint {
    fn address(&self) -> Result<SocketAddr, String> {
        if self.id.is_empty()
            || self.id.len() > 64
            || !self
                .id
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b == b'-')
            || self.port == 0
            || self.host.is_unspecified()
            || self.host.is_multicast()
            || self.host.is_broadcast()
        {
            return Err("服务器地址或端口无效".into());
        }
        Ok((self.host, self.port).into())
    }
    fn key(&self) -> String {
        format!("{}:{}:{}:{}", self.id, self.host, self.port, self.username)
    }
    fn login(&self, input: &Option<String>) -> Result<Login, String> {
        self.address()?;
        let password = match input {
            Some(s) => s.clone(),
            None => vault::read(&self.key())?,
        };
        Login::new(&self.username, password).map_err(String::from)
    }
}

#[cfg(target_os = "macos")]
mod vault {
    use security_framework::passwords::{
        delete_generic_password, get_generic_password, set_generic_password,
    };
    const SERVICE: &str = "com.ohmycoco.workspace.agent";
    pub fn read(key: &str) -> Result<String, String> {
        let data = get_generic_password(SERVICE, key)
            .map_err(|_| "无法读取钥匙串，请重新输入密码或允许访问。")?;
        String::from_utf8(data).map_err(|_| "请重新输入密码。".into())
    }
    pub fn store(key: &str, password: &str) -> Result<(), String> {
        set_generic_password(SERVICE, key, password.as_bytes())
            .map_err(|_| "无法写入钥匙串，请允许访问或取消记住密码。".into())
    }
    pub fn clear(key: &str) -> Result<(), String> {
        match delete_generic_password(SERVICE, key) {
            Ok(()) => Ok(()),
            Err(e) if e.code() == -25300 => Ok(()),
            Err(_) => Err("无法删除钥匙串记录，请允许访问后重试。".into()),
        }
    }
}
#[cfg(not(target_os = "macos"))]
mod vault {
    pub fn read(_: &str) -> Result<String, String> {
        Err("仅 macOS 支持钥匙串".into())
    }
    pub fn store(_: &str, _: &str) -> Result<(), String> {
        Err("仅 macOS 支持钥匙串".into())
    }
    pub fn clear(_: &str) -> Result<(), String> {
        Ok(())
    }
}

#[tauri::command]
async fn test_connection(endpoint: Endpoint, password: Option<String>) -> Result<u64, String> {
    let input = password;
    let login = endpoint.login(&input)?;
    let mut link = Link::open(endpoint.address()?, &login).await.map_err(|e| {
        if e.kind() == std::io::ErrorKind::PermissionDenied {
            AUTH_ERROR
        } else {
            NETWORK_ERROR
        }
    })?;
    Ok(link.ping().await.map_err(|_| NETWORK_ERROR)?.as_millis() as u64)
}

#[tauri::command]
async fn forget(endpoint: Endpoint) -> Result<(), String> {
    endpoint.address()?;
    vault::clear(&endpoint.key())
}

#[tauri::command]
async fn connect(
    endpoint: Endpoint,
    password: Option<String>,
    remember: bool,
    current: State<'_, Current>,
) -> Result<(), String> {
    let input = password;
    let login = endpoint.login(&input)?;
    let mut session = Session::start(endpoint.address()?, login);
    match session.changed().await {
        Some(Status::Connected { .. }) => (),
        Some(Status::Rejected) => return Err(AUTH_ERROR.into()),
        _ => return Err(NETWORK_ERROR.into()),
    }
    let mut slot = current.lock().map_err(|_| "无法读取连接状态")?;
    if slot
        .as_ref()
        .is_some_and(|(_, s)| !matches!(s.status(), Status::Rejected | Status::Unreachable))
    {
        return Err("请先断开当前服务器".into());
    }
    if remember {
        if let Some(pass) = input {
            vault::store(&endpoint.key(), &pass)?;
        }
    }
    *slot = Some((endpoint.id, session));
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

#[tauri::command]
fn app_version(app: tauri::AppHandle) -> String {
    app.package_info().version.to_string()
}

// No URL or command arguments from the webview or from release metadata.
#[tauri::command]
async fn open_release() -> Result<(), String> {
    let result = std::process::Command::new("/usr/bin/open")
        .arg("https://github.com/oh-my-coco/oh-my-workspace/releases/latest")
        .status();
    if result.is_ok_and(|status| status.success()) {
        Ok(())
    } else {
        Err("无法打开浏览器，请前往项目的 Releases 页面下载。".into())
    }
}

fn main() {
    tauri::Builder::default()
        .manage(Current::default())
        .invoke_handler(tauri::generate_handler![
            connect,
            test_connection,
            forget,
            disconnect,
            snapshot,
            app_version,
            open_release
        ])
        .run(tauri::generate_context!())
        .expect("无法启动工作空间");
}
