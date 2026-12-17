//! A live heartbeat task is independent of candidate probes. Only verified
//! connections can replace it. Dropping a router cancels both background tasks.
use crate::{
    routes::{Candidate, AUTH, MISMATCH, OFFLINE},
    Login, Report, Route,
};
use serde::Serialize;
use std::{
    sync::{Arc, Mutex, Weak},
    time::Duration,
};
use tokio::{
    sync::Notify,
    task::JoinHandle,
    time::{sleep, Instant},
};

#[derive(Clone, Debug, Serialize)]
pub struct Snapshot {
    pub state: &'static str,
    pub current: Option<Route>,
    pub ms: Option<u64>,
    pub manual: bool,
    pub reports: Vec<Report>,
    pub identity: String,
}
struct Live(JoinHandle<()>);
impl Drop for Live {
    fn drop(&mut self) {
        self.0.abort()
    }
}
struct State {
    routes: Vec<Route>,
    view: Snapshot,
    live: Option<Live>,
    generation: u64,
    recovery: Option<(Route, Instant)>,
    cooldown: Instant,
}
struct Core {
    state: Mutex<State>,
    wake: Notify,
    login: Login,
    pin: String,
}
pub struct Router {
    core: Arc<Core>,
    _monitor: Live,
}

fn remember(view: &mut Snapshot, route: &Route, result: Result<u64, &'static str>) {
    view.reports.retain(|r| r.route != *route);
    view.reports.push(Report {
        route: route.clone(),
        ms: result.ok(),
        error: result.err(),
    });
}
fn reason(error: &str) -> String {
    match error {
        MISMATCH => "身份不符：目标不是已绑定的 Agent，未切换。",
        AUTH => "登录失败，请核对 Agent 账号和密码。",
        _ => "线路无法连接，请检查地址、端口和网络。",
    }
    .into()
}
async fn first(routes: &[Route], login: &Login, pin: Option<&str>) -> Result<Candidate, String> {
    let mut failure = OFFLINE;
    for route in routes {
        match route.dial(login, pin).await {
            Ok(c) => return Ok(c),
            Err(e) if e == MISMATCH || failure == OFFLINE => failure = e,
            _ => (),
        }
    }
    Err(reason(failure))
}
impl State {
    fn replace(&mut self, core: &Arc<Core>, mut candidate: Candidate, manual: bool) {
        self.generation += 1;
        let ticket = self.generation;
        let route = candidate.route;
        self.recovery = None;
        self.cooldown = Instant::now() + Duration::from_secs(60);
        self.view.current = Some(route.clone());
        self.view.state = "connected";
        self.view.manual = manual;
        self.view.ms = Some(candidate.ms);
        remember(&mut self.view, &route, Ok(candidate.ms));
        let weak = Arc::downgrade(core);
        self.live = Some(Live(tokio::spawn(async move {
            loop {
                sleep(Duration::from_secs(3)).await;
                let result = candidate.link.ping().await;
                let Some(core) = weak.upgrade() else { return };
                let mut s = core.state.lock().unwrap();
                if s.generation != ticket {
                    return;
                }
                match result {
                    Ok(t) => {
                        let ms = t.as_millis() as u64;
                        s.view.ms = Some(ms);
                        remember(&mut s.view, &route, Ok(ms));
                    }
                    Err(_) => {
                        s.generation += 1;
                        s.view.current = None;
                        s.view.manual = false;
                        s.view.ms = None;
                        s.view.state = "reconnecting";
                        s.recovery = None;
                        remember(&mut s.view, &route, Err(OFFLINE));
                        core.wake.notify_one();
                        return;
                    }
                }
            }
        })));
    }
    fn stable(&mut self, route: &Route, now: Instant) -> bool {
        match &self.recovery {
            Some((previous, since)) if previous == route => {
                now >= self.cooldown && now.duration_since(*since) >= Duration::from_secs(15)
            }
            _ => {
                self.recovery = Some((route.clone(), now));
                false
            }
        }
    }
}
impl Router {
    pub async fn connect(
        routes: Vec<Route>,
        login: Login,
        pin: Option<String>,
    ) -> Result<Self, String> {
        Route::validate(&routes)?;
        let candidate = first(&routes, &login, pin.as_deref()).await?;
        let pin = candidate.link.identity().to_owned();
        let view = Snapshot {
            state: "connecting",
            current: None,
            ms: None,
            manual: false,
            reports: vec![],
            identity: pin.clone(),
        };
        let core = Arc::new(Core {
            state: Mutex::new(State {
                routes,
                view,
                live: None,
                generation: 0,
                recovery: None,
                cooldown: Instant::now(),
            }),
            wake: Notify::new(),
            login,
            pin,
        });
        core.state.lock().unwrap().replace(&core, candidate, false);
        let task = tokio::spawn(monitor(Arc::downgrade(&core)));
        Ok(Self {
            core,
            _monitor: Live(task),
        })
    }
    pub fn snapshot(&self) -> Snapshot {
        self.core.state.lock().unwrap().view.clone()
    }
    pub fn identity(&self) -> &str {
        &self.core.pin
    }
    pub fn login(&self) -> Login {
        self.core.login.clone()
    }
    pub fn recheck(&self) {
        self.core.wake.notify_one()
    }
    pub async fn switch(&self, target: Option<Route>) -> Result<(), String> {
        let routes = self.core.state.lock().unwrap().routes.clone();
        let manual = target.is_some();
        let options = if let Some(route) = target {
            if !routes.contains(&route) {
                return Err("线路已变更".into());
            }
            vec![route]
        } else {
            routes.clone()
        };
        for r in &options {
            {
                let mut s = self.core.state.lock().unwrap();
                if s.view.current.as_ref() == Some(r) {
                    s.view.manual = manual;
                    s.recovery = None;
                    return Ok(());
                }
            }
            match r.dial(&self.core.login, Some(self.identity())).await {
                Ok(c) => {
                    let mut s = self.core.state.lock().unwrap();
                    if !s.routes.contains(r) {
                        return Err("线路已变更".into());
                    }
                    s.replace(&self.core, c, manual);
                    return Ok(());
                }
                Err(e) => {
                    remember(&mut self.core.state.lock().unwrap().view, r, Err(e));
                    if manual {
                        return Err(reason(e));
                    }
                }
            }
        }
        Err(reason(OFFLINE))
    }
    pub async fn edit(&self, routes: Vec<Route>) -> Result<(), String> {
        Route::validate(&routes)?;
        self.edit_target(routes, None).await
    }
    pub async fn edit_target(
        &self,
        routes: Vec<Route>,
        target: Option<&Route>,
    ) -> Result<(), String> {
        Route::validate(&routes)?;
        let before = self.snapshot();
        let need_new = before.current.as_ref().is_some_and(|r| !routes.contains(r));
        let replacement = if let Some(r) = target {
            if !routes.contains(r) {
                return Err("新地址不在线路列表中".into());
            }
            Some(
                r.dial(&self.core.login, Some(self.identity()))
                    .await
                    .map_err(reason)?,
            )
        } else if need_new {
            Some(first(&routes, &self.core.login, Some(self.identity())).await?)
        } else {
            None
        };
        let mut s = self.core.state.lock().unwrap();
        if let Some(c) = replacement {
            if before.current != s.view.current {
                return Err("当前线路刚刚变更，请再次保存".into());
            }
            let manual = target.is_some() && s.view.manual;
            s.replace(&self.core, c, manual)
        } else if s.view.current.as_ref().is_some_and(|r| !routes.contains(r)) {
            return Err("当前线路刚刚变更，请再次保存".into());
        }
        s.view.reports.retain(|p| routes.contains(&p.route));
        s.routes = routes;
        s.recovery = None;
        self.recheck();
        Ok(())
    }
}
#[cfg(test)]
#[test]
fn detect_network_change_without_logging_addresses() {
    let mut last = None;
    assert!(!network_changed(
        &mut last,
        Some(vec![("en0".into(), "192.0.2.1".parse().unwrap())])
    ));
    assert!(!network_changed(&mut last, None));
    assert!(network_changed(
        &mut last,
        Some(vec![("en0".into(), "192.0.2.2".parse().unwrap())])
    ));
    assert!(!network_changed(
        &mut last,
        Some(vec![("en0".into(), "192.0.2.2".parse().unwrap())])
    ));
}
type Network = Vec<(String, std::net::Ipv4Addr)>;
fn local_network() -> Option<Network> {
    let mut entries: Network = if_addrs::get_if_addrs()
        .ok()?
        .into_iter()
        .filter_map(|i| match i.ip() {
            std::net::IpAddr::V4(ip) if !ip.is_loopback() => Some((i.name, ip)),
            _ => None,
        })
        .collect();
    entries.sort_unstable();
    Some(entries)
}
fn network_changed(last: &mut Option<Network>, next: Option<Network>) -> bool {
    let Some(next) = next else { return false };
    let changed = last.as_ref().is_some_and(|prev| prev != &next);
    *last = Some(next);
    changed
}
async fn monitor(weak: Weak<Core>) {
    let mut network = local_network();
    let mut retry = 1;
    while let Some(core) = weak.upgrade() {
        let (routes, current, ticket) = {
            let s = core.state.lock().unwrap();
            (s.routes.clone(), s.view.current.clone(), s.generation)
        };
        let mut preferred = false;
        for route in &routes {
            if current.as_ref() == Some(route) {
                preferred = true;
                continue;
            }
            let candidate = route.dial(&core.login, Some(&core.pin)).await;
            let mut s = core.state.lock().unwrap();
            if s.generation != ticket || routes != s.routes {
                break;
            }
            remember(
                &mut s.view,
                route,
                candidate.as_ref().map(|c| c.ms).map_err(|e| *e),
            );
            if let Ok(c) = candidate {
                if current.is_none() {
                    s.replace(&core, c, false);
                    break;
                }
                if !preferred && !s.view.manual {
                    preferred = true;
                    if s.stable(route, Instant::now()) {
                        s.replace(&core, c, false);
                        break;
                    }
                }
            } else if s.recovery.as_ref().is_some_and(|(r, _)| r == route) {
                s.recovery = None
            }
        }
        let online = core.state.lock().unwrap().view.current.is_some();
        let delay = if online {
            retry = 1;
            30
        } else {
            let wait = retry;
            retry = (retry * 2).min(15);
            wait
        };
        let deadline = Instant::now() + Duration::from_secs(delay);
        loop {
            tokio::select! {
                _=tokio::time::sleep_until(deadline)=>break,
                _=core.wake.notified()=>break,
                _=sleep(Duration::from_secs(3))=>{
                    if network_changed(&mut network,local_network()) {
                        core.state.lock().unwrap().recovery=None;
                        break;
                    }
                }
            }
        }
    }
}
