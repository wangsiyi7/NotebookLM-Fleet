# NotebookLM-Fleet 工程优化时间戳日志（OPTIMIZATION_LOG）

> **维护规则**：每次代码重构、Bug 修复或架构瘦身，均按北京时间（`+08:00`）倒序追加精确时间戳条目，记录**目标 → 改动文件 → 核心实现 → 实测验证结果**，并同步镜像至 Google 云盘 `A 项目日志库 / NotebookLM-Fleet_生态开发项目日志`。

---

## [2026-12-01 22:35:00 +08:00] 批次 06 · Phase IV 闭环（MV3 扩展装完自动配对与轮换即时直推 + Google Drive REST v3 远端后端 + PyInstaller 生态包补齐 + v0.5.2 发版）

### 精确改动台账

| 时间戳 (+08:00) | 阶段 / 仓库 | 改动文件 | 核心优化内容 |
| :--- | :--- | :--- | :--- |
| `2026-12-01 22:31:01` | **Stage 10.1 · 扩展零点击配对** | `browser_extension/{manifest.json, background.js}` | 扩展升 `v1.1.0`；`onInstalled`/`onStartup` 新增 `autoPairIfNeeded()` 自动对接 `127.0.0.1:8765/api/accounts/heartbeat-config` 并立即首次同步；新增 `chrome.cookies.onChanged`（Google `SID`/`OSID` 变更 60s Alarm 防抖直推） |
| `2026-12-01 22:31:39` | **Stage 10.2 · 弹窗账号下拉** | `browser_extension/{popup.html, popup.js}` | 新增 `#accountPicker` 下拉列表并在打开弹窗时静默拉取登记账号，副号 Profile 切换零手敲邮箱 |
| `2026-12-01 22:32:32` | **Stage 10.3 · 一键开扩展目录** | `app/api/accounts.py`、`app/api/system.py`、`web/static/js/10-dashboard-lab.js` | `/api/accounts/heartbeat-config` 返回 `extension_dir`；`/api/system/reveal-path` 白名单安全放行 `browser_extension`；前端保活弹窗提供一键「打开扩展目录 / 复制路径」 |
| `2026-12-01 22:32:38` | **Stage 11 · Drive REST v3 后端** | `app/core/storage_backend.py`、`app/api/system.py` | 新增 `GDriveRestBackend`（`httpx` Drive API v3 CRUD/multipart 新建/PATCH 覆盖/下载 + 路径穿越拦截）与 `create_storage_backend()` 双模式工厂；诊断探针输出 `mode` 与 `supported_backends` |
| `2026-12-01 22:33:14` | **Stage 12 · 打包清单 & 单测** | `build/notebooklm_fleet.spec`、`tests/test_windows_and_bridge.py`、`pyproject.toml`、`app/main.py` | 补齐 `notebooklm_unified_api`、`colab_cloud_relay`、`browser_extension` 进 PyInstaller spec；新增 Phase IV 端到端单测，版本升至 `0.5.2` |

### 实测验证
- **全量 JS 语法检查**：`node --check` **8 / 8 PASSED**（6 Web 域 JS + 2 MV3 扩展 JS），`manifest.json` 校验通过，PII 零泄露
- **`NotebookLM-Fleet`**：`pytest` **34 / 34 PASSED**
- **三仓累计全量测试**：`NotebookLM-Unified-API (6/6)` + `Colab-Cloud-Relay (3/3)` + `NotebookLM-Fleet (34/34)` = **43 / 43 ALL GREEN**

---

## [2026-12-01 22:21:10 +08:00] 批次 05 · Phase III 闭环（4,939 行前端巨石模块化拆解 + StorageBackend 抽象底座 + v0.5.1 发版）

### 精确改动台账

