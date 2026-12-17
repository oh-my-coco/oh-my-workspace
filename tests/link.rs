use omw_link::{serve_peer, Account, Link, Login};
use tokio::net::TcpListener;

#[tokio::test]
async fn encrypted_round_trips_require_the_matching_account() {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let pass = format!("test-only-{}-密码 ", addr.port());
    let login = Login::new("studio", pass.clone()).unwrap();
    let record = Account::register(&login).unwrap().encode();
    assert!(!record.contains(&pass));
    let user = Account::decode(&record).unwrap();
    let peer = tokio::spawn(async move {
        for _ in 0..2 {
            assert!(serve_peer(listener.accept().await.unwrap().0, &user)
                .await
                .is_err());
        }
        serve_peer(listener.accept().await.unwrap().0, &user).await
    });
    for bad in [
        Login::new("other", pass.clone()).unwrap(),
        Login::new("studio", pass.trim().to_string()).unwrap(),
    ] {
        assert!(
            matches!(Link::open(addr,&bad).await,Err(e) if e.kind()==std::io::ErrorKind::PermissionDenied)
        );
    }
    let mut link = Link::open(addr, &login).await.unwrap();
    link.ping().await.unwrap();
    link.ping().await.unwrap();
    drop(link);
    peer.await.unwrap().unwrap();
}
