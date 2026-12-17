use omw_link::{serve_peer, Link};
use tokio::net::TcpListener;

#[tokio::test]
async fn encrypted_round_trips() {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let key = [12; 32];
    let peer =
        tokio::spawn(async move { serve_peer(listener.accept().await.unwrap().0, &key).await });
    let mut link = Link::open(addr, &key).await.unwrap();
    link.ping().await.unwrap();
    link.ping().await.unwrap();
    drop(link);
    peer.await.unwrap().unwrap();
}
