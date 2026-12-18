use std::{
    fs,
    process::{Command, Stdio},
};
#[test]
fn installer_never_takes_a_password_on_the_command_line() {
    let tmp = std::env::temp_dir().join(format!("omw-setup-{}", std::process::id()));
    fs::create_dir(&tmp).unwrap();
    let out = Command::new(env!("CARGO_BIN_EXE_omw-server"))
        .env("HOME", &tmp)
        .args(["init", "not-a-real-secret"])
        .stdin(Stdio::null())
        .output()
        .unwrap();
    assert!(!out.status.success());
    assert!(!String::from_utf8_lossy(&out.stderr).contains("not-a-real-secret"));
    assert!(!tmp.join(".config/oh-my-workspace/account.secret").exists());
    fs::remove_dir_all(tmp).unwrap();
}