| 时间戳 (+08:00) | 阶段 / 仓库 | 改动文件 | 核心优化内容 |
| :--- | :--- | :--- | :--- |
| `2026-12-01 22:14:30` | **Stage 7 · 静态挂载** | `app/main.py`、`build/notebooklm_fleet.spec` | 挂载 `/static` (`web/static`) 并增加 `_no_cache_static_middleware` 强制 `Cache-Control: no-store`；更新 PyInstaller spec 纳入 `docs/learn` 与 `web/static` |
| `2026-12-01 22:15:10` | **Stage 7 · 样式抽离** | `web/static/styles.css`、`web/index.html` | 抽离 332 行内联 CSS 至独立样式表，保持零 CDN、零前端构建工具链 |
| `2026-12-01 22:16:00` | **Stage 7 · JS 域拆分** | `web/static/js/{00-core-workspace,10-dashboard-lab,20-tabs-ledger,30-notebooks-studio,40-bridge-desktop,50-colab-relay}.js`、`web/index.html` | `web/index.html` 从 **4,939 行瘦身至 941 行**纯语义结构；6 个业务域 JS 全部通过 `node --check` 与 `188` ID / `210` `$('#id')` / `103` 内联处理器零缺失静态审计 |
| `2026-12-01 22:18:34` | **Stage 8 · 存储抽象 & UI 收口** | `app/core/storage_backend.py`、`app/core/drive_hub.py`、`app/api/system.py`、`web/index.html` | 新增 `StorageBackend` Protocol + `LocalDriveFSBackend`（越界防护 + 原子写）并接入 `drive_hub.py` 与 `/api/system/diagnostics`；同步将 `/api/system/info` 版本号统一至 `request.app.version`；旧版单次 Colab 台账折叠为 `<details>` |
| `2026-12-01 22:21:10` | **Stage 9 · 验收与发版** | `tests/test_windows_and_bridge.py`、`pyproject.toml`、`app/main.py`、`docs/EXECUTION_ROADMAP.md` | 新增 `test_modular_static_assets_and_storage_backend`，版本升至 `0.5.1`，Fleet 全量 `33/33 PASSED`（三仓 **42/42 ALL GREEN**） |

### 实测验证
- **前端模块化静态审计**：`node --check` **6 / 6 PASSED**；`HTML IDs: 188`，`JS $('#id') refs: 210`，`HTML inline handlers: 103`，缺失项 **0**
- **`NotebookLM-Fleet`**：`pytest` **33 / 33 PASSED** (`17.02s`)
- **三仓累计全量测试**：`NotebookLM-Unified-API (6/6)` + `Colab-Cloud-Relay (3/3)` + `NotebookLM-Fleet (33/33)` = **42 / 42 ALL GREEN**

---

## [2026-12-01 22:10:10 +08:00] 批次 04 · Phase II 闭环（上游补丁单测 + Studio 断点续轮询防双倍耗额 + 三仓语义化发版打 Tag）

### 精确改动台账

| 时间戳 (+08:00) | 阶段 / 仓库 | 改动文件 | 核心优化内容 |
| :--- | :--- | :--- | :--- |
| `2026-12-01 22:07:33` | **常驻稳定性复测** | `http://127.0.0.1:8765` | 2 小时后无人工干预实测：`interactive=True`、`desktop=Default`、`hb_token=True` 持续稳定在线 |
| `2026-12-01 22:08:17` | **Stage 4 · Unified-API** | `NotebookLM-Unified-API/tests/test_unified_api.py` | 新增 `test_upstream_rest_and_mcp_patched_methods` 覆盖全部 8 项上游补丁方法（`6/6 PASSED`） |
| `2026-12-01 22:08:18` | **Stage 4 · Colab-Relay** | `Colab-Cloud-Relay/tests/test_colab_cloud_relay.py` | 新增 `get_baidu_engine_core_source()` AST 与核心符号导出断言（`3/3 PASSED`） |
| `2026-12-01 22:08:22` | **Stage 4 · 生态规范** | `pyproject.toml`、`scripts/sync_ecosystem_deps.ps1` | 版本号对齐至 `0.5.0`，新增 `[project.optional-dependencies].ecosystem` 依赖组与一键联调绑定脚本 |
| `2026-12-01 22:09:24` | **Stage 5 · 断点续轮询** | `app/adapters/nlm_py_adapter.py`、`router.py`、`scheduler.py`、`tests/test_windows_and_bridge.py` | 实现 Studio 两阶段断点续接（`resume_task_id`）：重启恢复已提交 `remote_task_id` 的任务跳过 Phase 1 零重复耗额，直达 Phase 2 轮询与 Phase 3 403 续期重试下载，并新增端到端单测（`32/32 PASSED`） |
| `2026-12-01 22:11:00` | **Stage 6 · 三仓打 Tag** | 三仓 `main` + Tags | 推送语义化发版 Tag：`NotebookLM-Fleet@v0.5.0`、`Colab-Cloud-Relay@v0.1.0`、`NotebookLM-Unified-API@v0.1.1` |

