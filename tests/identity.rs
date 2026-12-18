use omw_link::{serve_peer, Account, Link, Login};
use tokio::net::TcpListener;

async fn identify(account: &Account, login: &Login) -> String {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let user = Account::decode(&account.encode()).unwrap();
    let task =
        tokio::spawn(async move { serve_peer(listener.accept().await.unwrap().0, &user).await });
    let mut link = Link::open(addr, login).await.unwrap();
    link.ping().await.unwrap();
    let id = link.identity().to_owned();
    drop(link);
    task.await.unwrap().unwrap();
    id
}
#[tokio::test]
async fn same_server_different_addresses_but_not_same_password_other_server() {
    let login = Login::new("demo", "local test password".to_string()).unwrap();
    let home = Account::register(&login).unwrap();
    let unrelated = Account::register(&login).unwrap();
    let first = identify(&home, &login).await;
    assert_eq!(first.len(), 64);
    assert_eq!(first, identify(&home, &login).await);
    assert_ne!(first, identify(&unrelated, &login).await);
    let changed = Login::new("demo", "rotated test password".into()).unwrap();
    let updated = home.reset_password(&changed).unwrap();
    assert_eq!(first, identify(&updated, &changed).await);
}
