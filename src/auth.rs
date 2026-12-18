//! One local registration per server. Both sides bind the username in OPAQUE;
//! neither username nor password needs a cleartext field on the network.
use crate::{receive, send};
use opaque_ke::{
    argon2::Argon2, CipherSuite, ClientLogin, ClientLoginFinishParameters, ClientRegistration,
    ClientRegistrationFinishParameters, CredentialFinalization, CredentialRequest,
    CredentialResponse, Identifiers, Ristretto255, ServerLogin, ServerLoginParameters,
    ServerRegistration, ServerSetup, TripleDh,
};
use rand::rngs::OsRng;
use std::io::{self, ErrorKind};
use tokio::net::TcpStream;
use zeroize::Zeroizing;

struct Suite;
impl CipherSuite for Suite {
    type OprfCs = Ristretto255;
    type KeyExchange = TripleDh<Ristretto255, sha2::Sha512>;
    type Ksf = Argon2<'static>;
}
fn ids(name: &str) -> Identifiers<'_> {
    Identifiers {
        client: Some(name.as_bytes()),
        server: Some(b"oh-my-workspace/2"),
    }
}
fn denied<T>(_: T) -> io::Error {
    ErrorKind::PermissionDenied.into()
}
fn valid_name(name: &str) -> bool {
    (1..=64).contains(&name.len())
        && name
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"._-".contains(&b))
}
#[derive(Clone)]
pub struct Login {
    username: String,
    password: Zeroizing<String>,
}
impl Login {
    pub fn new(name: &str, password: String) -> Result<Self, &'static str> {
        let password = Zeroizing::new(password);
        if !valid_name(name) {
            return Err("账号限 1–64 位英文字母、数字、点、横线或下划线");
        }
        if !(12..=128).contains(&password.chars().count())
            || password.trim().is_empty()
            || password.chars().any(char::is_control)
        {
            return Err("密码需要 12–128 个字符，不能全为空格或包含控制字符");
        }
        Ok(Self {
            username: name.into(),
            password,
        })
    }
    pub(crate) async fn authenticate(
        &self,
        socket: &mut TcpStream,
    ) -> io::Result<(Secret, String)> {
        let start =
            ClientLogin::<Suite>::start(&mut OsRng, self.password.as_bytes()).map_err(denied)?;
        send(socket, &start.message.serialize()).await?;
        let response = CredentialResponse::deserialize(&receive(socket).await?).map_err(denied)?;
        let login = self.clone();
        let result = tokio::task::spawn_blocking(move || {
            start
                .state
                .finish(
                    &mut OsRng,
                    login.password.as_bytes(),
                    response,
                    ClientLoginFinishParameters {
                        identifiers: ids(&login.username),
                        ..Default::default()
                    },
                )
                .map_err(denied)
        })
        .await
        .map_err(io::Error::other)??;
        send(socket, &result.message.serialize()).await?;
        Ok((
            noise_key(&result.session_key),
            hex::encode(result.server_s_pk.serialize()),
        ))
    }
}
type Secret = Zeroizing<[u8; 32]>;
// OPAQUE's session key is pseudorandom and used only as the Noise PSK.
fn noise_key(bytes: &[u8]) -> Secret {
    let mut key = Zeroizing::new([0; 32]);
    key.copy_from_slice(&bytes[..32]);
    key
}
pub struct Account {
    username: String,
    setup: ServerSetup<Suite>,
    record: ServerRegistration<Suite>,
}
impl Account {
    pub fn username(&self) -> &str {
        &self.username
    }
    pub fn register(login: &Login) -> io::Result<Self> {
        Self::enroll(login, ServerSetup::<Suite>::new(&mut OsRng))
    }
    pub fn reset_password(self, login: &Login) -> io::Result<Self> {
        if self.username != login.username {
            return Err(io::ErrorKind::InvalidInput.into());
        }
        Self::enroll(login, self.setup)
    }
    fn enroll(login: &Login, setup: ServerSetup<Suite>) -> io::Result<Self> {
        let username = login.username.clone();
        let request = ClientRegistration::<Suite>::start(&mut OsRng, login.password.as_bytes())
            .map_err(denied)?;
        let response = ServerRegistration::start(&setup, request.message, username.as_bytes())
            .map_err(denied)?;
        let upload = request
            .state
            .finish(
                &mut OsRng,
                login.password.as_bytes(),
                response.message,
                ClientRegistrationFinishParameters {
                    identifiers: ids(&username),
                    ..Default::default()
                },
            )
            .map_err(denied)?;
        Ok(Self {
            username,
            setup,
            record: ServerRegistration::finish(upload.message),
        })
    }
    pub fn encode(&self) -> String {
        format!(
            "omw2:{}:{}:{}\n",
            self.username,
            hex::encode(self.setup.serialize()),
            hex::encode(self.record.serialize())
        )
    }
    pub fn decode(text: &str) -> Result<Self, &'static str> {
        const BAD: &str = "账号文件无效，请检查文件或重新初始化";
        let parts: Vec<_> = text.trim_end().split(':').collect();
        let ["omw2", name, setup, record] = parts.as_slice() else {
            return Err(BAD);
        };
        if !valid_name(name) {
            return Err(BAD);
        }
        Ok(Self {
            username: name.to_string(),
            setup: ServerSetup::deserialize(&hex::decode(setup).map_err(|_| BAD)?)
                .map_err(|_| BAD)?,
            record: ServerRegistration::deserialize(&hex::decode(record).map_err(|_| BAD)?)
                .map_err(|_| BAD)?,
        })
    }
    pub(crate) async fn authenticate(&self, socket: &mut TcpStream) -> io::Result<Secret> {
        let login = CredentialRequest::deserialize(&receive(socket).await?).map_err(denied)?;
        let params = || ServerLoginParameters {
            identifiers: ids(&self.username),
            ..Default::default()
        };
        let reply = ServerLogin::start(
            &mut OsRng,
            &self.setup,
            Some(self.record.clone()),
            login,
            self.username.as_bytes(),
            params(),
        )
        .map_err(denied)?;
        send(socket, &reply.message.serialize()).await?;
        let proof = CredentialFinalization::deserialize(&receive(socket).await?).map_err(denied)?;
        let result = reply.state.finish(proof, params()).map_err(denied)?;
        Ok(noise_key(&result.session_key))
    }
}
