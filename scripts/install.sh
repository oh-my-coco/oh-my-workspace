#!/usr/bin/env bash
set -euo pipefail
umask 077
cd -- "$(dirname -- "$0")"
[[ -t 0 && -x ./omw-agent ]] || { printf '请解压安装包，在 Linux 终端运行 bash install.sh\n' >&2; exit 1; }
mode=${1:-install}
[[ $# -le 1 && ( $mode == install || $mode == --prepare-only ) ]] || exit 1
if [[ $mode == install ]]; then
  systemctl --user show-environment >/dev/null || { printf '需要当前用户的 systemd 会话。\n' >&2; exit 1; }
fi
command -v ss >/dev/null || { printf '请先安装 iproute2。\n' >&2; exit 1; }
read -r -p '监听 IP（本机局域网 IPv4）：' host
[[ $host =~ ^([0-9]{1,3}\.){3}[0-9]{1,3}$ && $host != 0.0.0.0 ]] || { printf '请输入具体的 IPv4 地址。\n' >&2; exit 1; }
ip -o -4 addr show | awk '{split($4,a,"/");print a[1]}' | grep -Fx -- "$host" >/dev/null || { printf '该 IP 不属于本机。\n' >&2; exit 1; }
read -r -p '监听端口 [18746]：' port
port=${port:-18746}
[[ $port =~ ^[1-9][0-9]{0,4}$ ]] && ((port>=1024 && port<=65535)) || { printf '请使用 1024–65535 的端口。\n' >&2; exit 1; }
listeners=$(ss -H -ltn "sport = :$port")
[[ -z $listeners ]] || { printf '端口已占用，请换一个空闲端口；未停止任何服务。\n' >&2; exit 1; }
unit=omw-account.service
units="$HOME/.config/systemd/user"
bin="$HOME/.local/bin"
if [[ ! -e $HOME/.config/oh-my-workspace/account.secret ]]; then
  ./omw-agent init
else
  printf '保留已设置的 Agent 账号和密码。\n'
fi
mkdir -p "$bin" "$units"
tmpbin=$(mktemp "$bin/.omw-agent.XXXXXX")
tmpunit=$(mktemp "$units/.omw-account.XXXXXX")
trap 'rm -f -- "$tmpbin" "$tmpunit"' EXIT
install -m 700 ./omw-agent "$tmpbin"
printf '%s\n' '[Unit]' 'Description=Oh My Workspace Agent' 'After=network-online.target' '' \
  '[Service]' 'Type=exec' "ExecStart=%h/.local/bin/omw-agent serve $host:$port" \
  'Restart=on-failure' 'RestartSec=5' 'NoNewPrivileges=yes' 'UMask=0077' 'LimitCORE=0' '' \
  '[Install]' 'WantedBy=default.target' > "$tmpunit"
mv -fT "$tmpbin" "$bin/omw-agent"
mv -fT "$tmpunit" "$units/$unit"
if [[ $mode == install ]]; then
  systemctl --user daemon-reload
  systemctl --user enable "$unit"
  systemctl --user restart "$unit"
  sleep 1
  systemctl --user is-active --quiet "$unit" && ss -H -ltn "sport = :$port" | grep -F -- "$host:$port" >/dev/null || {
    printf '启动失败，请查看 journalctl --user -u omw-account.service -n 20\n' >&2; exit 1; }
  printf 'Agent 已启动。请在 Mac 填写 IP %s 和端口 %s。\n' "$host" "$port"
else
  printf '配置已写入，未启动服务。\n'
fi
