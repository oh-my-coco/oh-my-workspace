use std::{
    io::Write,
    process::{Command, Stdio},
};

#[test]
fn agent_refuses_an_invalid_key_without_printing_it() {
    let mut child = Command::new(env!("CARGO_BIN_EXE_omw-agent"))
        .arg("127.0.0.1:0")
        .stdin(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .unwrap();
    child
        .stdin
        .take()
        .unwrap()
        .write_all(b"not-a-real-pairing-code\n")
        .unwrap();
    let output = child.wait_with_output().unwrap();
    assert!(!output.status.success());
    assert!(!String::from_utf8_lossy(&output.stderr).contains("not-a-real-pairing-code"));
}
