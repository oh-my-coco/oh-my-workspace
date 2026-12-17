use omw_link::{serve_peer, Account, Login, Session, Status};
use tokio::{
    net::TcpListener,
    time::{timeout, Duration},
};

#[tokio::test]
async fn reconnect_after_loss_but_not_manual_disconnect() {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let login = Login::new("studio", "reconnect test only".into()).unwrap();
    let account = std::sync::Arc::new(Account::register(&login).unwrap());
    let key = account.clone();
    let mut session = Session::start(addr, login);
    let first = listener.accept().await.unwrap().0;
    let server = tokio::spawn(async move { serve_peer(first, &key).await });
    assert!(matches!(
        session.changed().await,
        Some(Status::Connected { .. })
    ));
    server.abort();
    let _ = server.await;
    assert_eq!(
        timeout(Duration::from_secs(6), session.changed())
            .await
            .unwrap(),
        Some(Status::Reconnecting)
    );
    let second = timeout(Duration::from_secs(4), listener.accept())
        .await
        .unwrap()
        .unwrap()
        .0;
    let server = tokio::spawn(async move { serve_peer(second, &account).await });
    assert!(matches!(
        session.changed().await,
        Some(Status::Connected { .. })
    ));
    drop(session);
    timeout(Duration::from_secs(2), server)
        .await
        .unwrap()
        .unwrap()
        .unwrap();
    assert!(timeout(Duration::from_millis(1400), listener.accept())
        .await
        .is_err());
}
