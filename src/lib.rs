//! A TCP stream protected by Noise. No remote commands or port forwarding in v1.
mod auth;
mod workspace;
pub use auth::{Account, Login};
pub use workspace::{Profile, Vault, Workspace};
mod routes;
pub use routes::{Report, Route};
mod router;
pub use router::{Router, Snapshot};
mod session;
pub use session::{Session, Status};

use snow::{Builder, TransportState};
use std::{
    io::{self, Error, ErrorKind},
    net::SocketAddr,
    time::{Duration, Instant},
};
use tokio::{
    io::{AsyncReadExt, AsyncWriteExt},
    net::TcpStream,
    time::timeout,
};

const PROTOCOL: &str = "Noise_NNpsk2_25519_ChaChaPoly_BLAKE2s";
const DEADLINE: Duration = Duration::from_secs(5);
const MAX_FRAME: usize = 1024;

pub struct Link {
    socket: TcpStream,
    noise: TransportState,
    identity: String,
}

fn invalid(_: snow::Error) -> Error {
    Error::new(ErrorKind::InvalidData, "invalid Noise frame")
}

async fn receive(socket: &mut TcpStream) -> io::Result<Vec<u8>> {
    let len = socket.read_u16().await? as usize;
    if !(16..=MAX_FRAME).contains(&len) {
        return Err(ErrorKind::InvalidData.into());
    }
    let mut frame = vec![0; len];
    socket.read_exact(&mut frame).await?;
    Ok(frame)
}

async fn send(socket: &mut TcpStream, frame: &[u8]) -> io::Result<()> {
    socket.write_u16(frame.len() as u16).await?;
    socket.write_all(frame).await
}

impl Link {
    async fn handshake(mut socket: TcpStream, key: &[u8; 32], client: bool) -> io::Result<Self> {
        socket.set_nodelay(true)?;
        let builder = Builder::new(PROTOCOL.parse().map_err(invalid)?)
            .psk(2, key)
            .map_err(invalid)?
            .prologue(b"oh-my-workspace/2")
            .map_err(invalid)?;
        let mut state = if client {
            builder.build_initiator()
        } else {
            builder.build_responder()
        }
        .map_err(invalid)?;
        let mut buf = [0; MAX_FRAME];
        while !state.is_handshake_finished() {
            if state.is_my_turn() {
                let n = state.write_message(&[], &mut buf).map_err(invalid)?;
                send(&mut socket, &buf[..n]).await?;
            } else {
                let frame = receive(&mut socket).await?;
                let n = state
                    .read_message(&frame, &mut buf)
                    .map_err(|_| Error::from(ErrorKind::PermissionDenied))?;
                if n != 0 {
                    return Err(ErrorKind::InvalidData.into());
                }
            }
        }
        Ok(Self {
            socket,
            noise: state.into_transport_mode().map_err(invalid)?,
            identity: String::new(),
        })
    }

    pub fn identity(&self) -> &str {
        &self.identity
    }

    pub async fn open(addr: SocketAddr, login: &Login) -> io::Result<Self> {
        timeout(Duration::from_secs(12), async {
            let mut socket = TcpStream::connect(addr).await?;
            socket.set_nodelay(true)?;
            let (key, identity) = login.authenticate(&mut socket).await?;
            let mut link = Self::handshake(socket, &key, true).await?;
            link.identity = identity;
            Ok(link)
        })
        .await?
    }

    async fn write(&mut self, msg: &[u8]) -> io::Result<()> {
        let mut buf = [0; MAX_FRAME];
        let n = self.noise.write_message(msg, &mut buf).map_err(invalid)?;
        send(&mut self.socket, &buf[..n]).await
    }

    async fn expect(&mut self, expected: &[u8]) -> io::Result<()> {
        let frame = receive(&mut self.socket).await?;
        let mut buf = [0; MAX_FRAME];
        let n = self.noise.read_message(&frame, &mut buf).map_err(invalid)?;
        if &buf[..n] != expected {
            return Err(ErrorKind::InvalidData.into());
        }
        Ok(())
    }

    /// An error (including a timeout) invalidates this stream. Drop it and reconnect.
    pub async fn ping(&mut self) -> io::Result<Duration> {
        let start = Instant::now();
        timeout(DEADLINE, async {
            self.write(b"ping").await?;
            self.expect(b"pong").await
        })
        .await??;
        Ok(start.elapsed())
    }
}

pub async fn serve_peer(mut socket: TcpStream, account: &Account) -> io::Result<()> {
    socket.set_nodelay(true)?;
    let mut link = timeout(Duration::from_secs(12), async {
        let key = account.authenticate(&mut socket).await?;
        Link::handshake(socket, &key, false).await
    })
    .await??;
    // NNpsk2: the peer must demonstrate possession on the first encrypted ping.
    // Never grant access or send application data before that proof.
    loop {
        match timeout(Duration::from_secs(15), link.expect(b"ping")).await? {
            Err(e) if e.kind() == ErrorKind::UnexpectedEof => return Ok(()),
            result => result?,
        }
        timeout(DEADLINE, link.write(b"pong")).await??;
    }
}
