use omw_link::{serve_peer, Account, Login, Session, Status};
use tokio::{
    net::TcpListener,
    time::{timeout, Duration},
};

#[tokio::test]
async fn wrong_account_stops_instead_of_retrying() {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let account =
        Account::register(&Login::new("studio", "test account only".into()).unwrap()).unwrap();
    let mut session = Session::start(
        listener.local_addr().unwrap(),
        Login::new("wrong", "test account only".into()).unwrap(),
    );
    let server = tokio::spawn(async move {
        let _ = serve_peer(listener.accept().await.unwrap().0, &account).await;
    });
    assert_eq!(
        timeout(Duration::from_secs(12), session.changed())
            .await
            .unwrap(),
        Some(Status::Rejected)
    );
    assert_eq!(session.changed().await, None);
    server.await.unwrap();
}
