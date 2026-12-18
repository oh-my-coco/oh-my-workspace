//! Desktop-independent connection and credential policy. Never return passwords to JS.
use crate::{Login, Report, Route, Router, Snapshot};
use serde::Deserialize;
use std::sync::{Arc, Mutex};

pub trait Vault {
    /// Must fail rather than request user interaction.
    fn read_silent(&self, key: &str) -> Result<String, String>;
    fn read(&self, key: &str) -> Result<String, String>;
    fn store(&self, key: &str, password: &str) -> Result<(), String>;
    fn clear(&self, key: &str) -> Result<(), String>;
}
#[derive(Clone, Deserialize)]
pub struct Profile {
    pub id: String,
    pub username: String,
    pub routes: Vec<Route>,
    pub pin: Option<String>,
    pub legacy: Option<Route>,
    pub remember: bool,
}
impl Profile {
    fn validate(&self) -> Result<(), String> {
        Route::validate(&self.routes)?;
        let valid = |s: &str| {
            (1..=64).contains(&s.len())
                && s.bytes()
                    .all(|b| b.is_ascii_alphanumeric() || b"._-".contains(&b))
        };
        if !valid(&self.id) || !valid(&self.username) {
            return Err("请检查服务器记录和账号".into());
        }
        if self
            .pin
            .as_ref()
            .is_some_and(|p| p.len() != 64 || !p.bytes().all(|b| b.is_ascii_hexdigit()))
        {
            return Err("服务器身份记录无效".into());
        }
        if let Some(r) = &self.legacy {
            Route::validate(std::slice::from_ref(r))?;
        }
        Ok(())
    }
    fn key(&self, pin: &str) -> String {
        format!("v2:{}:{}:{}", self.id, pin, self.username)
    }
    fn saved_key(&self) -> Result<String, String> {
        if let Some(pin) = &self.pin {
            return Ok(self.key(pin));
        }
        if let Some(r) = &self.legacy {
            return Ok(format!(
                "{}:{}:{}:{}",
                self.id, r.host, r.port, self.username
            ));
        }
        Err("请输入 Agent 密码".into())
    }
}
struct Active {
    id: String,
    username: String,
    router: Arc<Router>,
}
pub struct Workspace<V> {
    vault: V,
    current: Mutex<Option<Active>>,
    edits: tokio::sync::Mutex<()>,
}
impl<V: Vault> Workspace<V> {
    pub fn new(vault: V) -> Self {
        Self {
            vault,
            current: Mutex::new(None),
            edits: tokio::sync::Mutex::new(()),
        }
    }
    pub fn snapshot(&self) -> Option<(String, Snapshot)> {
        self.current
            .lock()
            .unwrap()
            .as_ref()
            .map(|a| (a.id.clone(), a.router.snapshot()))
    }
    pub fn disconnect(&self) {
        self.current.lock().unwrap().take();
    }
    pub fn forget(&self, p: &Profile) -> Result<(), String> {
        p.validate()?;
        self.vault.clear(&p.saved_key()?)
    }
    fn existing(&self, p: &Profile) -> Result<Option<Arc<Router>>, String> {
        p.validate()?;
        let guard = self.current.lock().unwrap();
        let Some(active) = guard.as_ref() else {
            return Ok(None);
        };
        if active.id != p.id {
            return Err("请先断开其他服务器".into());
        }
        if p.pin.as_deref() != Some(active.router.identity()) {
            return Err("服务器身份已变化，请重新连接".into());
        }
        Ok((active.username == p.username).then(|| active.router.clone()))
    }
    fn password(&self, p: &Profile, input: Option<String>) -> Result<String, String> {
        match input {
            Some(pass) => Ok(pass),
            None if p.remember => self.vault.read(&p.saved_key()?),
            _ => Err("请输入 Agent 密码".into()),
        }
    }
    pub async fn connect(&self, p: &Profile, input: Option<String>) -> Result<Snapshot, String> {
        self.apply(p, input, None).await
    }
    /// Startup never writes credentials or falls back to an interactive read.
    pub async fn auto_connect(&self, p: &Profile) -> Result<Snapshot, String> {
        let _edit = self.edits.lock().await;
        p.validate()?;
        if !p.remember || p.pin.is_none() || p.legacy.is_some() {
            return Err("请先点「连接服务器」完成首次验证，再使用自动连接。".into());
        }
        if self.snapshot().is_some() {
            return Err("已有正在使用的连接。".into());
        }
        let pass = self.vault.read_silent(&p.saved_key()?)?;
        let login = Login::new(&p.username, pass)?;
        let router = Arc::new(Router::connect(p.routes.clone(), login, p.pin.clone()).await?);
        Ok(self.activate(p, router))
    }
    pub async fn apply(
        &self,
        p: &Profile,
        input: Option<String>,
        target: Option<Route>,
    ) -> Result<Snapshot, String> {
        let _edit = self.edits.lock().await;
        let old = self.existing(p)?;
        if target.as_ref().is_some_and(|r| !p.routes.contains(r)) {
            return Err("无效的目标线路".into());
        }
        if let Some(router) = old.as_ref().filter(|_| input.is_none()) {
            router
                .edit_target(p.routes.clone(), target.as_ref())
                .await?;
            return Ok(router.snapshot());
        }
        let should_store = p.remember && (input.is_some() || p.pin.is_none());
        let pass = zeroize::Zeroizing::new(self.password(p, input)?);
        let login = Login::new(&p.username, pass.to_string())?;
        // Before the first migration, authenticate the original address only.
        // Adding/reordering backups must not change the trust anchor.
        let mut pin = p.pin.clone();
        if pin.is_none() {
            if let Some(r) = &p.legacy {
                let trusted = Router::connect(vec![r.clone()], login.clone(), None)
                    .await
                    .map_err(|e| format!("请先用原地址确认服务器身份。{e}"))?;
                pin = Some(trusted.identity().to_owned());
            }
        }
        let initial = target
            .as_ref()
            .map(|r| vec![r.clone()])
            .unwrap_or_else(|| p.routes.clone());
        let router = Arc::new(Router::connect(initial, login, pin).await?);
        if target.is_some() {
            router.edit(p.routes.clone()).await?;
        }
        if should_store {
            self.vault.store(&p.key(router.identity()), &pass)?;
        }
        Ok(self.activate(p, router))
    }
    fn activate(&self, p: &Profile, router: Arc<Router>) -> Snapshot {
        let result = router.snapshot();
        *self.current.lock().unwrap() = Some(Active {
            id: p.id.clone(),
            username: p.username.clone(),
            router,
        });
        result
    }
    pub async fn test(&self, p: &Profile, input: Option<String>) -> Result<Vec<Report>, String> {
        let old = self.existing(p)?;
        let login = match old.filter(|_| input.is_none()) {
            Some(router) => router.login(),
            None => Login::new(&p.username, self.password(p, input)?)?,
        };
        let mut pin = p.pin.clone();
        if pin.is_none() {
            if let Some(r) = &p.legacy {
                let c = r
                    .dial(&login, None)
                    .await
                    .map_err(|_| "请先用原地址确认服务器身份")?;
                pin = Some(c.link.identity().into());
            }
        }
        let mut reports = vec![];
        for r in &p.routes {
            let result = r.dial(&login, pin.as_deref()).await.map(|c| {
                if pin.is_none() {
                    pin = Some(c.link.identity().into());
                }
                c.ms
            });
            reports.push(Report {
                route: r.clone(),
                ms: result.ok(),
                error: result.err(),
            });
        }
        Ok(reports)
    }
    pub async fn switch(&self, id: &str, route: Option<Route>) -> Result<Snapshot, String> {
        let _edit = self.edits.lock().await;
        let router = self
            .current
            .lock()
            .unwrap()
            .as_ref()
            .filter(|a| a.id == id)
            .map(|a| a.router.clone())
            .ok_or("服务器未连接")?;
        router.switch(route).await?;
        Ok(router.snapshot())
    }
    pub fn recheck(&self) {
        if let Some(a) = self.current.lock().unwrap().as_ref() {
            a.router.recheck()
        }
    }
}
