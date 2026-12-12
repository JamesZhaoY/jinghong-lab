<p align="center">
  <img src="assets/banner.jpg" alt="jinghong · 翩若惊鸿，落地无声" width="100%" />
</p>

<h1 align="center">jinghong</h1>

<p align="center">
  <strong>翩若惊鸿，落地无声</strong><br />
  面向隐身自动化与逆向研究的隔离工作台
</p>

<p align="center">
  <a href="https://github.com/JamesZhaoY/jinghong/releases"><img src="https://img.shields.io/github/v/release/JamesZhaoY/jinghong?style=flat-square&color=6d7cff" alt="Latest Release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-35d39b?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Python-3.11%2B-3776ab?style=flat-square" alt="Python 3.11+" />
  <img src="https://img.shields.io/badge/React-19-61dafb?style=flat-square" alt="React 19" />
  <img src="https://img.shields.io/badge/Docker-3%20Containers-2496ed?style=flat-square" alt="Docker 3 Containers" />
</p>

<p align="center">
  <a href="https://jameszhaoy.github.io/jinghong/">在线演示</a> ·
  <a href="CHANGELOG.md">更新记录</a> ·
  <a href="#快速启动">快速启动</a> ·
  <a href="#系统架构">系统架构</a>
</p>

---

## 这是什么

`jinghong` 是一套自托管、纯 Docker 部署的 AI 自动化工作台。它把 **隐身浏览器（Camoufox）**、
**逆向分析引擎（REA）**、**多协议代理池**、**内置双引擎邮箱** 和 **多协议流式大模型编排**
收进三个职责分离的容器里，你只需要打开一个网页就能指挥一个能自己动手的 Agent：

> 描述目标 → Agent 拆解步骤 → 走协议或开浏览器执行 → 遇到验证码调用视觉辅助 →
> 拿到结果后提交凭据 / 文档提案 → 你在「待审核」里批准入库。

执行面默认没有任何公网路由，浏览器画面、代理出口和文件读写全部经过网关与路径校验。
适合做自有系统测试、授权范围内的安全研究，以及需要可审计执行过程的长链路自动化。

