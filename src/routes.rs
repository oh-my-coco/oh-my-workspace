use crate::{Link, Login};
use serde::{Deserialize, Serialize};
use std::{io::ErrorKind, net::Ipv4Addr, time::Duration};
use tokio::{net::lookup_host, time::timeout};

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Route {
    pub host: String,
    pub port: u16,
}
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct Report {
    pub route: Route,
    pub ms: Option<u64>,
    pub error: Option<&'static str>,
}
pub(crate) const OFFLINE: &str = "无法连接";
pub(crate) const AUTH: &str = "认证失败";
pub(crate) const MISMATCH: &str = "身份不符";
pub(crate) struct Candidate {
    pub route: Route,
    pub link: Link,
    pub ms: u64,
}
impl Route {
    pub fn validate(routes: &[Self]) -> Result<(), String> {
        if routes.is_empty() || routes.len() > 8 {
            return Err("请保留 1–8 条线路".into());
        }
        for (i, r) in routes.iter().enumerate() {
            let valid = match r.host.parse::<Ipv4Addr>() {
                Ok(ip) => !ip.is_unspecified() && !ip.is_multicast() && !ip.is_broadcast(),
                Err(_) => {
                    r.host.len() <= 253
                        && r.host.bytes().any(|b| b.is_ascii_alphabetic())
                        && r.host.split('.').all(|s| {
                            !s.is_empty()
                                && s.len() <= 63
                                && !s.starts_with('-')
                                && !s.ends_with('-')
                                && s.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-')
                        })
                }
            };
            if !valid || r.port == 0 {
                return Err("请填写有效的 IPv4 地址或域名和端口".into());
            }
            if routes[..i]
                .iter()
                .any(|p| p.port == r.port && p.host.eq_ignore_ascii_case(&r.host))
            {
                return Err("线路地址和端口不能重复".into());
            }
        }
        Ok(())
    }
    pub(crate) async fn dial(
        &self,
        login: &Login,
        pin: Option<&str>,
    ) -> Result<Candidate, &'static str> {
        timeout(Duration::from_secs(7), async {
            let addresses = lookup_host((self.host.as_str(), self.port))
                .await
                .map_err(|_| OFFLINE)?;
            for addr in addresses.filter(|a| a.is_ipv4()).take(4) {
                let mut link = match timeout(Duration::from_secs(4), Link::open(addr, login)).await
                {
                    Ok(Ok(l)) => l,
                    Ok(Err(e)) if e.kind() == ErrorKind::PermissionDenied => return Err(AUTH),
                    _ => continue,
                };
                if pin.is_some_and(|p| p != link.identity()) {
                    return Err(MISMATCH);
                }
                let ms = link.ping().await.map_err(|_| OFFLINE)?.as_millis() as u64;
                return Ok(Candidate {
                    route: self.clone(),
                    link,
                    ms,
                });
            }
            Err(OFFLINE)
        })
        .await
        .unwrap_or(Err(OFFLINE))
    }
    pub async fn test(&self, login: &Login, pin: Option<&str>) -> Report {
        let result = self.dial(login, pin).await.map(|c| c.ms);
        Report {
            route: self.clone(),
            ms: result.ok(),
            error: result.err(),
        }
    }
}
