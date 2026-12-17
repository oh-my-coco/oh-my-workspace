use omw_link::{parse_key, Link};
use std::io::{BufRead, BufReader, Write};
use std::process::{Command, Stdio};

#[tokio::test]
async fn real_process_accepts_valid_code_only() {
    let mut child = Command::new(env!("CARGO_BIN_EXE_omw-agent"))
        .arg("127.0.0.1:0")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()
        .unwrap();
    let code = hex::encode([18u8; 32]);
    writeln!(child.stdin.take().unwrap(), "{code}").unwrap();
    let mut ready = String::new();
    BufReader::new(child.stdout.take().unwrap())
        .read_line(&mut ready)
        .unwrap();
    let addr = ready.split_whitespace().last().unwrap().parse().unwrap();
    let wrong = Link::open(addr, &[4; 32]).await;
    let mut good = Link::open(addr, &parse_key(&code).unwrap()).await.unwrap();
    let reply = good.ping().await;
    child.kill().unwrap();
    child.wait().unwrap();
    assert!(matches!(wrong, Err(e) if e.kind() == std::io::ErrorKind::PermissionDenied));
    assert!(reply.is_ok());
    assert!(good.ping().await.is_err());
}
