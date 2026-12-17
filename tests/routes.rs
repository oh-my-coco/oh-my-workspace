use omw_link::{serve_peer, Account, Login, Route, Router};
use std::{sync::Arc, time::Duration};
use tokio::{
    net::TcpListener,
    task::{JoinHandle, JoinSet},
    time::{sleep, timeout},
};

async fn listen(port: u16, user: Arc<Account>) -> (Route, JoinHandle<()>) {
    let l = TcpListener::bind(("127.0.0.1", port)).await.unwrap();
    let route = Route {
        host: "127.0.0.1".into(),
        port: l.local_addr().unwrap().port(),
    };
    (
        route,
        tokio::spawn(async move {
            let mut peers = JoinSet::new();
            loop {
                let (s, _) = l.accept().await.unwrap();
                let a = user.clone();
                peers.spawn(async move {
                    let _ = serve_peer(s, &a).await;
                });
            }
        }),
    )
}
async fn until(r: &Router, route: &Route) {
    timeout(Duration::from_secs(15), async {
        loop {
            if r.snapshot().current.as_ref() == Some(route) {
                break;
            }
            sleep(Duration::from_millis(50)).await;
        }
    })
    .await
    .unwrap();
}
#[tokio::test]
async fn routes_keep_live_link_on_failure_and_restore_priority_after_loss() {
    let login = Login::new("studio", "local routing test".to_owned()).unwrap();
    let user = Arc::new(Account::register(&login).unwrap());
    let (a, primary) = listen(0, user.clone()).await;
    let (b, backup) = listen(0, user.clone()).await;
    let (other, unrelated) = listen(0, Arc::new(Account::register(&login).unwrap())).await;
    let r = Router::connect(
        vec![a.clone(), b.clone(), other.clone()],
        login.clone(),
        None,
    )
    .await
    .unwrap();
    let pin = r.identity().to_string();
    assert_eq!(r.snapshot().current, Some(a.clone()));
    assert!(r.switch(Some(other.clone())).await.is_err());
    assert_eq!(r.snapshot().current, Some(a.clone()));
    assert!(r.edit(vec![other.clone()]).await.is_err());
    // An edited active row cannot silently fall through to a healthy backup.
    assert!(r
        .edit_target(vec![b.clone(), other.clone()], Some(&other))
        .await
        .is_err());
    assert_eq!(r.snapshot().current, Some(a.clone()));
    r.switch(Some(b.clone())).await.unwrap();
    assert!(r.snapshot().manual);
    r.recheck();
    sleep(Duration::from_secs(2)).await;
    assert_eq!(r.snapshot().current, Some(b.clone()));
    backup.abort();
    let _ = backup.await;
    until(&r, &a).await;
    assert!(!r.snapshot().manual);
    let (b, backup) = listen(b.port, user.clone()).await;
    r.edit(vec![b.clone(), a.clone()]).await.unwrap();
    assert_eq!(r.snapshot().current, Some(a.clone()));
    r.switch(None).await.unwrap();
    assert_eq!(r.snapshot().current, Some(b.clone()));
    r.edit(vec![a.clone()]).await.unwrap();
    assert_eq!(r.snapshot().current, Some(a.clone()));
    drop(r);
    primary.abort();
    let _ = primary.await;
    let mut dns = b.clone();
    dns.host = "localhost".into();
    let r = Router::connect(vec![a.clone(), dns.clone()], login, Some(pin))
        .await
        .unwrap();
    assert_eq!(r.snapshot().current, Some(dns));
    drop(r);
    backup.abort();
    unrelated.abort();
}

#[tokio::test]
#[ignore = "real-time 60 second cooldown"]
async fn automatic_failover_and_stable_return() {
    let login = Login::new("fixture", "temporary test login".to_string()).unwrap();
    let user = Arc::new(Account::register(&login).unwrap());
    let (a, primary) = listen(0, user.clone()).await;
    let (b, backup) = listen(0, user.clone()).await;
    let r = Router::connect(vec![a.clone(), b.clone()], login, None)
        .await
        .unwrap();
    assert_eq!(r.snapshot().current, Some(a.clone()));
    primary.abort();
    let _ = primary.await;
    until(&r, &b).await;
    let start = tokio::time::Instant::now();
    let (_, restored) = listen(a.port, user).await;
    r.recheck();
    sleep(Duration::from_secs(32)).await;
    assert_eq!(r.snapshot().current, Some(b));
    timeout(Duration::from_secs(70), async {
        while r.snapshot().current.as_ref() != Some(&a) {
            sleep(Duration::from_millis(100)).await;
        }
    })
    .await
    .unwrap();
    assert!(start.elapsed() >= Duration::from_secs(59));
    drop(r);
    restored.abort();
    backup.abort();
}
