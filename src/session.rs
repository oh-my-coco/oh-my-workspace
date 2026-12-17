use crate::{Link, Login};
use serde::Serialize;
use std::{io::ErrorKind, net::SocketAddr, time::Duration};
use tokio::{sync::watch, task::JoinHandle, time::sleep};

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "state", rename_all = "camelCase")]
pub enum Status {
    Connecting,
    Connected { ms: u64 },
    Rejected,
    Reconnecting,
    Unreachable,
}

/// Each connection owns its own status channel, including after cancellation.
pub struct Session {
    updates: watch::Receiver<Status>,
    task: JoinHandle<()>,
}

impl Session {
    pub fn start(addr: SocketAddr, login: Login) -> Self {
        let (tx, updates) = watch::channel(Status::Connecting);
        let task = tokio::spawn(async move {
            let mut online_before = false;
            let mut delay = 1;
            loop {
                match Link::open(addr, &login).await {
                    Ok(mut link) => {
                        while let Ok(rtt) = link.ping().await {
                            online_before = true;
                            delay = 1;
                            tx.send_replace(Status::Connected {
                                ms: rtt.as_millis() as u64,
                            });
                            sleep(Duration::from_secs(3)).await;
                        }
                    }
                    Err(e) if e.kind() == ErrorKind::PermissionDenied => {
                        tx.send_replace(Status::Rejected);
                        return;
                    }
                    Err(_) => (),
                }
                if !online_before {
                    tx.send_replace(Status::Unreachable);
                    return;
                }
                tx.send_replace(Status::Reconnecting);
                sleep(Duration::from_secs(delay)).await;
                delay = (delay * 2).min(15);
            }
        });
        Self { updates, task }
    }

    pub fn status(&self) -> Status {
        self.updates.borrow().clone()
    }

    pub async fn changed(&mut self) -> Option<Status> {
        self.updates.changed().await.ok()?;
        Some(self.updates.borrow_and_update().clone())
    }
}

impl Drop for Session {
    fn drop(&mut self) {
        self.task.abort();
    }
}
