use omw_link::{serve_peer, Account, Login, Profile, Route, Vault, Workspace};
use std::{
    collections::HashMap,
    sync::{Arc, Mutex},
};
use tokio::net::TcpListener;
#[derive(Default, Clone)]
struct Memory(
    Arc<Mutex<HashMap<String, String>>>,
    Arc<Mutex<Vec<&'static str>>>,
);
impl Vault for Memory {
    fn read_silent(&self, k: &str) -> Result<String, String> {
        self.1.lock().unwrap().push("silent");
        self.0
            .lock()
            .unwrap()
            .get(k)
            .cloned()
            .ok_or("locked".into())
    }
    fn read(&self, k: &str) -> Result<String, String> {
        self.1.lock().unwrap().push("interactive");
        self.0
            .lock()
            .unwrap()
            .get(k)
            .cloned()
            .ok_or("missing".to_string())
    }
    fn store(&self, k: &str, p: &str) -> Result<(), String> {
        self.1.lock().unwrap().push("store");
        self.0.lock().unwrap().insert(k.into(), p.into());
        Ok(())
    }
    fn clear(&self, k: &str) -> Result<(), String> {
        self.1.lock().unwrap().push("delete");
        self.0.lock().unwrap().remove(k);
        Ok(())
    }
}
#[tokio::test]
async fn migrate_then_edit_without_interrupting_session() {
    let l = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let port = l.local_addr().unwrap().port();
    let pass = format!("test-account-{}", port);
    let a = Arc::new(Account::register(&Login::new("studio", pass.clone()).unwrap()).unwrap());
    let server = tokio::spawn(async move {
        loop {
            let (s, _) = l.accept().await.unwrap();
            let a = a.clone();
            tokio::spawn(async move {
                let _ = serve_peer(s, &a).await;
            });
        }
    });
    let v = Memory::default();
    let legacy = format!("one:127.0.0.1:{port}:studio");
    v.store(&legacy, &pass).unwrap();
    let r = Route {
        host: "127.0.0.1".into(),
        port,
    };
    let mut p = Profile {
        id: "one".into(),
        username: "studio".into(),
        remember: true,
        routes: vec![r.clone()],
        legacy: Some(r.clone()),
        pin: None,
    };
    let w = Workspace::new(v.clone());
    let snap = w.connect(&p, None).await.unwrap();
    assert_eq!(snap.current, Some(r.clone()));
    assert!(v.read(&legacy).is_ok());
    w.forget(&p).unwrap();
    p.pin = Some(snap.identity);
    p.legacy = None;
    p.routes.insert(
        0,
        Route {
            host: "localhost".into(),
            port,
        },
    );
    assert_eq!(w.connect(&p, None).await.unwrap().current, Some(r.clone()));
    assert!(w
        .connect(&p, Some("not the correct password".into()))
        .await
        .is_err());
    assert_eq!(w.snapshot().unwrap().1.current, Some(r));
    w.disconnect();
    p.routes.pop();
    v.1.lock().unwrap().clear();
    assert!(w.connect(&p, None).await.is_ok());
    assert_eq!(
        *v.1.lock().unwrap(),
        ["interactive"],
        "不应重写已记住的密码"
    );
    w.disconnect();
    v.1.lock().unwrap().clear();
    for _ in 0..2 {
        let client = Workspace::new(v.clone());
        assert!(client.auto_connect(&p).await.is_ok());
        client.disconnect();
    }
    assert_eq!(*v.1.lock().unwrap(), ["silent", "silent"]);
    v.1.lock().unwrap().clear();
    w.connect(&p, Some(pass)).await.unwrap();
    assert_eq!(*v.1.lock().unwrap(), ["store"]);
    w.disconnect();
    w.forget(&p).unwrap();
    assert!(v.0.lock().unwrap().is_empty());
    server.abort();
}
#[tokio::test]
async fn startup_never_falls_back_to_an_interactive_prompt() {
    let v = Memory::default();
    let w = Workspace::new(v.clone());
    let mut p = Profile {
        id: "fixture".into(),
        username: "test".into(),
        pin: Some("a".repeat(64)),
        legacy: None,
        remember: true,
        routes: vec![Route {
            host: "127.0.0.1".into(),
            port: 1,
        }],
    };
    assert_eq!(w.auto_connect(&p).await.unwrap_err(), "locked");
    assert!(w.snapshot().is_none());
    p.remember = false;
    assert!(w.auto_connect(&p).await.is_err());
    p.remember = true;
    p.pin = None;
    p.legacy = Some(p.routes[0].clone());
    assert!(w.auto_connect(&p).await.is_err());
    assert_eq!(*v.1.lock().unwrap(), ["silent"]);
}