### 三仓全量实测验证
- **`NotebookLM-Unified-API`**：**6 / 6 PASSED** (`2.90s`)
- **`Colab-Cloud-Relay`**：**3 / 3 PASSED** (`2.85s`)
- **`NotebookLM-Fleet`**：**32 / 32 PASSED** (`17.89s`)
- **总计**：**41 / 41 ALL GREEN**

---

## [2026-12-01 19:44:26 +08:00] 批次 03 · 三阶段路线图闭环（免手动双守护 + 架构减法 -3,069 行 + 协议层收敛与上游补丁）

### 精确改动台账

| 时间戳 (+08:00) | 阶段 / 仓库 | 改动文件 | 核心优化与净减量 |
| :--- | :--- | :--- | :--- |
| `2026-12-01 19:32:15` | **路线图建档** | `docs/EXECUTION_ROADMAP.md`（镜像至云盘 `07_推进路线与执行清单.md`） | 建立三阶段推进总控清单与量化验收看板 |
| `2026-12-01 19:33:25` | **Stage 1 · Fleet** | `app/main.py`、`app/api/accounts.py`、`app/api/system.py` | 新增严格正则 `CORSMiddleware` 放行 `chrome-extension://*` 与本机回环；`lifespan()` 启动自动预置 `cookie_heartbeat_token`；心跳接口持久化 `last_cookie_heartbeat_at/alias` 至诊断探针；同时恢复 `app/api/accounts.py` 完整 621 行基底 |
| `2026-12-01 19:34:32` | **Stage 1 · 常驻守护** | `scripts/ensure_fleet_daemon.ps1`、`scripts/install_autostart_task.ps1` | 实机注册并激活 `NotebookLM-Fleet-Daemon`（登录自启）+ `NotebookLM-Fleet-Watchdog`（每 15 分钟健康巡检自愈），双任务均运行于 `WinSta0\Default` |
| `2026-12-01 19:36:24` | **Stage 2 · 架构减法** | `web/learn.html` → `docs/learn/index.html`、`app/main.py` | 将 2,335 行静态教学页移出运行时 `web/` 目录至 `docs/learn/index.html`，`GET /learn` 保持向后兼容 |
| `2026-12-01 19:38:27` | **Stage 2 · Colab 去重** | `Colab-Cloud-Relay/notebook_builder.py`、`Fleet/app/core/colab_bridge.py` | 上游导出 `get_baidu_engine_core_source()`；`colab_bridge.py` 删除 **313 行**重复百度客户端代码（`1,138 → 825` 行） |
| `2026-12-01 19:43:10` | **Stage 3 · 上游补丁** | `NotebookLM-Unified-API/channels/{official_rest.py, official_mcp.py}` | 回补 `page_token`、`get_notebook`、`update_notebook`、`get_source`、`wait_source_active`、`create_source_url/text`、`list_sources`、`get_source` 及 `tools/call` 传输异常捕获补丁 |
| `2026-12-01 19:43:32` | **Stage 3 · 协议收敛** | `Fleet/app/adapters/{official_mcp_client.py, official_api.py}` | 正式安装并委托 `notebooklm-unified-api`：`official_mcp_client.py` `506 → 215` 行（**-291**），`official_api.py` `709 → 579` 行（**-130**），共消除 **421 行**重复官方协议代码 |

