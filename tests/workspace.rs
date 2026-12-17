use omw_link::{serve_peer, Account, Login, Profile, Route, Vault, Workspace};
use std::{
    collections::HashMap,
    sync::{Arc, Mutex},
};
use tokio::net::TcpListener;
#[derive(Default, Clone)]
struct Memory(Arc<Mutex<HashMap<String, String>>>);
impl Vault for Memory {
    fn read(&self, k: &str) -> Result<String, String> {
        self.0
            .lock()
            .unwrap()
            .get(k)
            .cloned()
            .ok_or("missing".to_string())
    }
    fn store(&self, k: &str, p: &str) -> Result<(), String> {
        self.0.lock().unwrap().insert(k.into(), p.into());
        Ok(())
    }
    fn clear(&self, k: &str) -> Result<(), String> {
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
    assert!(w.connect(&p, None).await.is_ok());
    w.disconnect();
    w.forget(&p).unwrap();
    assert!(v.0.lock().unwrap().is_empty());
    server.abort();
}
