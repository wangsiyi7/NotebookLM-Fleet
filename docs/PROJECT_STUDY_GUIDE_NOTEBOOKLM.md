# 全项目架构与工程实战学习资料（NotebookLM 深度学习专用版）

> **覆盖范围**：[NotebookLM-Fleet](https://github.com/wangsiyi7/NotebookLM-Fleet)、[Colab-Cloud-Relay](https://github.com/wangsiyi7/Colab-Cloud-Relay)（GitHub: `wangsiyi7/Colab-Cloud-Relay`）、`BaiduPan-MCP`  
> **阅读与学习目标**：从系统全局出发，用清晰直观的工程逻辑理解三个项目是如何协同把 **多账号 Gemini Notebook / NotebookLM 算力池 + Google 云盘中枢 + 百度网盘 SVIP10 + Google Colab Ultra 零 VPN 直传** 打通成一套可插拔的个人 AI 资料中枢的。

---

## 01 · 三大项目全景图与职责分工

整个体系采用“**一个控制中枢 + 两个可独立运行也可嵌入挂载的数据通道项目**”的模块化设计，避免把所有重逻辑塞进单一巨石应用：

| 项目名称 | 核心定位 | 技术栈与入口 | 对外形态 |
| :--- | :--- | :--- | :--- |
| **`NotebookLM-Fleet`** | **全工作区与多账号控制中枢** | Python 3.11+、FastAPI、SQLite WAL (`aiosqlite`)、FastMCP、PyWebView/PyInstaller | Web 控制台（默认 `127.0.0.1:8765`）+ MCP Server（18 工具）+ Windows x64 桌面应用 |
| **`Colab-Cloud-Relay`** | **独立可插拔的 Google Colab 零 VPN 云盘与中转节点** | Python 3.11+、`httpx`、Google Colab `drive.mount` / `userdata` / `runtime.unassign()`、FastAPI Router Factory、FastMCP | GitHub 独立仓库 + `pip install` 可嵌入插件 + CLI (`colab-relay`) + 独立 7 工具 MCP (`colab-relay-mcp`) + 独立 Web UI |
| **`BaiduPan-MCP`** | **百度网盘独立 MCP 与双向同步底座** | Python、`httpx`、CDP 浏览器接管、FastMCP | 独立 MCP Server + `BaiduPanClient` / 同步引擎（其 SVIP10 多段并发与分片上传思路已被抽离融合到 Fleet 与 Colab 引擎中） |

### 为什么这套系统必须由三部分协同？
1. **NotebookLM 的输入特性**：NotebookLM（以及官方 Gemini Notebook v1 REST/MCP）可以直接从 **Google 云盘（Google Drive）** 载入资料，而国内用户的海量资料（PDF 教材、课程视频、研究论文、代码包）往往集中在 **百度网盘 SVIP10**。
2. **本地代理与带宽冲突**：如果在本机同时挂 VPN 访问 Google/NotebookLM，又通过本机把几十 GB 甚至 TB 级文件从百度网盘拖下来再传上 Google 云盘，就会遇到三大痛点：
   - 代理 TUN 模式（`198.18.x.x` Fake-IP）经常导致百度网盘数据面域名 `d.pcs.baidu.com` TLS 握手失败（`SSLEOFError`）；
   - 消耗大量家用宽带与 VPN 节点流量；
   - 占用本地磁盘且本机不能关机。
3. **最优解的分工**：
   - **`NotebookLM-Fleet`** 管“**大脑与调度**”（账号配额池、全库笔记本/Studio 洞察、双通道 API 路由、`NLM_Hub` 五目录、前端控制面板）；
   - **`Colab-Cloud-Relay`** 管“**云端重资产搬运工**”（利用你 Google Ultra 的 Colab 容器直接在 Google 机房内网从百度拉流并写入 Google Drive，0 本机硬盘 / 0 VPN 流量，校验完自动切断）；
   - **`BaiduPan-MCP`** 提供与百度网盘控制面/数据面协议打交道的基础适配器与 MCP 工具生态。

---

## 02 · `NotebookLM-Fleet` 核心架构精讲

### 2.1 分层目录结构（`app/`）

- **入口与数据层**：
  - `app/main.py`：FastAPI 应用生命周期管理（启动时调用 `init_db()`、自动恢复中断任务 `tasks` 与 `cloud_bridge_jobs`、挂载 9 个路由包含可选插件 `colab-cloud-relay`、启动后台 `quota_poller_loop` 与 `scheduler_loop`）。
  - `app/schema.sql` 与 `app/db.py`：采用 SQLite WAL（`PRAGMA journal_mode = WAL` + `PRAGMA foreign_keys = ON` + `busy_timeout = 30000`），维护 `accounts`、`quota_snapshots`、`topics`、`notebooks`、`tasks`、`artifacts`、`app_settings`、`cloud_bridge_jobs`、`cloud_bridge_items`、`colab_jobs` 十张核心表，并内置幂等字段迁移。
- **双通道适配器层（`app/adapters/`）**：
  - **`official_api.py`（Channel 1a：2026-11 Google 官方 v1alpha REST API）** & **`official_mcp_client.py`（Channel 1b：官方 Remote MCP Streamable HTTP）**：使用标准 OAuth 2.0，负责稳定建本、导入文档/文本/URL 来源，不受网页风控影响。
  - **`nlm_py_adapter.py`（Channel 2：`notebooklm-py` 会话通道）**：负责多账号 Studio 产物生成（Audio / Video / Cinematic Video / Slides / Infographic / Flashcards / Quiz / Reports / Mind Map）、下载归档、以及语种代码严格归一化（如将 `zh-Hans` 归一为 Google Wire 格式 `zh_Hans`，且当涉及 `cinematic_video` 电影级音视频时强制采用英文或留出提示词逻辑）。
  - **`router.py`（`CapabilityRouter` 智能路由引擎）**：按能力边界自动分流——**导入来源/建本**优先走可用的 Official API / Remote MCP 通道并支持自动降级兜底；**Studio 算力生成**则路由至 5 小时窗口与周窗口余量充足的账号池（如 Ultra 优先或均衡策略）。
  - **`browser_takeover.py` & `baidupan_adapter.py` & `openlist_adapter.py`**：负责 Windows 隔离桌面环境下的 CMD 拉起 Chrome/Edge CDP 登录接管、百度网盘鉴权/遍历/并行传输与 OpenList 远程云中继。
- **核心业务引擎（`app/core/`）**：
  - **`drive_hub.py`（Google Drive 中枢五目录规范）**：
    - `00_System/backups`（在线一致 `sqlite3.Connection.backup()` 备份，默认保留最新 14 份）
    - `01_Inbox`（待入库收件箱）
    - `02_Topics/<主题名>/{Sources, Artifacts}`（按学习主题解耦归档来源与产物，并严防路径穿越）
    - `03_Exports`（问答与报告 Markdown 导出）
    - `04_Colab_Jobs`（Colab 迁移脚本与执行回执清单）
  - **`quota_poller.py` & `scheduler.py`**：串行防风控调度器，同一账号任务间强制随机延时（默认 8–18 秒），追踪 5 小时与每周滚动窗口消耗。
  - **`coupling.py`**：跨账号主题耦合引擎（主盘共享笔记本 + Google Drive 镜像兜底）。
  - **`win_runtime.py`**：Windows 盘符扫描探测（`detect_google_drive_mounts`）、中文与非法文件名清洗（`sanitize_windows_filename`）、PyInstaller 资源路径定位与桌面托盘适配。

### 2.2 前端一体化中枢（`web/index.html` & `web/notebook.html`）
- **左侧全工作区实时浏览器**：无需离开控制面板，随时在「工作目录 / 云盘资料库 / NLM_Hub」三根切换，支持 Markdown 渲染预览、PDF 内嵌预览、音视频播放，并将文件加入底部“已选资料篮”直接调取到官方 API 或学习主题。
- **主工作区九大功能模块**：额度总览、全库笔记本全景与 Studio 占比分析、双向网盘互通、**Colab 云端直传（独立模块 + 永久云端节点）**、官方 API & MCP 实时实验室、学习主题与批量生成、任务调度队列、云盘资料中枢、台账与备份策略。

---

## 03 · 跨云网盘互通的三引擎演进逻辑

为什么在网盘互通里不能只写一种传输逻辑？

### 痛点根因诊断
真实排查中，我们发现本地代理开启 **TUN 模式** 时，代理会在虚拟网卡返回 `198.18.0.0/15` 网段的 Fake-IP：
- `pan.baidu.com`（控制面：`api/list`、`api/quota`、`api/download` 签名）往往正常返回 `HTTP 200`；
- 但实际下载数据的 CDN 域名 `d.pcs.baidu.com` / `*.baidupcs.com` 在 Fake-IP 接管 TLS 握手时直接出现 `SSLEOFError: UNEXPECTED_EOF_WHILE_READING`。
- 此外，如果目录树极大，旧逻辑“先递归 `walk_files()` 扫完整棵树、再开始第一个文件下载”会导致界面长时间卡死在 `scanning`。

### 三引擎协同矩阵

1. **引擎 1：本机 SVIP10 高速流式引擎（`app/adapters/baidupan_adapter.py` + `app/core/cloud_bridge.py`）**
   - **连通性自诊（`probe_connectivity()`）**：主动分别探测控制面与数据面 IP/TLS，命中 `198.18.0.0/15` Fake-IP 时直接在 UI 横幅给出可复制的 Clash/Mihomo `DIRECT` 分流规则。
   - **连接池与 4 次指数退避重试**：Per-loop 复用 `httpx.AsyncClient`，遇到瞬断按 `0.6s -> 1.5s -> 3.5s` 自动重试。
   - **流式生产者-消费者管道**：`iter_walk_files()` 边遍历边放入 `asyncio.Queue(maxsize=64)`，由 3 个工作协程并发消费；单个子目录无权限或超时通过 `on_dir_error` 隔离记录，不拖垮整批任务。
   - **SVIP10 提速通道**：优先走 `baidu_sign2` 签出的 `pan.baidu.com/api/download` dlink 与 `locatedownload`；`>= 32 MiB` 文件采用 4 并发 Range（`8 MiB/块`）下载写 `.bdpart` 临时文件；上传 `> 32 MiB` 文件走 `precreate` 秒传校验 → `4 MiB` `superfile2` 分片 → `create` 合片；同时对 Windows 超长路径自动加 `\\?\` 前缀。

2. **引擎 2：Google Colab Ultra 零 VPN 云端引擎（TB 级与日常大资料首选）**
   - **核心本质**：让住在 Google 机房旁的 Colab 容器通过 `drive.mount('/content/drive')` 直接向你的 Google Drive 写入，全程**不经本机硬盘、不消耗本机 VPN 流量、关闭本地电脑也能运行**。
   - **防限流机制**：内置单轮写入保护（默认 `700 GB`，避开 Google Drive 单账号每天 `750 GB` 写入硬上限）+ 增量 `skip_existing`；即使搬运几 TB，分天重跑同一任务即可自动秒跳过已完成文件实现无痛断点续传。

3. **引擎 3：OpenList 远程云中继 + Rclone WebDAV 助手（`app/adapters/openlist_adapter.py`）**
   - 如果你有一台长期在线的海外 VPS 或家用 NAS，部署 OpenList 同时挂载百度网盘和 Google Drive，即可通过 `POST /api/bridge/openlist/copy`（底层调用 `/api/fs/copy`）下发服务端直接对拷任务，或一键生成 `rclone copy --webdav-vendor other` 校验命令。

---

## 04 · `Colab-Cloud-Relay` 独立可插拔模块的 5 大工程模式

为了让你能把 Colab 当成任意项目的“永久云盘与传输外挂”，我们把引擎 2 抽离成了一个独立开源 Python 包与 GitHub 仓库（`wangsiyi7/Colab-Cloud-Relay`）。它的核心由 **5 个极具学习价值的工程模式** 组成：

### 模式 1：基于 Google Drive FUSE 的“无服务器”原子文件队列
Colab 容器没有固定公网 IP，本机也不需要穿透内网。两者以共享挂载的 Google Drive 目录 `ColabCloudRelay/` 作为消息总线：
- `queue/<job_id>.json`（待处理工单）
- `running/<job_id>.json`（Colab 领走并实时运行中）
- `done/<job_id>.json` / `failed/<job_id>.json`（带校验结论的终态回执）
- `worker_heartbeat.json`（Colab 状态、RAM、Drive 剩余空间与已处理工单数）
- **原子落盘技巧**：写入工单与心跳一律先写隐藏临时文件 `.tmp`，再调用同盘原子 `replace()`，彻底杜绝 Google Drive 桌面端同步客户端读取到写了一半的残缺 JSON。

### 模式 2：多工单引擎（`baidu_to_gdrive` / `gdrive_to_baidu` / `url_to_gdrive` / `gdrive_organize`）
一个永久守护脚本 `notebooks/Colab_Cloud_Relay.ipynb` 不仅能做百度网盘双向互传，还支持：
- **HTTP/HTTPS 直链离线下载入 Google Drive**（`url_to_gdrive`）：直接把国外大模型权重、论文 PDF、数据集用 Google 机房万兆带宽离线拉入云盘；
- **云盘目录扫描统计**（`gdrive_organize`）：在云端遍历统计大文件 Top 10 与体积分布。

### 模式 3：零明文密钥隔离（Zero-Secret Invariant）
- 生成的 `.ipynb` 模板、`queue/*.json` 工单、GitHub 仓库源码以及回执清单中，**绝对禁止出现任何真实的 `BDUSS`、`STOKEN` 或个人路径**；
- Colab 仅在内存里调用 `google.colab.userdata.get('BAIDU_COOKIE')`（配好一次 Secret 开关即可永久复用）；
- 本机 FastAPI 插件的 `/copy-cookie` 与 `/open-colab` 路由强校验 `request.client.host in ("127.0.0.1", "::1", "localhost", "testclient")`，阻断局域网或外部主机跨源窃取本机 Cookie。

### 模式 4：传输后“逐文件校验 → FUSE 强制刷盘 → 立即切断释放算力”
针对 Google Colab 按运行时连接时长消耗计算单元的机制，实测验证了最稳妥的闭环状态机：
1. **逐一核验（`verify_transferred_files`）**：确认文件存在、已脱去 `.bdpart`/`.part` 临时后缀、且 `dest.stat().st_size == expected_size`；
2. **明确写回终态**：通过共享函数 `_compute_final_status(stats)` 把 `_sync_manifest.json` 和 `done/<job_id>.json` 一并写为准确终态（`completed` / `paused_daily_limit` / `partial_failed` / `failed`）；
3. **FUSE 刷盘等待（`flush_drive_fs`）**：Google Drive 在 Colab 内通过 Linux FUSE 挂载，Python 文件关闭并不等于后台缓存已上传云端，因此主动调用 `os.sync()` + 宽限等待，同时更新 `worker_heartbeat.json` 为 `"disconnected_after_verify"`；
4. **释放计算单元**：调用 Google 官方接口 `google.colab.runtime.unassign()` 自动断开虚拟机，在实测工单 **`CR-5e66fd0e12`**（`28,118` 字节，耗时 `11.6s`）中已真实跑通并自动切断！

### 模式 5：FastAPI 路由工厂 + FastMCP + CLI 三栖封装
- 通过 `create_colab_relay_router(prefix="/api/colab-relay")` 工厂函数，一行 `app.include_router(...)` 即可嵌入任意 FastAPI 系统（已无缝接入 `NotebookLM-Fleet`）；
- 通过 `pyproject.toml` 注册 `colab-relay` CLI 与 `colab-relay-mcp`（7 个标准 MCP 工具），可脱离主项目独立运行和安装。

---

## 05 · 实战排障复盘清单（真实解决过的 8 个关键工程问题）

1. **Windows 桌面隔离会话浏览器无弹窗**：服务运行在隔离会话时直接拉起 Chrome/Edge 不可见；通过生成桌面 CMD 启动脚本 + CDP 端口探测实现持久化接管登录。
2. **Studio 语言参数拒收报错**：官方 Studio 接口要求 `zh_Hans`（下划线）而非 `zh-Hans`（连字符），且 `cinematic_video` 需要特定英文/提示词规则，在入队与重试两处统一用 `normalize_studio_language` / `resolve_studio_language_for_kind` 护栏拦截。
3. **多账号多 Google Drive 盘符错位**：本机同时挂载 `G:`、`H:`、`I:` 三个 Google 账号云盘时，按字母扫描会误落入第一个盘符；在面板一键配置中显式传入 `NotebookLM-Fleet` 当前主盘 `drive_library_root`，对齐同一账号云端队列。
4. **GitHub 打开 Colab 触发第三方拦截弹窗**：从 `colab.research.google.com/github/...` 打开会触发警告框且易在自动化下卡焦点；新增本地绑定 `colab_drive_url` 配置，绑定自己在 Google 云盘里的笔记本直链后零弹窗一键打开。
5. **TUN Fake-IP 导致 `d.pcs.baidu.com` 断流**：通过控制面/数据面对比探测快速识别 `198.18.0.0/15` 并切换至 Colab 零 VPN 引擎或直连分流规则。
6. **`_sync_manifest.json` 终态覆盖滞后**：初版在 `execute_ticket` 写 manifest 时未填入计算后的最终 `status`，导致里面仍残留 `running`；已抽象 `_compute_final_status(stats)` 统一赋值。
7. **Windows 路径超过 260 字符限制**：深层网盘目录同步到本地时通过 `_win_long_path()` 自动补齐 `\\?\` 长路径前缀。
8. **中文输入法与动态 HTML DOM 安全**：前端检索框拦截 `!e.isComposing && e.keyCode !== 229` 防止拼写回车误提交；自动化脚本每次修改前端后必须过 `node --check` 与 DOM ID 全引用零缺失审计（`missing=[]`）。

---

## 06 · 放入 NotebookLM 后的深度学习提问与生成指南

当你把这份资料导入新建的 NotebookLM 笔记本后，可以直接向它提出以下高价值问题，或一键生成 Studio 产物：

1. **架构梳理问题**：
   > “请帮我用通俗的语言对比解释：`NotebookLM-Fleet`、`Colab-Cloud-Relay` 和 `BaiduPan-MCP` 之间是如何分工的？为什么 `Colab-Cloud-Relay` 用 Google Drive 文件夹当队列而不用数据库或 HTTP 回调？”
2. **传输原理与排障问题**：
   > “当百度网盘数据面 `d.pcs.baidu.com` 被本地代理 TUN 模式拦截时，本机直连、Colab 零 VPN 和 OpenList 三种引擎各自是怎么解决的？Colab 跑完怎么做到既不丢 FUSE 缓存又能立刻 `unassign` 省计算单元？”
3. **安全与可插拔设计问题**：
   > “拆解这套系统在零明文密钥隔离、`.tmp -> replace()` 原子写入、以及 FastAPI 路由工厂插件化方面有哪些值得我在其他开源项目里复用的工程模式？”
4. **推荐生成的 NotebookLM Studio 产物**：
   - 生成一份 **深度探讨音频（Audio Overview）**：在自定义提示词里写 *"重点对比本机直传与 Google Colab 零 VPN 云端队列中转的设计哲学、FUSE 原子写入和计算单元自动回收机制，用工程师对谈的方式讲清楚"*；
   - 生成一份 **测验（Quiz）** 或 **思维导图（Mind Map）**：快速检验对全链路 10 张表、双通道路由器与三引擎分工的掌握程度。
