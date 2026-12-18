use omw_link::{Profile, Report, Route, Snapshot, Vault, Workspace};
use tauri::State;
struct Keychain;
type Current = Workspace<Keychain>;
impl Vault for Keychain {
    fn read_silent(&self, key: &str) -> Result<String, String> {
        vault::read_silent(key)
    }
    fn read(&self, key: &str) -> Result<String, String> {
        vault::read(key)
    }
    fn store(&self, key: &str, password: &str) -> Result<(), String> {
        vault::store(key, password)
    }
    fn clear(&self, key: &str) -> Result<(), String> {
        vault::clear(key)
    }
}

#[cfg(target_os = "macos")]
mod vault {
    use security_framework::passwords::{
        delete_generic_password, get_generic_password, set_generic_password,
    };
    const SERVICE: &str = "com.ohmycoco.workspace.agent";
    use security_framework::os::macos::keychain::SecKeychain;
    use std::sync::Mutex;
    // Interaction policy can affect other keychain calls. Scope the guard to
    // one synchronous lookup, never to network work or across an await.
    static ACCESS: Mutex<()> = Mutex::new(());
    const PAUSED: &str =
        "自动连接已暂停。请点「连接服务器」授权钥匙串；确认应用可信后，选「始终允许」。";
    pub fn read_silent(key: &str) -> Result<String, String> {
        let _access = ACCESS.lock().map_err(|_| PAUSED)?;
        let _guard = if SecKeychain::user_interaction_allowed().map_err(|_| PAUSED)? {
            Some(SecKeychain::disable_user_interaction().map_err(|_| PAUSED)?)
        } else {
            None
        };
        lookup(key, PAUSED)
    }
    pub fn read(key: &str) -> Result<String, String> {
        let _access = ACCESS.lock().map_err(|_| "钥匙串暂不可用。")?;
        lookup(key, "无法读取钥匙串，请重新输入密码或允许访问。")
    }
    fn lookup(key: &str, message: &str) -> Result<String, String> {
        let data = get_generic_password(SERVICE, key).map_err(|e| match e.code() {
            -25300 => "未找到已保存的密码，请输入 Agent 密码后连接。",
            _ => message,
        })?;
        String::from_utf8(data).map_err(|_| "请重新输入密码。".into())
    }
    pub fn store(key: &str, password: &str) -> Result<(), String> {
        let _access = ACCESS.lock().map_err(|_| "钥匙串暂不可用。")?;
        set_generic_password(SERVICE, key, password.as_bytes())
            .map_err(|_| "无法写入钥匙串，请允许访问或取消记住密码。".into())
    }
    pub fn clear(key: &str) -> Result<(), String> {
        let _access = ACCESS.lock().map_err(|_| "钥匙串暂不可用。")?;
        match delete_generic_password(SERVICE, key) {
            Ok(()) => Ok(()),
            Err(e) if e.code() == -25300 => Ok(()),
            Err(_) => Err("无法删除钥匙串记录，请允许访问后重试。".into()),
        }
    }
}
#[cfg(not(target_os = "macos"))]
mod vault {
    pub fn read_silent(_: &str) -> Result<String, String> {
        Err("仅 macOS 支持钥匙串".into())
    }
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
async fn auto_connect(current: State<'_, Current>, endpoint: Profile) -> Result<Snapshot, String> {
    current.auto_connect(&endpoint).await
}
#[tauri::command]
async fn connect(
    current: State<'_, Current>,
    endpoint: Profile,
    password: Option<String>,
    target: Option<Route>,
) -> Result<Snapshot, String> {
    current.apply(&endpoint, password, target).await
}
#[tauri::command]
async fn test_connection(
    current: State<'_, Current>,
    endpoint: Profile,
    password: Option<String>,
) -> Result<Vec<Report>, String> {
    current.test(&endpoint, password).await
}
#[tauri::command]
async fn switch_route(
    current: State<'_, Current>,
    id: String,
    route: Option<Route>,
) -> Result<Snapshot, String> {
    current.switch(&id, route).await
}
#[tauri::command]
fn recheck(current: State<'_, Current>) {
    current.recheck()
}
#[tauri::command]
fn forget(current: State<'_, Current>, endpoint: Profile) -> Result<(), String> {
    current.forget(&endpoint)
}
#[tauri::command]
fn disconnect(current: State<'_, Current>) {
    current.disconnect()
}
#[tauri::command]
fn snapshot(current: State<'_, Current>) -> Option<(String, Snapshot)> {
    current.snapshot()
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
        .manage(Current::new(Keychain))
        .invoke_handler(tauri::generate_handler![
            connect,
            auto_connect,
            test_connection,
            switch_route,
            recheck,
            forget,
            disconnect,
            snapshot,
            app_version,
            open_release
        ])
        .run(tauri::generate_context!())
        .expect("无法启动工作空间");
}