### 三仓跨库全量实测验证
- **`NotebookLM-Unified-API`**：`pytest` **5 / 5 PASSED** (`3.57s`)
- **`Colab-Cloud-Relay`**：`pytest` **3 / 3 PASSED** (`5.61s`)
- **`NotebookLM-Fleet`**：`pytest` **31 / 31 PASSED** (`33.26s`)
- **累计运行时减法净收益**：剥离 + 消除重复代码共 **`3,069` 行**，零接口破坏、零测试回归

---

## [2026-12-01 19:03:35 +08:00] 批次 02 · 原生常驻服务上线、主控台保活/到期预警雷达与 MV3 一键配对弹窗

### 精确改动台账

| 时间戳 (+08:00) | 模块 / 阶段 | 改动文件 / 系统状态 | 核心优化内容 |
| :--- | :--- | :--- | :--- |
| `2026-12-01 16:49:18` | **批次 01 发版入库** | Git `main @ e357059` | 完成零隐私扫描（0 hits），提交并推送 17 个文件至 `origin/main` 并 `git pull --ff-only` 同步确认 |
| `2026-12-01 16:49:55` | **原生自启服务上线** | Windows 计划任务 `NotebookLM-Fleet-Daemon` | 实机运行 `scripts/install_autostart_task.ps1 -StartNow`，服务稳定运行于 `http://127.0.0.1:8765`；实测 `/api/system/diagnostics` 确认 `interactive_desktop: true`、`desktop_name: "Default"`（彻底脱离 `exebox` 隔离桌面），到期雷达即时检出 2 个将于 20 天后到期账号 |
| `2026-12-01 16:50:50` | **前端文件保护恢复** | `web/index.html` | 检出工作区 `web/index.html` 曾被意外覆盖为旧版 `v0.1.0` 缓存，备份后安全从 `HEAD` 恢复完整 4,855 行 `v0.4.x` 版本 |
| `2026-12-01 19:02:52` | **M5 · 控制台雷达与 MV3 配对** | `web/index.html` | 新增首页实时状态条 `#dashKeepaliveBanner`（展示原生桌面状态、Ch1/Ch2 健康计数、主动续期间隔、MV3 配对状态与 30 天到期预警胶囊）；新增 `openKeepaliveGuideModal()` 一键读取并复制本机配对 Token；在「台账策略」表单补齐 `主动温态续期间隔 (小时)` (`#stProactiveRefreshH`) 读写联动 |

### 实测验证结果
- **前端语法与 DOM 校验**：`node --check` 校验合并脚本 `OK`；新增 DOM ID（`dashKeepaliveBanner` / `stProactiveRefreshH` / `mv3TokenField`）全量存在
- **实盘服务验证**：`GET http://127.0.0.1:8765/` 返回 `HTTP 200`（`254,767` 字符），四项新 UI 锚点全部生效

---

## [2026-12-01 16:39:13 +08:00] 批次 01 · 会话长效保活架构升级、MV3 伴生扩展、原生自启与诊断雷达

### 目标清单（对齐双对话镜像审计 P0/P1 结论）
1. **根治 3 账号 Ch2 集体过期背后的 4 个实锤 Bug**（空 Chrome 库遮蔽真 Edge 库、无头刷新未校验 `OSID` 覆盖有效会话、硬编码 `authuser=0` + 仅被动过期后抢救、30+ 分钟长任务下载阶段 403）。
2. **落地零手动长效保活底座**：提供本机 MV3 Chrome/Edge 伴生扩展与 `127.0.0.1` Token 鉴权心跳接口，以及脱离 IDE 隔离桌面的 Windows 原生开机自启脚本。
3. **架构卫生与安全加固**：标记旧版 `/api/colab` 路由为 `deprecated`（引导统一至 `/api/colab-relay` 插件），收紧心跳 Token 脱敏边界，并在 `/api/system/diagnostics` 新增 30 天账号到期雷达。

### 精确改动台账

