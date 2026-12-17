use omw_link::{serve_peer, Session, Status};
use tokio::{
    net::TcpListener,
    time::{timeout, Duration},
};

#[tokio::test]
async fn wrong_key_stops_instead_of_retrying() {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let mut session = Session::start(listener.local_addr().unwrap(), [13; 32]);
    let server = tokio::spawn(async move {
        let _ = serve_peer(listener.accept().await.unwrap().0, &[14; 32]).await;
    });
    assert_eq!(
        timeout(Duration::from_secs(3), session.changed())
            .await
            .unwrap(),
        Some(Status::Rejected)
    );
    assert_eq!(session.changed().await, None);
    server.await.unwrap();
}
