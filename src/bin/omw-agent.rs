use omw_link::{serve_peer, Account, Login};
use std::{
    env,
    error::Error,
    fs::{self, OpenOptions},
    io::{self, IsTerminal, Write},
    net::SocketAddr,
    os::unix::fs::{OpenOptionsExt, PermissionsExt},
    path::{Path, PathBuf},
    sync::Arc,
    time::Duration,
};
use tokio::{net::TcpListener, sync::Semaphore};
use zeroize::Zeroizing;

type Result<T> = std::result::Result<T, Box<dyn Error>>;
fn path() -> Result<PathBuf> {
    Ok(PathBuf::from(env::var_os("HOME").ok_or("缺少 HOME")?)
        .join(".config/oh-my-workspace/account.secret"))
}
fn load(file: &Path) -> Result<Account> {
    let meta = file
        .symlink_metadata()
        .map_err(|_| "请先执行 omw-agent init 设置账号")?;
    if !meta.is_file() || meta.permissions().mode() & 0o077 != 0 || meta.len() > 4096 {
        return Err("账号文件无效或权限过宽，文件权限应为 600".into());
    }
    Ok(Account::decode(&Zeroizing::new(fs::read_to_string(file)?))?)
}
// rpassword prints its prompt before entering raw mode. Also hide echo
// during that gap, on the same controlling terminal used by rpassword.
struct HiddenInput(std::fs::File, libc::termios);
impl HiddenInput {
    fn begin() -> io::Result<Self> {
        use std::os::fd::AsRawFd;
        let tty = OpenOptions::new().read(true).write(true).open("/dev/tty")?;
        let mut original = std::mem::MaybeUninit::uninit();
        // SAFETY: tty is open and tcgetattr initializes the output on success.
        if unsafe { libc::tcgetattr(tty.as_raw_fd(), original.as_mut_ptr()) } != 0 {
            return Err(io::Error::last_os_error());
        }
        let original = unsafe { original.assume_init() };
        let mut hidden = original;
        hidden.c_lflag &= !(libc::ECHO | libc::ECHONL);
        // SAFETY: hidden is a valid termios from this same file descriptor.
        if unsafe { libc::tcsetattr(tty.as_raw_fd(), libc::TCSANOW, &hidden) } != 0 {
            return Err(io::Error::last_os_error());
        }
        Ok(Self(tty, original))
    }
}
impl Drop for HiddenInput {
    fn drop(&mut self) {
        use std::os::fd::AsRawFd;
        // SAFETY: the guard owns both the terminal and its original settings.
        if unsafe { libc::tcsetattr(self.0.as_raw_fd(), libc::TCSANOW, &self.1) } != 0 {
            eprintln!("无法恢复终端回显，请执行 stty echo");
        }
    }
}
fn configure(reset: bool) -> Result<()> {
    let file = path()?;
    if !io::stdin().is_terminal() {
        return Err("请在交互终端设置账号和密码".into());
    }
    let previous = if reset { Some(load(&file)?) } else { None };
    let name = if let Some(account) = &previous {
        println!("重置 Agent 账号 {} 的密码", account.username());
        account.username().to_owned()
    } else {
        if file.try_exists()? {
            return Err("账号已存在，请用 omw-agent reset-password 重置密码".into());
        }
        print!("Agent 账号（英文字母、数字、点、横线或下划线）：");
        io::stdout().flush()?;
        let mut text = String::new();
        io::stdin().read_line(&mut text)?;
        text.trim().to_owned()
    };
    let hidden = HiddenInput::begin()?;
    let pass = Zeroizing::new(rpassword::prompt_password(
        "Agent 密码（12–128 个字符，输入时不显示）：",
    )?);
    let confirm = Zeroizing::new(rpassword::prompt_password("再次输入密码：")?);
    drop(hidden);
    if pass != confirm {
        return Err("两次密码不同，未保存".into());
    }
    let login = Login::new(&name, pass.to_string())?;
    let next = match previous {
        Some(account) => account.reset_password(&login)?,
        None => Account::register(&login)?,
    };
    let record = Zeroizing::new(next.encode());
    let dir = file.parent().unwrap();
    fs::create_dir_all(dir)?;
    if !dir.symlink_metadata()?.is_dir() {
        return Err("配置目录无效".into());
    }
    fs::set_permissions(dir, fs::Permissions::from_mode(0o700))?;
    let tmp = file.with_extension(format!("{}.secret", std::process::id()));
    let mut out = OpenOptions::new()
        .write(true)
        .create_new(true)
        .mode(0o600)
        .open(&tmp)?;
    let result = (|| -> io::Result<()> {
        out.write_all(record.as_bytes())?;
        out.sync_all()?;
        if reset {
            fs::rename(&tmp, &file)
        } else {
            fs::hard_link(&tmp, &file)
        }
    })();
    let _ = fs::remove_file(&tmp);
    result?;
    if reset {
        println!("密码已更新。重启 Agent 后新密码生效，已有连接会断开。")
    } else {
        println!("Agent 账号已创建。")
    }
    Ok(())
}
async fn serve(addr: SocketAddr) -> Result<()> {
    let account = Arc::new(load(&path()?)?);
    let listener = TcpListener::bind(addr).await?;
    println!("Agent listening on {}", listener.local_addr()?);
    let slots = Arc::new(Semaphore::new(32));
    loop {
        let permit = slots.clone().acquire_owned().await?;
        let (socket, _) = listener.accept().await?;
        let user = account.clone();
        tokio::spawn(async move {
            let _permit = permit;
            if serve_peer(socket, &user).await.is_err() {
                tokio::time::sleep(Duration::from_secs(2)).await;
            }
        });
    }
}
#[tokio::main(worker_threads = 2)]
async fn main() -> Result<()> {
    let args: Vec<_> = env::args().skip(1).collect();
    match args
        .iter()
        .map(String::as_str)
        .collect::<Vec<_>>()
        .as_slice()
    {
        ["init"] => configure(false),
        ["reset-password"] => configure(true),
        ["serve", addr] => serve(addr.parse()?).await,
        ["serve"] => serve("127.0.0.1:18746".parse()?).await,
        ["--version"] => {
            println!("omw-agent {}", env!("CARGO_PKG_VERSION"));
            Ok(())
        }
        _ => Err("用法：omw-agent init | reset-password | serve [IP:端口] | --version".into()),
    }
}