| 时间戳 (+08:00) | 模块 / 阶段 | 改动文件 | 核心优化内容 |
| :--- | :--- | :--- | :--- |
| `2026-12-01 16:29:57` | **M1 · 会话保活核心** | `app/adapters/browser_takeover.py` | 新增 `_cookie_db_size()` 与 `_cookies_have_valid_session()`；`silent_refresh_cookies_from_profile()` 按 Cookie DB 真实体积降序尝试 Chrome/Edge 目录（避免 20KB 空库遮蔽 40KB 真登录库），校验 `final_url` 未跳回 `accounts.google.com` 且具备 `SID` + `OSID` 才放行回写，失败自动顺延试下一浏览器目录 |
| `2026-12-01 16:30:00` | **M1 · 长任务 403 重试** | `app/adapters/nlm_py_adapter.py`、`app/adapters/router.py` | 新增 `get_storage_age_hours()` 与 `get_saved_authuser()`；`generate_and_download()` Phase 3 新增 `on_download_auth_error` 回调，在长耗时视频/音频下载遇 `401/403` 时静默刷新会话并自动重试一次 |
| `2026-12-01 16:31:02` | **M1 · 主动保活与退避** | `app/core/quota_poller.py` | 保留原 `authuser` 槽位；新增每 `proactive_refresh_hours`（默认 `4h`）**主动温态续期**（在 `__Secure-1PSIDTS` 失效前提前刷新）；新增 60 分钟失败退避冷却（`_REFRESH_FAILURE_COOLDOWN_SEC`），杜绝无有效配置目录的账号每 12 分钟狂拉无头浏览器刷错误快照 |
| `2026-12-01 16:31:40` | **M1 · 本机心跳接口** | `app/api/accounts.py`、`app/db.py` | 新增 `GET /api/accounts/heartbeat-config` 与 `POST /api/accounts/cookie-heartbeat`（严格 `127.0.0.1/::1` 白名单 + `X-Fleet-Heartbeat-Token` 常量时间校验 + `SID/OSID` 合法性校验 + 清除失败冷却）；新增 `proactive_refresh_hours`、`cookie_heartbeat_token` 配置键 |
| `2026-12-01 16:33:29` | **M2 · MV3 扩展 & 原生自启** | `browser_extension/{manifest.json,background.js,popup.html,popup.js,README.md}`、`scripts/install_autostart_task.ps1` | 构建零构建即装即用的 Chrome/Edge MV3 伴生扩展（每 20 分钟通过 `chrome.alarms` 静默同步真实浏览器 Cookie 至本机）；新增 Windows 原生任务计划登录自启脚本（运行于交互式 `WinSta0\Default`，彻底摆脱 IDE 重启断服与隔离桌面弹窗不可见） |
| `2026-12-01 16:34:44` | **M3 · 安全脱敏与限幅** | `app/main.py` | `GET /api/dashboard` 与 `GET /api/settings` 强制脱敏 `cookie_heartbeat_token`；`PUT /api/settings` 禁止篡改心跳 Token 并将 `proactive_refresh_hours` 限幅在 `1..24` |
| `2026-12-01 16:36:38` | **M3 · 架构标注与到期雷达** | `app/api/colab.py`、`app/api/system.py` | 将旧版 `/api/colab` 路由标为 `deprecated=True`（保持 100% 向后兼容）；`/api/system/diagnostics` 新增 `expiring_soon_accounts`（30 天内到期预警）、`session_keepalive` 指标及 `legacy_colab_routes_deprecated` 字段 |
| `2026-12-01 16:38:22` | **M4 · 自动化测试加固** | `tests/test_windows_and_bridge.py` | 新增 `test_session_keepalive_cookie_ranking_heartbeat_and_403_retry`，端到端覆盖空库优先级、匿名 Cookie 拦截、主动续期与 `authuser` 保留、Token 鉴权/脱敏及到期预警 |

### 实测验证结果
- **后端全量单测**：`pytest` **31 / 31 PASSED**（原 30 项零回归 + 新增综合用例通过）
- **扩展脚本语法**：`node --check browser_extension/background.js` & `popup.js` **全部通过**
- **安全基线**：`cookie_heartbeat_token` 在 `/api/dashboard`、`/api/settings`、`/api/export/json` 全部脱敏为 `<REDACTED>`，仅本机回环 `/api/accounts/heartbeat-config` 可读取配对
