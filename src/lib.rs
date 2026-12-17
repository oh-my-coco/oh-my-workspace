//! A TCP stream protected by Noise. No remote commands or port forwarding in v1.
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

pub fn parse_key(code: &str) -> Result<[u8; 32], &'static str> {
    let mut key = [0u8; 32];
    hex::decode_to_slice(code.trim(), &mut key).map_err(|_| "配对码应为 64 位十六进制字符串")?;
    Ok(key)
}

pub struct Link {
    socket: TcpStream,
    noise: TransportState,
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
            .prologue(b"oh-my-workspace/1")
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
        })
    }

    pub async fn open(addr: SocketAddr, key: &[u8; 32]) -> io::Result<Self> {
        timeout(DEADLINE, async {
            Self::handshake(TcpStream::connect(addr).await?, key, true).await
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

pub async fn serve_peer(socket: TcpStream, key: &[u8; 32]) -> io::Result<()> {
    let mut link = timeout(DEADLINE, Link::handshake(socket, key, false)).await??;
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