> **合规提示**：本项目仅供学习、安全研究与授权范围内的自动化测试。请遵守目标站点的
> 服务条款与当地法律法规，详见文末[免责声明](#免责声明)。

## 在线演示

**<https://jameszhaoy.github.io/jinghong/>**

纯静态页面，接口全部由页面内 mock 提供，不连接 Docker、代理、邮箱或任何模型，也不会上传数据。
它由 CI 从 `web/` 直接构建部署，与真实界面同源，不存在第二份 UI。

## 能力一览

| 模块 | 能力 |
| :--- | :--- |
| **AI 编排** | OpenAI Chat / OpenAI Responses / Anthropic Messages / Gemini Native 四协议流式统一；Tool Calling、无限轮次、深度推理流、用量统计、多供应商切换 |
| **隐身浏览器** | Camoufox 按会话隔离实例、1440×900 实时画面（noVNC）、居中防遮挡点击、受控多 `browser_id` 并发 |
| **验证码处理** | iframe 内受控驱动（`captcha_driver`）+ 截图视觉辅助（`vision_solve_captcha`）+ 最终人工接管（HITL）三级降级 |
| **代理** | HTTP / HTTPS / SOCKS5 / SOCKS5h / SOCKS4 / SOCKS4a 导入、批量测活、16 路网关槽位、出口 GeoIP 与指纹原子对齐 |
| **邮箱** | Microsoft Graph OAuth2 自动轮换 Refresh Token；iCloud IMAP / 隐藏邮箱 / 可选 iCloud Prime；收件箱 + 垃圾箱取件、验证码确定性提取 |
| **知识沉淀** | 保险库（账号 / 密钥，二次确认与审计）、文档管理（Markdown 研究成果）、待审核（哈希校验的 Agent 提案） |
| **执行记录** | 29 个内置工具、DAG 计划、重复失败熔断、任务检查点与证据化验收；工具记录集中在右侧面板 |
| **交付运维** | 免重建镜像热更新、GitHub Release 检查、一键回滚、深浅主题、移动端布局、`⌘K` 命令面板 |

## 界面

八个一级视图，桌面端左侧图标栏 + 会话侧栏，≤820px 自动切换为底部导航与抽屉：

| 视图 | 用途 |
| :--- | :--- |
| **首页** | 任务、待审核、知识库与运行环境一屏总览，四盏健康灯 |
| **工作台** | 多分窗（同页最多 6 个）流式对话、工具卡片、推理链、右侧执行记录与实时画面 |
| **工作空间** | 浏览 / 预览 / 下载 / 删除 / 清理沙盒文件，按任务隔离目录 |
| **保险库** | 站点侧栏、类型筛选、密钥单独核对与「立即锁定」 |
| **文档管理** | 站点研究结果统一为 Markdown，模板新建、引用凭据、导出 |
| **待审核** | 集中处理凭据与文档提案，展示内容哈希，驳回需填原因 |
| **邮箱管理** | 双引擎账号导入、租用取件、验证码回填 |
| **系统设置** | 模型配置、代理配置、版本与环境（热更新 / CHANGELOG）、账户安全 |

快捷键：`⌘K` / `Ctrl+K` 命令面板，`⌘J` / `Ctrl+J` 切换深浅主题，
`⌘B` / `Ctrl+B` 收起会话侧栏，`⌘F` / `Ctrl+F` 在工作台内查找。

## 系统架构

控制面、网络网关、空气隔离执行面三层分离。执行容器没有公网默认路由，也触碰不到宿主机
文件系统或 Docker Daemon；所有对外流量、浏览器画面和工具调用都经由内部令牌鉴权的网关桥接。

```mermaid
flowchart LR
  User["浏览器 UI :10000"]

  subgraph Host["宿主机持久卷 ./data"]
    DB["host_state.db / mail_vault.db"]
    AppRt["app_runtime :ro"]
    SBRoot["sandbox_root"]
    Runtimes["camoufox_cache / rea_env"]
  end

  User -->|HTTP + WS| Web["jinghong-web<br/>FastAPI · 编排 · LLM · 邮箱"]
  Web -->|内部 RPC + token| GW["jinghong-gateway<br/>RPC · noVNC · 代理槽位"]
  GW -->|仅 sandbox_net| SB["jinghong-sandbox<br/>Xvfb · Camoufox · REA"]
  GW -->|egress_net| Net(["目标站点"])
  Web --- DB
  Web --- AppRt
  GW --- AppRt
  SB --- SBRoot
  SB --- Runtimes
```

### 三个容器

| 容器 | 网络 | 职责 | 加固 |
| :--- | :--- | :--- | :--- |
| `jinghong-web` | `egress_net` | Web 控制台、AI 编排状态机、多协议 LLM 网关、内置邮箱、运行时下载、SQLite 与 `0600` 密钥库 | `cap_drop: ALL`、`no-new-privileges`、无 `docker.sock` |
| `jinghong-gateway` | `egress_net` + `sandbox_net` | 内部 RPC 与 noVNC 转发、16 路代理槽位（`:19001–19016`）、出口 GeoIP 探测 | `cap_drop: ALL`、私网 / 回环 / 元数据地址 SSRF 拦截 |
| `jinghong-sandbox` | 仅 `sandbox_net`（`internal: true`） | Camoufox 隐身浏览器、HAR & JS/WASM 采集、REA MCP 引擎、受限文件与 Python 执行 | 非特权 `uid=1000`、`mem_limit: 4g`、`shm_size: 4gb`、无公网默认路由 |

### 目录结构

```text
jinghong/
├── compose.yaml              # 三容器编排与双隔离网络
├── start.sh / stop.sh        # 一键启停（自动生成随机内网令牌）
├── VERSION                   # 产品版本号，对接 GitHub Releases
├── docker/                   # 三个 Dockerfile、依赖清单、指纹工具、Caddy 反代
├── host/                     # 控制面：app.py、agent_orchestrator.py、llm_gateway.py、
│                             #   state_db.py、maildesk_bridge.py、app_updater.py …
├── gateway/                  # RPC / noVNC 桥接与多协议代理池
├── sandbox/                  # 浏览器驱动、验证码驱动、REA 客户端、路径守卫
├── frontend/                 # React 19 + TypeScript + Vite 源码
│   ├── src/shell/            # 图标栏、会话侧栏、顶栏、命令面板、快捷键
│   ├── src/chat/             # 流式对话、工具卡片、推理链、HITL、提案卡片
│   ├── src/{home,space,vault,docs,review,mail,settings,stage,panes}/
│   ├── src/stores/           # zustand：会话、事件、UI、更新状态
│   └── src/lib/              # API / WS / noVNC 适配层与类型
├── web/                      # 构建产物（提交入库）——容器直接静态托管
├── tests/                    # pytest 测试
├── tools/build_demo.py       # 由 web/ 生成静态演示站
└── data/                     # 运行时持久卷（gitignore）
```

`frontend/` 是唯一的 UI 源码，`web/` 是它的构建产物。运行镜像仍是纯 Python，不安装 Node，
所以容器构建、离线运行和热更新都不受前端工具链影响；CI 会校验 `web/` 与源码一致。

## 快速启动

前置条件：Docker 与 Docker Compose v2。

```bash
git clone https://github.com/JamesZhaoY/jinghong.git
cd jinghong
./start.sh
```

或直接使用 Compose：

```bash
docker compose up -d --build
```

打开 **<http://localhost:10000>**，首次访问会要求设置管理员密码（至少 8 位）。

停止：

```bash
./stop.sh          # 或 docker compose down
```

### 首次配置

1. **系统设置 → 模型配置**：添加供应商（Base URL、API Key、模型名），可勾选一个
   「视觉辅助」模型用于验证码识别。
2. **系统设置 → 代理配置**：导入代理，批量测活后启用需要的槽位。
3. **系统设置 → 版本与环境**：按需初始化 Camoufox 与 REA 运行时（首次下载约 1GB+，
   之后缓存在 `data/`，重建镜像不需要重新下载）。
4. **邮箱管理**：导入 Microsoft Graph 或 iCloud 账号，用于接收验证码。

环境变量见 `.env.example`：

```ini
WORKBENCH_BIND=127.0.0.1     # 只想本机访问时设为回环
WORKBENCH_PORT=10000
JINGHONG_GITHUB_REPO=JamesZhaoY/jinghong
# JINGHONG_GITHUB_TOKEN=      # 私有仓库在线检查 Release 时需要
```

### 登录与访问

- 密码使用 `hashlib.scrypt` 加盐哈希，仅保存在 `data/secrets.json`（`0600`）。
- 会话是服务端会话表，Cookie 为 `HttpOnly + SameSite=Lax`，HTTPS 下追加 `Secure`。
- `/api/*`、`/ws/events`、`/novnc/*` 全部受保护；同一 IP 15 分钟内 10 次登录失败锁定 15 分钟。
- 忘记密码：`docker exec jinghong-web python -m host.auth reset-password 新密码`
- 局域网访问：默认监听 `0.0.0.0:10000`，手机直接打开 `http://<本机IP>:10000`。

需要 TLS 时启用 Caddy profile（会处理 Let's Encrypt 或自签证书）：

```bash
docker compose --profile https up -d
```

详见 [docker/caddy/README.md](docker/caddy/README.md)。**不要把端口直接暴露到公网**；
外网访问请走 Tailscale 或 Cloudflare Tunnel。

## 使用方式

### 一次典型任务

1. 在工作台新建会话，描述目标（例如「在这批站点完成注册并验证邮箱」）。
2. Agent 先尝试协议层直连；需要渲染或交互时打开 Camoufox，右侧出现实时画面。
3. 遇到验证码：优先 `captcha_driver` 在 iframe 内受控求解，其次 `vision_solve_captcha`
   交给视觉模型读取，最后才 `browser_wait_for_human` 请求人工接管。
4. 每个工具调用以紧凑胶囊出现在对话流，参数、结果、DAG 与用量在右侧执行记录里。
5. 需要入库的凭据或文档，Agent 只能提交提案；你在「待审核」核对哈希后批准写入。

### 沙盒文件约定

- 临时脚本与中间产物放在 `/sandbox/tmp/<会话实例>/`，`sandbox_fs` 默认写入此处。
- 最终成果用 `persist=true` 写入 `/sandbox/workspace`。
- Python 运行器受 Landlock 限制，仅能写当前实例临时目录（要求内核 ABI ≥ 3）。
- 「工作空间 → 清理工作空间」默认只清 `tmp`，存在运行中任务时禁止批量清理。

### 分窗

工作台同页最多 6 个会话分窗，共享一条 `/ws/events` 连接，按 `run_id` 独立订阅；
刷新后恢复分窗，关闭分窗不会停止运行中的任务。也可以把会话「独立打开」到新浏览器窗口。

## 热更新

**系统设置 → 版本与环境 → 检查版本** 会读取 GitHub Releases：

- 未改动 Docker / 依赖配置的版本：下载发布包 → 校验指纹与 Python 语法 → 原子切换
  `data/app_runtime/current` → 按 `sandbox → gateway → web` 顺序平滑重载，可一键回滚。
- 改动了 `compose.yaml`、`docker/*` 或 `docker/requirements-*.txt` 的版本：更新器会拦截，
  需在宿主机执行 `git pull && docker compose up -d --build`。

## 开发

前端：

```bash
cd frontend
npm ci
npm run dev        # 本地开发
npm run typecheck  # tsc --noEmit
npm run build      # 产物输出到 ../web/
```

后端与测试：

```bash
python -m pytest tests/ --ignore=tests/test_workbench_core.py -q
ruff check host sandbox tests --select=F,E9
```

静态演示站：

```bash
python3 tools/build_demo.py --out /tmp/jinghong-demo
```

提交前请确认 `web/` 与 `frontend/` 同步（CI 会重新构建并比对差异）。

## 常见问题

**为什么显示「沙盒离线 / 网关离线」？**
健康检查读取 `/api/system/status` 的分层 Docker 状态。先确认三个容器都在运行：
`docker compose ps`；再打开「系统设置 → 版本与环境」查看 gateway 与 sandbox 的探测结果。

**热更新后界面没变？**
强刷浏览器（`⌘⇧R`）。热更新切换的是 `data/app_runtime/current`，静态资源带 hash，
旧页面仍会引用旧 chunk。

**视觉辅助模型一直失败？**
确认该供应商支持图像输入，且已在「模型配置」里勾选唯一一个「视觉辅助」；
调用日志在运行日志中，能看到具体是超时、鉴权还是返回格式问题。

## 更新记录

完整版本变更见 [CHANGELOG.md](CHANGELOG.md)，也可以在应用内「版本与环境 → 更新记录」查看。

## 贡献

欢迎 Issue 与 PR。请保持：

- 不破坏「纯 Python 运行镜像」约束（不要给运行镜像加 Node）。
- 修改 `frontend/` 后提交重新构建的 `web/`。
- 新增能力优先做成独立工具或模块，避免改动既有 API 契约。
- 提交前跑通 typecheck、前端构建与 pytest。

## 免责声明

本项目（`jinghong`）**仅供个人学习、安全研究、自动化测试与逆向工程技术交流使用**：

1. **合法合规**：遵守所在国家 / 地区法律法规、网络安全法及目标平台服务条款，
   仅在获得明确授权的环境、自有系统或公开合规范围内使用。
2. **禁止非法用途**：严禁用于未经授权的入侵、恶意爬取、批量滥用、撞库、
   绕过安全机制、侵犯隐私或损害第三方权益的行为。
3. **责任自负**：本项目按「现状」（AS IS）提供，作者与贡献者不对使用或误用导致的
   任何直接或间接损失、账号风险、数据损坏或法律责任承担担保与赔偿责任。
4. **第三方组件**：集成的 Camoufox、REA 等第三方开源组件遵循其各自协议与使用规范。

下载、部署或使用本项目即视为已阅读并同意上述条款。

## 开源协议

[MIT License](LICENSE)
