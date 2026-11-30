# NotebookLM-Fleet × Colab-Cloud-Relay 全项目功能清单、技术简览、核心数据流与复刻提示词手册

> **覆盖代码库**：[NotebookLM-Fleet](https://github.com/wangsiyi7/NotebookLM-Fleet)、[Colab-Cloud-Relay](https://github.com/wangsiyi7/Colab-Cloud-Relay)（GitHub: `wangsiyi7/Colab-Cloud-Relay`）、`BaiduPan-MCP`  
> **适用对象**：开发者架构复盘、AI 辅助从零复刻全栈系统、以及多账号 NotebookLM / 跨云大数据自动化管线学习。

---

## 一、完整功能清单（Feature Inventory）

### 1.1 Web 控制台九大模块与子页面（`web/`）

| 入口 / 模块 | 核心功能 | 关键交互与能力 |
| :--- | :--- | :--- |
| **`01` 额度与账号池总览** | 多账号算力台账 | 展示 `Ultra / Pro / Plus / Free` 账号的 5 小时滚动窗口、每周窗口、剩余额度与刷新倒计时；一键全量测额、启用/停用、账号到期提醒与 CMD+CDP 登录接管 |
| **`02` 全库笔记本与 Studio 全景** | 全账号笔记本资产库 | 跨账号同步并检索笔记本，计算 Studio 产物占比分布（Audio / Video / Cinematic Video / Slides / Infographic / Flashcards / Quiz / Mind Map / Reports），支持跳入详情子页 `/notebooks/{id}` |
| **`03` 双向网盘互通（Cloud Bridge）** | 百度网盘 ⇄ Google 云盘 | 浏览百度网盘 SVIP10 与 Google 云盘目录；边扫边下流式管道、4 并发 Range 下载（`.bdpart`）、`superfile2` 4MiB 分片上传、TUN Fake-IP 连通性自诊、OpenList 服务端直接对拷与 `Auto-Ingest` 入库触发 |
| **`04` Colab 零 VPN 云端直传** | 永久云盘中转 & 单次脚本 | 挂载独立开源插件 `/api/colab-relay/*`，一键对齐主盘、复制 Cookie 至剪贴板（127.0.0.1 隔离）、零警告直开自有 `colab_drive_url`、支持 `baidu_to_gdrive` / `gdrive_to_baidu` / `url_to_gdrive` / `gdrive_organize` 四类工单与心跳监测 |
| **`05` 官方 API & Remote MCP 实验室** | 双官方通道调试台 | 免 OAuth 实时握手 `https://notebook.googleapis.com/mcp` 拉取官方 7 个 MCP 工具；在线上传 `client_secret.json`；支持 REST v1alpha 200MB 二进制上传、URL/Markdown 一键入库 |
| **`06` 学习主题与批量生成** | 主题解耦中心 | 关联 `NLM_Hub/02_Topics/<主题名>`，跨账号主共享 + Drive 镜像兜底（`Coupling`）；批量勾选主题下发多类 Studio 产物与对话提问 |
| **`07` 任务调度队列** | 串行防风控队列 | 查看 `pending` / `waiting_quota` / `running` / `deferred_later` / `done` / `failed` 状态，支持单条重试、取消、手动 Trigger Tick 与语种强归一化 |
| **`08` Drive 资料中枢（NLM_Hub）** | 五目录规范浏览 | 浏览管理 `00_System/backups`、`01_Inbox`、`02_Topics`、`03_Exports`、`04_Colab_Jobs`；含左侧持久全工作区边栏（Markdown 渲染 / PDF 预览 / 音视频播放 / 资料篮收集） |
| **`09` 策略与系统诊断** | 安全策略、备份与诊断 | 配置 `conserve_ultra / ultra_first / balanced` 路由策略、防风控延时（默认 8–18s）、`zh_Hans` 语种默认值、JSON 脱敏导出、网页版云盘文件夹选择器与 `/api/system/diagnostics` 运行库探针 |
| **`/notebooks/{id}` & `/learn`** | 详情子页 & 三合一交互实验室 | `/notebooks/{id}` 查看单本详情与 Studio 产物；`/learn` 为独立单页交互学习站点（架构演进吞吐仿真、协议示波与混沌故障仪、12 组件爆炸图与装配沙盒） |

### 1.2 FastAPI 路由分布与 18 个 Fleet MCP 工具

- **FastAPI 路由模块（`app/api/` + `app/main.py`）**：
  - `accounts.py`（15 路由）：账号增删改、测额、CMD 登录脚本生成与 CDP 捕密
  - `cloud_bridge.py`（26 路由）：百度鉴权、列目录、新建目录、Google 云盘安全浏览与 `mkdir`、双向传输任务、OpenList 配置/对拷、Rclone 命令生成
  - `inventory.py`（14 路由）：全库笔记本、Studio 统计扫库、主题 CRUD 与详情生成
  - `main.py`（9 路由）：`/`、`/notebooks/{id}`、`/learn`、`/api/health`、`/api/dashboard`、`/api/settings`、`/api/export/json`
  - `colab.py`（9 路由）+ `colab_cloud_relay` 挂载路由器（`/api/colab-relay/*`）：工单投递、心跳状态、永久笔记本模板渲染与回执核对
  - `official.py`（8 路由）：Official REST v1alpha 与 Remote MCP 探测、`quick-add` 一键入库
  - `system.py`（5 路由）：系统信息、自动探测 Google Drive 盘符、隔离桌面防挂起选夹、Explorer 定位、`diagnostics` 诊断
  - `workspace.py`（5 路由）：三根工作区安全浏览与富媒体只读预览（强制屏蔽 HTML 原始流与敏感凭据）
  - `drive.py`（4 路由）& `tasks.py`（4 路由）：Hub 结构浏览、备份触发、任务创建/批量/取消/重试
- **NotebookLM-Fleet MCP Server（18 个工具，`app/mcp_server.py`）**：
  - 配额与账号：`fleet_quota_overview`、`fleet_poll_quotas`、`fleet_list_accounts`、`fleet_add_account`、`fleet_open_account_browser`
  - 主题与调度：`fleet_list_topics`、`fleet_create_topic_and_ingest`、`fleet_enqueue_batch`、`fleet_task_status`、`fleet_control_task`
  - 网盘与 Colab 桥接：`fleet_bridge_status`、`fleet_bridge_list_baidu`、`fleet_bridge_sync_to_gdrive`、`fleet_bridge_sync_to_baidu`、`fleet_bridge_job_status`、`fleet_bridge_generate_colab`、`fleet_colab_jobs`、`fleet_bridge_openlist_copy`
- **独立可插拔项目 `Colab-Cloud-Relay`（7 工具 MCP + CLI + FastAPI 工厂）**：
  - `colab-relay` CLI 与 `colab-relay-mcp` 独立进程，不依赖 Fleet 亦可独立运行。

---

## 二、技术简览（Technical Overview）

### 2.1 分层系统架构图

```mermaid
flowchart TD
    UI["Web 控制台 & /learn 交互实验室"] --> API["FastAPI 路由层 (9 模块 + /api/colab-relay 插件)"]
    MCP["Antigravity / Claude MCP 客户端"] --> FMCP["FastMCP Server (Fleet 18 工具 / Relay 7 工具)"]
    API --> CORE["核心业务层: Scheduler · QuotaPoller · Coupling · CloudBridge · ColabQueue"]
    FMCP --> CORE
    CORE --> DB["SQLite WAL 十表底座 (14 份 Drive 在线一致性备份)"]
    CORE --> ROUTER["CapabilityRouter 智能双通道路由器"]
    ROUTER --> CH1["Channel 1a Official REST v1alpha & 1b Remote MCP"]
    ROUTER --> CH2["Channel 2 notebooklm-py Studio 算力引擎"]
    CORE --> BRIDGE["跨云三引擎数据面"]
    BRIDGE --> E1["引擎 1 本机 SVIP10 (Range 并发 + superfile2)"]
    BRIDGE --> E2["引擎 2 Colab-Cloud-Relay (Drive FUSE 原子队列 + 零 VPN)"]
    BRIDGE --> E3["引擎 3 OpenList / Rclone 远程服务对拷"]
```

### 2.2 技术栈选型与 10 张 SQLite WAL 核心表

| 层级 | 选型方案 | 工程选型理由 |
| :--- | :--- | :--- |
| **Web & API** | Python 3.11+、FastAPI、Uvicorn、Pydantic v2 | 异步原生协程适配长 IO 轮询、并发下载与 SSE/HTTP 握手 |
| **持久化底座** | SQLite WAL + `aiosqlite` + `sqlite3.Connection.backup()` | 零外部数据库部署门槛；`WAL + synchronous=NORMAL + busy_timeout=30000` 保证前后端并发读写与云盘安全一致备份 |
| **AI 协议双通道** | Official REST v1alpha + Streamable HTTP MCP + `notebooklm-py` | 入库与建本走官方稳定接口，Audio/Slides/Video 走高算力会话池并受语种归一化保护 |
| **桌面与隔离适配** | Windows x64 (`ctypes` Win32 API、CMD + Chrome/Edge CDP) | 精确识别 `WinSta0\exebox-*` 隔离桌面，规避不可见弹窗挂起并持久保留登录 Cookie |
| **前端界面体系** | 零 CDN 原生 HTML/CSS/JS（OKLCH 3 层表面、View Transitions、`@layer`） | 可离线及 PyInstaller 单目录绿色分发，无构建链路负担 |

```mermaid
erDiagram
    accounts ||--o{ quota_snapshots : "records 5h/weekly"
    accounts ||--o{ notebooks : "owns or edits"
    topics ||--o{ notebooks : "groups"
    topics ||--o{ tasks : "schedules"
    notebooks ||--o{ tasks : "targets"
    tasks ||--o{ artifacts : "produces"
    topics ||--o{ cloud_bridge_jobs : "auto_ingests"
    cloud_bridge_jobs ||--o{ cloud_bridge_items : "tracks files"
```

*(另有独立键值配置表 `app_settings` 与云端迁移台账表 `colab_jobs`，共 10 张核心表。)*

### 2.3 九项关键工程安全与一致性不变量

1. **Zero-Secret Invariant**：`queue/*.json`、`Colab_Cloud_Relay.ipynb` 源码及 `/api/export/json` 严格禁止写入真实 `BDUSS/STOKEN/Secret` 与代理密码（导出自动脱敏为 `<REDACTED>`）。
2. **Localhost-Only 凭据边界**：Cookie 复制等高敏端点强校验 `127.0.0.1 / ::1`，拒斥局域网跨机访问。
3. **原子落盘（`.tmp -> os.replace()`）**：工单与 `worker_heartbeat.json` 一律写隐藏临时文件后同盘原子替换，防止 Google Drive 桌面端读到截断 JSON。
4. **FUSE 刷盘与算力自动回收**：Colab 校验完目标字节数 (`verify_transferred_files`) 后先写定终态 `_compute_final_status`，再执行 `os.sync()` 刷出 Linux FUSE 脏页，最后 `google.colab.runtime.unassign()` 切断释放容器。
5. **700 GB 日写入安全阀**：低于 Google Drive 单账号每日 `750 GB` 硬上限主动暂停并返回 `paused_daily_limit`，配合 `skip_existing` 实现跨天断点续传。
6. **隔离桌面防挂起**：先探测 `is_interactive_desktop()`，非交互桌面下直接下发 CMD 登录脚本或无缝切到网页端文件夹选择器（毫秒级响应，零 120s 死等）。
7. **语种与电影视频护栏**：`normalize_studio_language` 统一将 `zh-Hans` 转为 `zh_Hans`；`cinematic_video` 自动按协议要求切换英文提示策略。
8. **路径穿越与 Windows 超长路径保护**：所有 Google Drive 与工作区操作均走 `resolve_safe_subpath` + `is_relative_to`；传输深层路径 >= 240 字符自动加 `\\?\` 前缀，并清洗 `CON/NUL` 等保留名。
9. **中文输入法与静态 DOM 安全**：搜索/输入框校验 `!e.isComposing && e.keyCode !== 229`，前端修改必过 `node --check` 与 DOM ID 全引用零缺失审计。

---

## 三、核心代码提炼与数据流图（Core Code Distilled into Data-Flow）

### 数据流 01 · CapabilityRouter 与配额调度器（`scheduler.py` + `router.py`）

```mermaid
flowchart LR
    T["待调度 Task (status=pending)"] --> L["按 priority/id 批量拉取并预加载 Topic source_count"]
    L --> S{"select_account_for_task: 检查启用/额度/安全缓冲/忙碌与冷却"}
    S -->|"余量充足"| R{"CapabilityRouter 能力分流"}
    S -->|"配额不足且支持"| D["status = deferred_later (Generate Later 槽位)"]
    S -->|"需等待重置"| W["status = waiting_quota (five_hour_resets_at + 2m)"]
    R -->|"ingest/create & OAuth就绪"| C1["Channel 1a Official REST v1alpha / 1b MCP"]
    R -->|"Studio 算力或 Ch1 降级"| C2["Channel 2 notebooklm-py + 语种归一化"]
    C1 --> P["回写 tasks 终态 + 写 artifacts + 触发 poll_one_account"]
    C2 --> P
    P --> COOL["登记 account 冷却时间 (8-18s 随机防风控间隔)"]
```

**核心提炼代码（12 行掌握核心调度契约）**：

```python
async def dispatch_and_route(task, accounts, settings, busy_ids, topic_max_sources):
    src_cnt = task["nb_source_count"] or topic_max_sources.get(task["topic_id"], 0)
    acct, decision, est_cost, wake_at = select_account_for_task(
        task, accounts, settings, busy_ids, source_count=src_cnt
    )
    if decision not in ("run", "deferred_later"):
        return await mark_waiting_or_pending(task["id"], decision, wake_at, est_cost)
    if task["task_type"] in STUDIO_TASKS:
        lang, _ = resolve_studio_language_for_kind(task["task_type"], task["language"])
        res, ch = await router.generate_and_download(acct, nb_id, task["task_type"], out_dir, language=lang, later=(decision=="deferred_later"))
    else:
        res, ch = await router.ingest_or_chat(acct, nb_id, task)  # 优先 Official v1alpha -> 失败平滑降级 Ch2
    set_cooldown(acct["id"], random.uniform(delay_min, delay_max))
```

---

### 数据流 02 · 本机 SVIP10 跨云流式管道（`baidupan_adapter.py` + `cloud_bridge.py`）

```mermaid
flowchart LR
    P["probe_connectivity: 分别探测控制面 pan 与数据面 d.pcs"] -->|"IP 命中 198.18.0.0/15"| WARN["UI 预警 TUN Fake-IP 并提示 Clash DIRECT / 切 Colab"]
    P -->|"直连放行"| WALK["iter_walk_files: 边遍历目录边入队"]
    WALK -->|"有权限隔离错误记 on_dir_error"| Q["asyncio.Queue(maxsize=64)"]
    Q --> W3["3 个工作协程并发消费"]
    W3 -->|"文件 >= 32MiB"| R4["4 并发 x 8MiB Range 下载写 .bdpart (退避 4 次重试)"]
    W3 -->|"上传 > 32MiB"| U4["precreate 秒传校验 -> 4MiB superfile2 分片 -> create 合片"]
    R4 --> LONG["sanitize_windows_filename + _win_long_path 写入 DriveFS"]
    LONG -->|"若开启 auto_ingest_topic_id"| ENQ["自动向 tasks 入队 ingest_file"]
```

**核心提炼代码（流式生产者-消费者管道）**：

```python
async def stream_baidu_to_gdrive(source_paths, target_dir, auto_ingest_topic_id=None):
    queue: asyncio.Queue[PanFileItem | None] = asyncio.Queue(maxsize=64)
    async def producer():
        async for item in baidu_client.iter_walk_files(source_paths, on_dir_error=record_err):
            await queue.put(item)
        for _ in range(3): await queue.put(None)  # 哨兵通知 3 个消费者退出
    async def consumer():
        while (item := await queue.get()) is not None:
            dest = compute_safe_dest(target_dir, sanitize_windows_filename(item.name))
            await baidu_client.download_file(item.path, _win_long_path(dest), parallel_ranges=4)
            if auto_ingest_topic_id:
                await enqueue_ingest_file(auto_ingest_topic_id, dest)
    await asyncio.gather(producer(), consumer(), consumer(), consumer())
```

---

### 数据流 03 · `Colab-Cloud-Relay` 无服务器 Drive FUSE 原子队列闭环

```mermaid
flowchart LR
    PC["本机 Fleet / MCP / CLI (127.0.0.1)"] -->|"写 .tmp -> atomic replace()"| Q["ColabCloudRelay/queue/job.json (Zero-Secret)"]
    Q -->|"Colab 挂载 /content/drive 领单"| RUN["ColabCloudRelay/running/job.json + 更新 heartbeat"]
    SEC["Colab Secrets 内存读取 BAIDU_COOKIE"] --> COLAB["Colab Ultra 容器 (Google 机房零 VPN)"]
    RUN --> COLAB
    CDN["百度 CDN / 海外 URL"] -->|"dlink 分块写入 .bdpart (限额 700GB/轮)"| COLAB
    COLAB --> VER["verify_transferred_files: 无 .bdpart 且字节相等"]
    VER --> STAT["_compute_final_status(stats) 写回 manifest & done/"]
    STAT --> FLUSH["os.sync() + grace sleep 强制刷出 FUSE 脏页"]
    FLUSH --> UN["更新 heartbeat=disconnected_after_verify + runtime.unassign() 释放容器"]
```

**核心提炼代码（云端守护状态机核心闭环）**：

```python
def run_colab_relay_once(drive_root: Path):
    cookie = userdata.get("BAIDU_COOKIE")  # 仅存容器内存，绝不落盘
    for ticket in atomic_claim_queue(drive_root / "ColabCloudRelay"):
        stats = execute_ticket(ticket, cookie=cookie, daily_limit_gb=700)  # baidu_to_gdrive / gdrive_to_baidu / url_to_gdrive / gdrive_organize
        stats["status"] = _compute_final_status(stats)
        v_ok, errs = verify_transferred_files(stats["expected_files"])
        stats["verification_passed"], stats["verification_errors"] = v_ok, errs
        atomic_write_json(drive_root / f"ColabCloudRelay/{'done' if v_ok else 'failed'}/{ticket['job_id']}.json", stats)
    os.sync(); time.sleep(4)  # 确保 Linux FUSE 缓冲上传至 Google 云端
    atomic_write_heartbeat("disconnected_after_verify", auto_disconnected=True)
    google.colab.runtime.unassign()  # 立即销毁运行时停耗计算单元
```

---

### 数据流 04 · 隔离桌面登录接管与静默自愈轮询（`browser_takeover.py` + `quota_poller.py`）

```mermaid
flowchart LR
    POLL["poll_one_account 巡检账号鉴权"] --> CHK{"nlm_auth_status 是否过期或未登录?"}
    CHK -->|"是且有持久浏览器目录"| HEAD["silent_refresh_cookies_from_profile (--headless=new 静默换票)"]
    HEAD -->|"拿到长效 Cookie (SID/LSID/OSID)"| IMP["import_cookies_into_profile 更新凭据并复测"]
    CHK -->|"无本地配置目录 / 需人工首次登录"| ISO{"is_interactive_desktop()?"}
    ISO -->|"False (隔离桌面 WinSta0\\exebox-*)"| CMD["生成零 BOM UTF-8 .cmd 脚本给用户桌面双击启动独立 Chrome/Edge + CDP"]
    ISO -->|"True (交互桌面)"| LAUNCH["直接拉起带 --user-data-dir 与 --remote-debugging-port 的独立浏览器"]
    CMD --> CAP["用户按任意键通过 127.0.0.1 CDP 自动抓取多域 Cookie 回写"]
```

**核心提炼代码（防误降级 + 静默续期）**：

```python
async def poll_one_account(account_id: int, auto_refresh: bool = True):
    usage = await nlm_py_adapter.poll_account_usage(acct["nlm_profile"])
    if usage.get("auth_status") == "expired" and auto_refresh:
        ref = await browser_takeover.silent_refresh_cookies_from_profile(acct["chrome_profile_dir"])
        if ref.get("refreshed"):
            nlm_py_adapter.import_cookies_into_profile(acct["nlm_profile"], ref["cookies"])
            usage = await nlm_py_adapter.poll_account_usage(acct["nlm_profile"])
    if usage.get("auth_status") == "error" and acct.get("nlm_auth_status") == "ok":
        effective = "ok"  # 保留临时 RPC/503 网络波动期间的已有健康态
    else:
        effective = usage.get("auth_status", "error")
```

---

### 数据流 05 · 隔离桌面防挂起选夹流（`win_runtime.py` + `system.py` + `web/index.html`）

```mermaid
flowchart LR
    BTN["用户点击 选择目标文件夹"] -->|"Colab 目标子目录模式"| WFP["前端直接打开 openWebFolderPickerModal"]
    BTN -->|"设置页 / 云盘根目录模式"| API["POST /api/system/pick-folder"]
    API --> DET{"is_interactive_desktop()?"}
    DET -->|"False (隔离桌面)"| FAST["0.01s 立即返回 fallback_web_picker: true (绝不触发 PowerShell WinForms 120s 卡死)"]
    FAST --> WFP
    DET -->|"True (桌面端运行)"| WIN["powershell.exe -STA FolderBrowserDialog"]
    WFP --> BROWSE["GET /api/bridge/gdrive/browse 逐级浏览 + 盘符快捷切换"]
    WFP --> MKDIR["POST /api/bridge/gdrive/mkdir 安全防越界新建子文件夹并进入"]
```

---

## 四、零基础完整复刻提示词（Replication Prompts）

### 4.1 总提示词 · 全栈一键复刻（Master Full-Stack Replication Prompt）

```text
请帮我从零构建一套生产级个人 AI 资料中枢与跨云传输平台，由「NotebookLM-Fleet（多账号控制中心）」和「Colab-Cloud-Relay（可独立安装挂载的零 VPN 云盘中转节点）」两个解耦仓库协同组成。

【1. 整体架构与数据流】
- NotebookLM-Fleet 后端采用 Python 3.11+、FastAPI、aiosqlite (SQLite WAL)、FastMCP，前端采用零 CDN 的单文件原生现代 Web（@layer、三层 oklch() 主题、View Transitions、Scroll-Driven Animations，禁用纯白 #fff 与纯黑 #000，界面 Chrome 零装饰 Emoji）。
- 维护 10 张 SQLite WAL 表（accounts、quota_snapshots、topics、notebooks、tasks、artifacts、app_settings、cloud_bridge_jobs、cloud_bridge_items、colab_jobs），内置幂等迁移、所需联合索引、每日自动调用 sqlite3.Connection.backup() 到 Google Drive NLM_Hub/00_System/backups（保留 14 份）并裁剪每账号超 200 条的历史快照，防止库文件膨胀。

【2. NotebookLM 双通道智能路由与防风控调度】
- 封装 CapabilityRouter：建本与文档/URL/200MB 二进制来源导入优先走 Official REST v1alpha 与 Remote MCP (Streamable HTTP) 并支持自动降级；Studio 产物（Audio/Video/Cinematic Video/Slides/Infographic/Quiz/Flashcards/Mind Map/Reports）走多账号会话通道，强制语种归一化（zh-Hans -> zh_Hans，cinematic_video 自动处理协议语种）。
- 串行防风控调度器按 5 小时窗与每周剩余额度、safety_buffer_pct、strict_account 与账号冷却期（随机 8-18s）智能选号，配额不足时支持 Generate Later (deferred_later) 槽位与 waiting_quota 自动唤醒；tick 查询通过批量 GROUP BY 避免 N+1 问题，批量建任务使用单事务提交。
- 在 Google 云盘建立五目录规范：00_System/backups、01_Inbox、02_Topics/<主题>/{Sources,Artifacts}、03_Exports、04_Colab_Jobs，所有相对路径操作严格校验 is_relative_to 防穿越。

【3. 跨云三引擎网盘互通（百度网盘 <-> Google Drive）】
- 引擎 1（本机 SVIP10 流式引擎）：实现 control/data 双探针检测 TUN Fake-IP (198.18.0.0/15) 引起的 d.pcs.baidu.com SSLEOFError；使用 asyncio.Queue(maxsize=64) 边扫边下生产者-消费者管道、4 并发 8MiB Range (.bdpart 临时后缀)、>32MiB superfile2 4MiB 分片上传、Windows \\?\ 长路径 (>=240 字符) 与保留文件名清洗。
- 引擎 2（Colab-Cloud-Relay 独立开源插件包）：以 Google Drive 挂载目录 ColabCloudRelay/{queue,running,done,failed} 和 worker_heartbeat.json 作为无公网 IP 原子消息总线（统一 .tmp -> os.replace()）。支持 baidu_to_gdrive、gdrive_to_baidu、url_to_gdrive、gdrive_organize 四种工单；内置 700GB/天安全阀（避开 750GB 硬封禁）与 skip_existing 断点续传；严格贯彻 Zero-Secret（队列与脚本零真实凭证，仅容器内存读 userdata）、127.0.0.1 本机复制边界、verify_transferred_files 字节级核验、_compute_final_status 终态统一赋值、os.sync() FUSE 刷盘后调用 runtime.unassign() 释放算力；打包为 FastAPI 路由工厂 create_colab_relay_router(prefix="/api/colab-relay")、7 工具 FastMCP 与 CLI。
- 引擎 3（OpenList + Rclone 助手）：对接 OpenList /api/fs/copy 服务端对拷并生成 Rclone WebDAV 校验命令。

【4. Windows 桌面隔离与安全验收要求】
- 实现 GetUserObjectInformationW 桌面探测（is_interactive_desktop），非交互隔离桌面时登录生成无 BOM UTF-8 .cmd+CDP 脚本，文件夹选择接口 0.01s 返回 fallback_web_picker 引导前端弹窗浏览与安全新建目录（彻底避免 WinForms 对话框阻塞超时 120s）。
- /api/settings 对语种与数值范围严格校验限幅；/api/export/json 对 token/secret/cookie/proxy 密码自动脱敏；提供 /api/system/diagnostics 只读健康探针、18 工具 Fleet MCP Server，以及完整的 pytest 单元测试与前端 DOM/JS 语法自动化校验。
```

### 4.2 模块化分步复刻子提示词

1. **子提示词 ① · 多账号调度与双通道路由模块**
   ```text
   请用 Python FastAPI + aiosqlite 实现一个 NotebookLM 多账号控制与调度核心：包含 schema.sql（accounts/quota_snapshots/topics/notebooks/tasks/artifacts/app_settings）、CapabilityRouter（Official v1alpha REST & MCP 优先 + notebooklm-py 降级）、语种归一化与 cinematic_video 护栏、以及基于 5h/周余量、safety_buffer_pct、Generate Later 与 8-18s 冷却器的防风控调度器，确保批量建任务单事务提交且无 N+1 查询，附完整 pytest 用例。
   ```
2. **子提示词 ② · 跨云三引擎高速桥接模块**
   ```text
   请实现一个百度网盘 <-> Google Drive 双向传输引擎：集成 Fake-IP (198.18.0.0/15) 与 d.pcs.baidu.com TLS 双探针、asyncio.Queue(64) 流式遍历消费管线、4 并发 8MiB Range (.bdpart) 下载与 superfile2 分片秒传、Windows \\?\ 长路径和保留文件名清洗，并支持 OpenList 服务端 /api/fs/copy 联动与完成后自动触发入库队列。
   ```
3. **子提示词 ③ · 独立可插拔 `Colab-Cloud-Relay` 仓库**
   ```text
   请独立构建一个可直接 pip install 并以一行 app.include_router(create_colab_relay_router()) 嵌入任意 FastAPI 项目的开源包 Colab-Cloud-Relay：包含基于 Google Drive FUSE 的 .tmp->replace() 原子工单队列、零明文 Cookie 隔离的 Colab_Cloud_Relay.ipynb 生成器（支持 baidu_to_gdrive/gdrive_to_baidu/url_to_gdrive/gdrive_organize，含 700GB 日限额保护、verify_transferred_files 校验、_compute_final_status、os.sync() FUSE 刷盘与 runtime.unassign() 释放容器）、127.0.0.1 白名单边界及 7 工具 FastMCP Server 与 CLI。
   ```

---

## 五、本次工程优化与实测验证摘要

| 优化项 | 改动文件 | 收益 |
| :--- | :--- | :--- |
| **1. SQLite WAL 性能调优与索引补齐** | [schema.sql](../app/schema.sql)、[db.py](../app/db.py)、[quota_poller.py](../app/core/quota_poller.py) | 补齐 5 个核心外键/查询索引；开启 `synchronous = NORMAL` 与 `temp_store = MEMORY`；新增每账号保留最新 200 条的 `prune_old_quota_snapshots()` 防止历史快照无限膨胀 |
| **2. 消除调度器 N+1 查询 & 批量任务单事务化** | [scheduler.py](../app/core/scheduler.py)、[tasks.py](../app/api/tasks.py) | Tick 中将逐条查 `MAX(source_count)` 合并为单次 `GROUP BY`；`POST /api/tasks` 强校验合法 `task_type` 与语种，`POST /api/tasks/batch` 合并为单连接单事务提交 |
| **3. 备份导出脱敏与配置输入边界护栏** | [main.py](../app/main.py) | `GET /api/export/json` 自动脱敏所有 `token/secret/cookie/password` 并剥离代理 URL 账密；`PUT /api/settings` 对语种、日限额 (`50..740`)、轮询间隔、并发与延时自动归一化限幅 |
| **4. 系统运行库只读诊断端点** | [system.py](../app/api/system.py) | 新增 `GET /api/system/diagnostics` 实时汇报 DB/WAL 体积、10 表行数、最新云盘备份与插件挂载状态 |
| **5. 自动化测试加固** | [test_windows_and_bridge.py](../tests/test_windows_and_bridge.py) | 新增 `test_security_export_settings_validation_pruning_and_diagnostics`，完整覆盖全部 5 项新保障机制 |
