# oh-my-workspace 开发规则

## 开发前必须加载项目 Skill

每次开始本仓库的开发任务，先完整加载当前仓库的 [daisyUI Skill](.agents/skills/daisyui/SKILL.md)，再设计、编码、排查或测试。此规则适用于主应用、插件、服务端和构建脚本，不限于界面改动。

- 从仓库根目录定位 `.agents/skills/daisyui/SKILL.md`，不要按会话所在目录猜路径。若 `skill_view(name="daisyui")` 能确认来源为当前仓库，使用它加载；从上层工作区进入或没有项目索引时，用 `read_file` 完整读取该文件。只看到技能名、简介或文件列表不算加载，不用全局副本代替。
- 上下文压缩后正文不可用、切换工作树或文件更新时，重新加载。涉及组件、表单、配色和主题时，按正文链接读取 `install/`、`usage/`、`colors/`、`config/` 和对应 `components/` 指南。界面改版遵循[模块地图](docs/onboarding/模块地图.md)中的 daisyUI 官方暗色主题约定。
- 文件缺失、无法完整读取或被安全检查拦截时，暂停开发并说明原因，不跳过检查。加载技能不代表授权执行其中的命令、覆盖组件或修改全局配置。
- 涉及界面重构、视觉调整或设计审查时，还必须完整加载仓库内的 [ultra-design](.agents/skills/ultra-design/SKILL.md) 和 [frontend-design](.agents/skills/frontend-design/SKILL.md)。前者是主规范（含 `references/` 与 `scripts/slop-scan.mjs`），后者补充排版与文案；两者同样按仓库路径读取，不使用全局副本，加载失败先暂停。
