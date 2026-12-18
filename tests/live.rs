use omw_link::{Account, Link, Login};
use std::io::{BufRead, BufReader};
use std::process::{Command, Stdio};
use std::{fs, os::unix::fs::PermissionsExt};
#[tokio::test]
async fn real_process_uses_protected_record_and_rejects_old_password_after_reset() {
    let home = std::env::temp_dir().join(format!("omw-login-{}", std::process::id()));
    fs::create_dir(&home).unwrap();
    fs::set_permissions(&home, fs::Permissions::from_mode(0o700)).unwrap();
    let dir = home.join(".config/oh-my-workspace");
    fs::create_dir_all(&dir).unwrap();
    let file = dir.join("account.secret");
    let old = Login::new("guest", format!("old-demo-{}!!", std::process::id())).unwrap();
    let new = Login::new("guest", format!("new-demo-{}!!", std::process::id())).unwrap();
    let server = || {
        let mut c = Command::new(env!("CARGO_BIN_EXE_omw-server"));
        c.env("HOME", &home)
            .args(["serve", "127.0.0.1:0"])
            .stdout(Stdio::piped());
        c
    };
    fs::write(&file, Account::register(&old).unwrap().encode()).unwrap();
    fs::set_permissions(&file, fs::Permissions::from_mode(0o644)).unwrap();
    assert!(!server().output().unwrap().status.success());
    fs::set_permissions(&file, fs::Permissions::from_mode(0o600)).unwrap();
    fs::write(&file, Account::register(&new).unwrap().encode()).unwrap();
    let mut child = server().spawn().unwrap();
    let mut line = String::new();
    BufReader::new(child.stdout.take().unwrap())
        .read_line(&mut line)
        .unwrap();
    let addr = line.split_whitespace().last().unwrap().parse().unwrap();
    let bad = Link::open(addr, &old).await;
    let ok = Link::open(addr, &new).await;
    child.kill().unwrap();
    child.wait().unwrap();
    fs::remove_dir_all(home).unwrap();
    assert!(matches!(bad,Err(e) if e.kind()==std::io::ErrorKind::PermissionDenied));
    assert!(ok.is_ok());
}
