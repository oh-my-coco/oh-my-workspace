use omw_link::{parse_key, serve_peer};
use std::{
    env,
    error::Error,
    io::{self, BufRead, Read},
    net::SocketAddr,
    sync::Arc,
};
use tokio::{net::TcpListener, sync::Semaphore};

#[tokio::main(worker_threads = 2)]
async fn main() -> Result<(), Box<dyn Error>> {
    let addr: SocketAddr = env::args()
        .nth(1)
        .unwrap_or_else(|| "127.0.0.1:18746".into())
        .parse()?;
    let mut input = String::new();
    io::stdin().lock().take(67).read_line(&mut input)?;
    let key = parse_key(&input)?;
    drop(input);
    let listener = TcpListener::bind(addr).await?;
    println!("Agent listening on {}", listener.local_addr()?);
    let slots = Arc::new(Semaphore::new(32));
    loop {
        let permit = slots.clone().acquire_owned().await?;
        let (socket, _) = listener.accept().await?;
        tokio::spawn(async move {
            let _permit = permit;
            let _ = serve_peer(socket, &key).await;
        });
    }
}
