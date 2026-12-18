# @dong-victor/dsh-starter

DSH 独立运行配置插件：模仿 IntelliJ IDEA 运行/调试配置（Run/Debug Configurations），直接集成在 DSH 原生右侧栏中，支持 npm / Spring Boot / Python / 自定义命令执行、历史保存、快捷启动与实时日志查看。

## 功能

- **运行配置管理**：创建、编辑、删除运行配置，持久化到工作区 `.dsh/run-configs.json`
- **全局服务**：编辑弹窗勾选「全局服务」后，配置存入用户级 `~/.dsh/starter/run-configs.json`，切换工作空间后依旧显示、可直接启动（详见下方「全局服务」）
- **快捷启动**：一键启动命令，支持多实例并行运行
- **实时日志**：WebSocket 实时推送 stdout/stderr，ANSI 彩色渲染，支持点击日志中的源码堆栈直接跳转到 DSH 原生右侧栏对应文件与行号
- **IDEA 服务面板式布局**：左侧 1/3 配置树（按类型分组）+ 右侧 2/3 日志流，支持自动横竖分栏
- **插件详情页设置**：运行环境路径（`JAVA_HOME` / Node / Python / Maven）及日志行为开关位于 **设置 → 插件 → `@dong-victor/dsh-starter` → 详情**
- **Agent 原生工具**：注册 12 个 `starter_*` 工具，支持在对话中扫描项目、增删改配置、启停/重启服务与读取实时/历史日志
- **跨平台进程管理**：跨平台命令解析（Windows `cmd.exe /d /s /c`，POSIX `/bin/sh -c`）与进程树遍历/清理（Windows `taskkill /T` + CIM 快照，POSIX process group kill + `ps`）

## 配置类型

| 类型 | 默认命令 | 说明 |
| --- | --- | --- |
| `npm` | `npm run dev` | Node.js 前端项目 |
| `springboot` | `mvn spring-boot:run` | Spring Boot 后端项目 |
| `python` | `python main.py` | Python 脚本 |
| `custom` | （空） | 自定义命令 |

## 全局服务

编辑弹窗里的「全局服务」勾选框可将配置从工作区级切换为用户级：

| | 工作区配置 | 全局配置 |
| --- | --- | --- |
| 存储位置 | `<工作区>/.dsh/run-configs.json` | `~/.dsh/starter/run-configs.json` |
| 切换工作空间后 | 不可见 | 依旧可见，配置树上带「全局」标记 |
| 工作目录 `cwd` | 相对路径按当前工作空间解析 | 保存时固定为绝对路径 |
| 启动时的工作区限制 | 运行目录必须在当前工作空间内 | 不受限制（可指向任意已存在目录） |

- **勾选即迁移**：勾选「全局服务」后从工作区文件移至用户级文件（保留 id 与运行历史）；取消勾选则移回当前工作空间。
- **日志位置不变**：日志始终写入当前工作空间的 `logs/` 目录。
- **Agent 工具支持**：`starter_create_config` / `starter_update_config` 接受 `global: true|false`；`starter_list_configs` 会标出 `[全局]`。

## 安装

环境要求：DSH `>=0.3.0-rc.1 <0.4.0`。

```bash
dsh plugin --profile <name> add @dong-victor/dsh-starter
```

安装后重启 DSH，在右侧栏引导页点击「服务」即可打开；环境路径等设置在 **设置 → 插件 → `@dong-victor/dsh-starter` → 详情** 中配置。

## 构建

```bash
pnpm install
pnpm run build
```

产物：
- `lib/index.js` — Host 端 ESM（`/api/dsh-starter/*` HTTP 路由、日志 WebSocket、进程管理与 Agent 工具）
- `lib/client.js` — Client 端 CJS bundle（React UI，通过 `ctx.sidebarRightTabs` 与 `ctx.slots` 挂载右侧栏与插件详情页）

## 架构

```
Host (Node.js)                      Client (Browser)
┌──────────────────────┐            ┌──────────────────────────┐
│ configStore.ts       │  REST API  │ ServicesTab.tsx          │
│ processManager.ts    │◄──────────►│ ConfigTree.tsx           │
│ routes.ts            │  WebSocket │ LogView.tsx / History    │
│ agentTools.ts        │            │ SettingsPanel.tsx        │
│ fence.ts / gate.ts   │            │ (plugins.detail.section) │
└──────────────────────┘            └──────────────────────────┘
```

## License

MIT
