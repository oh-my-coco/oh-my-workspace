"""Run the interactive installer against a disposable HOME and loopback port."""
import os, pty, sys, pathlib, tempfile, select, socket, time, secrets, subprocess, signal, termios

binary = pathlib.Path(sys.argv[1]).resolve()
installer = pathlib.Path('scripts/install.sh').resolve()

def interactive(args, prompts, success):
    pid, fd = pty.fork()
    if pid == 0:
        os.execvp(args[0],args)
    data = b''
    deadline = time.monotonic()+18
    try:
        for prompt, answer in prompts + [(None, None)]:
            while prompt is None or prompt.encode() not in data:
                assert time.monotonic()<deadline, 'prompt timeout: '+str(prompt)
                if not select.select([fd],[],[],1)[0]: continue
                try: chunk=os.read(fd,4096)
                except OSError: chunk=b''
                if not chunk:
                    assert prompt is None, 'missing prompt: '+str(prompt)
                    break
                data+=chunk
                assert all(s.encode() not in data for s in (old,new)), 'password echoed'
            if prompt:
                if answer in (old,new):
                    assert not termios.tcgetattr(fd)[3] & termios.ECHO, 'echo enabled at password prompt'
                data=b''
                os.write(fd,(answer+'\n').encode())
        assert (os.waitpid(pid,0)[1]==0)==success, 'unexpected exit status'
        assert termios.tcgetattr(fd)[3] & termios.ECHO, 'terminal echo not restored'
    finally:
        os.close(fd)
        try: os.kill(pid, signal.SIGKILL);os.waitpid(pid,0)
        except ProcessLookupError: pass

with tempfile.TemporaryDirectory(dir=os.environ.get('TMPDIR')) as home:
    os.environ['HOME']=home
    old,new=secrets.token_hex(16),secrets.token_hex(16)
    with socket.socket() as s:
        s.bind(('127.0.0.1',0)); port=str(s.getsockname()[1])
    root=pathlib.Path(home)
    (root/'omw-agent').write_bytes(binary.read_bytes());(root/'omw-agent').chmod(0o700)
    (root/'install.sh').write_bytes(installer.read_bytes())
    interactive(['bash',str(root/'install.sh'),'--prepare-only'],[('监听 IP','127.0.0.1'),('监听端口',port),('Agent 账号','tester'),('Agent 密码',old),('再次输入密码',old)],True)
    secret=root/'.config/oh-my-workspace/account.secret'
    assert secret.stat().st_mode & 0o777==0o600
    original=secret.read_text();assert old not in original
    exe=str(root/'.local/bin/omw-agent')
    interactive([exe,'init'],[],False)
    interactive([exe,'reset-password'],[('Agent 密码',new),('再次输入密码',old)],False)
    assert secret.read_text()==original
    interactive([exe,'reset-password'],[('Agent 密码',new),('再次输入密码',new)],True)
    assert secret.read_text()!=original and new not in secret.read_text()
    unit=root/'.config/systemd/user/omw-account.service'
    assert '127.0.0.1:'+port in unit.read_text() and new not in unit.read_text()
    print('install / mode 0600 / mismatch / reset / no password echo: OK')
    if len(sys.argv)>2:
        agent=subprocess.Popen([exe,'serve','127.0.0.1:'+port],stdout=subprocess.PIPE)
        try:
            assert agent.stdout is not None and agent.stdout.readline().startswith(b'Agent listening')
            subprocess.run([sys.argv[2],'127.0.0.1:'+port],input=(old+'\n'+new+'\n').encode(),timeout=20,check=True)
        finally:
            agent.terminate();agent.wait()
