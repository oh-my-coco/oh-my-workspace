# Oh My Workspace

在 Mac 上连接 Linux 服务器，查看连接状态和往返延迟。客户端通过加密隧道直连服务器上的 Agent，断线后自动重连，不改 Mac 的网络路由。

[下载 Mac 客户端](https://github.com/oh-my-coco/oh-my-workspace/releases/latest/download/Oh-My-Workspace-arm64.dmg) · [下载 Linux Agent](https://github.com/oh-my-coco/oh-my-workspace/releases/latest/download/omw-agent-linux-x86_64.tar.gz) · [版本说明与 SHA-256 校验值](https://github.com/oh-my-coco/oh-my-workspace/releases/latest)

**从 v0.1.2 升级：只换 Mac 客户端即可。** 在可信网络下先用原地址连接一次。验证成功后，原地址会成为第一条线路，已记住的密码会迁移到新的钥匙串记录。无需重设账号。

**从 v0.1.1 升级？先装新版 Agent，再替换 Mac 客户端。** v0.1.2 使用独立账号密码，不能用旧配对码登录。旧服务正在使用 `18746` 时，可为新版选另一个空闲端口，例如 `18748`。保留旧应用和旧服务，等新连接成功后再停旧版。

## 1. 在 Linux 上设置账号

需要 x86_64 Linux、普通用户的 systemd 会话、Bash、curl、tar 和 iproute2（提供 `ip`、`ss`）。Mac 必须能直达服务器，例如两台设备在同一局域网内。不需要在服务器安装桌面、Node.js 或 Rust。

在 Linux 终端登录你打算运行 Agent 的普通用户，查看本机地址：

```sh
ip -br -4 addr show scope global
```

选择 Mac 能访问的那张网卡的 IPv4 地址，例如 `192.168.1.10`，不填末尾的 `/24`。下载并解压到新目录：

```sh
dir=$(mktemp -d) && cd "$dir" &&
curl -fL --retry 2 -o agent.tar.gz https://github.com/oh-my-coco/oh-my-workspace/releases/latest/download/omw-agent-linux-x86_64.tar.gz &&
sha256sum agent.tar.gz
```

与[最新发布页](https://github.com/oh-my-coco/oh-my-workspace/releases/latest)中 Linux 包的 SHA-256 一致后，在**同一个终端**执行：

```sh
tar -xzf agent.tar.gz && bash install.sh
```

按提示填写：

| 提示 | 填什么 |
| --- | --- |
| 监听 IP | 上面选的局域网 IPv4。`127.0.0.1` 只能在服务器本机使用。 |
| 监听端口 | 回车默认 `18746`，或填 `1024` 到 `65535` 之间的空闲端口。 |
| Agent 账号 | 自己设置，1–64 位，支持英文字母、数字、点、横线和下划线。 |
| Agent 密码 | 自己设置，12–128 个字符，输入两次。终端不显示密码或星号是正常的。 |

每台 Agent 目前管理一个账号。**不要填 Linux 系统密码，也不要把密码写进命令、脚本或聊天。** 安装程序不需要 sudo，不会开放防火墙或修改路由。只允许可信网络访问选定的 TCP 端口，不要把它直接映射到公网。

安装成功后，终端会显示 Agent 的 IP 和端口。服务由当前用户的 systemd 管理；是否能在退出登录后继续运行，取决于服务器的用户会话设置。

## 2. 在 Mac 上连接

适用于 Apple 芯片（M 系列）、macOS 13 或更高版本。打开 [DMG](https://github.com/oh-my-coco/oh-my-workspace/releases/latest/download/Oh-My-Workspace-arm64.dmg)，把应用拖入“应用程序”。当前是临时签名的开发版，未经过 Apple 公证。首次访问本地网络时请选择“允许”。

1. 打开客户端，点左侧“服务器”旁的 **＋**。名称随便填，例如“开发机”。
2. 填写 Agent 安装结束时显示的 **IP、端口** 和你设置的 **Agent 账号、密码**。这里不是 SSH 登录，端口也不是 SSH 端口。
3. 点 **测试连接**。收到心跳后会显示延迟，不会保存这次输入的配置或密码。
4. 需要下次免输入时，勾选 **记住密码**；需要打开应用就连接时，再勾选 **启动时自动连接**。这两项默认关闭，最多自动连接一台服务器。
5. 点 **保存并连接**。看到“已连接”和往返延迟后即可使用。要切换服务器，先断开当前连接。

旧版保存的地址可以继续用。选中旧记录，点“补充账号”或“编辑”，核对新版端口后填写账号和密码。旧配对码不能转换成密码。

### 一台服务器怎么用内网和外网两个地址？

在已连接的服务器上点 **编辑**，把原线路改名为“内网”，点 **添加线路**，填写“外网”、公网 IPv4 或域名和对应的外部端口。两条线路必须通往同一个 Agent。客户端不提供公网中继，也不会修改路由器或防火墙。

- 每台服务器可填 1–8 条线路。拖动或点箭头调整顺序，越靠上越优先。不同线路共用一份账号和密码。首次添加建议先用可信的内网地址完成绑定。
- 点 **测试** 单独验证，或在详情页点 **全部检测**。检测会登录并验证加密心跳，不保存草稿。若显示“身份不符”，请检查目标是否正确，不要把另一台机器当作备用线路。
- 默认按顺序尝试，不按延迟抢占。已连接后每 3 秒发一次心跳，掉线自动换线；全部不可达时继续重试。备用线路约每 30 秒检测一轮。更优线路至少连续两次可用、间隔不小于 15 秒，且距上次切换至少 60 秒，才自动切回。
- 点 **切换** 临时指定线路，点 **恢复自动** 回到优先级模式。断线或重新打开应用也会恢复自动。点 **断开连接** 会停止重试和后台检测。
- 编辑不会先断开连接。移除当前地址时，只有找到可用的新线路才会替换；如果验证失败，仍可继续用原连接。取消编辑不保存草稿。

## 3. 重置密码和管理服务

**重置前请先检查 `~/.local/bin/omw-agent --version`。** v0.1.3 的 Agent 重置密码时会保留身份；v0.1.2 的重置操作会生成新身份，建议先升级 Agent 再重置。如果已用旧版重置导致身份变化，请独立确认服务器后，在可信网络下重新添加该服务器。

忘记密码时，在 Linux 上用安装 Agent 的用户执行以下命令，按提示输入两次新密码。**重启会断开当前连接，并使旧密码失效。**

```sh
~/.local/bin/omw-agent reset-password && systemctl --user restart omw-account.service
```

回到 Mac，输入新密码再连接。若之前勾选了“记住密码”，验证成功后会替换钥匙串中的旧密码。

| 操作 | Linux 命令 |
| --- | --- |
| 查看状态 | `systemctl --user status omw-account.service` |
| 查看最近日志 | `journalctl --user -u omw-account.service -n 20 --no-pager` |
| 停止新版 | `systemctl --user stop omw-account.service` |
| 启动新版 | `systemctl --user start omw-account.service` |
| 停止并取消自动启动 | `systemctl --user disable --now omw-account.service` |

要更换地址、端口或更新 Agent，请先停止新版服务，再用新安装包运行 `bash install.sh`。已有账号会保留。客户端启动时检查 GitHub 上的新版本，只提醒，不会自动安装或替你升级 Linux 服务。

## 连不上时先看这里

- **端口已占用**：换一个空闲端口，并在 Mac 上填相同的数字。安装脚本不会停止占用端口的程序。
- **登录失败**：核对 Agent 账号、密码和两端版本。若刚刚重置密码，确认已重启服务，别继续使用旧钥匙串记录。
- **收不到响应**：确认 Agent 正在运行、Mac 有本地网络权限、IP 不是回环或容器地址，防火墙允许 Mac 访问所选 TCP 端口。
- **无法访问钥匙串**：可以重新输入密码，或在编辑页取消“记住密码”后再连接。密码只在你授权后保存在 macOS 钥匙串中，不写入服务器列表。

## 功能边界与开发

当前版本只验证身份、维持加密连接和显示心跳延迟。它不是系统 VPN，不提供 SSH 终端、远程网页、文件管理或端口转发。这些功能计划通过插件扩展。

[本地开发与发布](docs/onboarding/本地启动.md) · [连接原理](docs/onboarding/架构总览.md) · [代码目录](docs/onboarding/模块地图.md)
