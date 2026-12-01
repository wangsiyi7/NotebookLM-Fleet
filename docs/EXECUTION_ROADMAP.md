# NotebookLM-Fleet 架构演进与工程推进总路线图（EXECUTION_ROADMAP）

> **文档角色**：本项目持续推进的唯一总控制清单（同步镜像至 Google 云盘 `A 项目日志库 / NotebookLM-Fleet_生态开发项目日志 / 07_推进路线与执行清单.md`）。  
> **创建时间戳**：`2026-12-01 19:32:00 (+08:00)`  
> **最后更新时间**：`2026-12-01 22:35:00 (+08:00)`  
> **执行原则**：按阶段严格顺序闭环推进；每完成一个阶段，立即更新本表勾选状态 + 实测指标 + 精确时间戳日志。

---

## 总进度看板

| 阶段 | 核心目标 | 当前状态 | 验收硬指标 | 完成时间戳 |
| :--- | :--- | :---: | :--- | :--- |
| **Stage 0** | 会话保活 4 大 Bug 修复 + MV3 扩展 + 原生自启 + 前端雷达 | `[x]` 已完成 | `pytest 31/31` · `WinSta0\Default` 在线 | `2026-12-01 19:05` |
| **Stage 1** | **免手动常驻激活与零人工连接** | `[x]` 已完成 | 双任务守护（`Daemon`+15m `Watchdog`）、MV3 CORS 放行、启动预置 Token、心跳时间观测 | `2026-12-01 19:50` |
| **Stage 2** | **架构减法：真实删减与合并** | `[x]` 已完成 | 剥离 2,335 行 `web/learn.html` → `docs/learn/`；`colab_bridge.py` 委托 `colab_cloud_relay` 净删 **313 行**重复引擎 | `2026-12-01 19:38` |
| **Stage 3** | **协议层收敛：消除双仓重复官方 API 代码并打补丁** | `[x]` 已完成 | `NotebookLM-Unified-API` 补齐 8 个上游方法与补丁；`Fleet` 双官方适配器净删 **421 行**委托上游；**三仓 39/39 `pytest` 全绿** | `2026-12-01 19:44` |
| **Stage 4** | **Phase II · 上游测试加固、生态依赖规范与发版准备** | `[x]` 已完成 | `Unified-API` (`6/6`) / `Colab-Cloud-Relay` (`3/3`) 补齐单测；`pyproject.toml` 升 `0.5.0` + `sync_ecosystem_deps.ps1` | `2026-12-01 22:08` |
| **Stage 5** | **Phase II · 长耗时 Studio 任务断点续轮询状态机（防重启烧双倍额度）** | `[x]` 已完成 | 已提交 `remote_task_id` 恢复时跳过 Phase 1 零重复耗额，直达 Phase 2 轮询与 Phase 3 403 续期重试（`pytest 32/32`） | `2026-12-01 22:10` |
| **Stage 6** | **Phase II · 三仓语义化发版打 Tag（`v0.5.0`/`v0.1.0`/`v0.1.1`）与全盘归档** | `[x]` 已完成 | **三仓 41/41 全绿** + 三仓 Tag 推送同步 + 原生 `WinSta0\Default` 热更新 + 云盘游标刷新 | `2026-12-01 22:11` |
| **Stage 7** | **Phase III · 4,939 行前端巨石 `web/index.html` 零构建模块化拆解** | `[x]` 已完成 | `web/index.html` 瘦身 `4,939 → 941` 行纯结构；拆出 `web/static/styles.css` (332 行) + 6 个业务域 JS（`node --check` 6/6 + `188` DOM ID / `210` `$('#id')` / `103` 内联处理器零缺失）；FastAPI `/static` 挂载 + `no-store` | `2026-12-01 22:16` |
| **Stage 8** | **Phase III · `StorageBackend` 抽象底座 + Colab 面板旧版折叠收口** | `[x]` 已完成 | 新增 `app/core/storage_backend.py`（`StorageBackend` Protocol + `LocalDriveFSBackend`），接入 `drive_hub.py` 与 `/api/system/diagnostics`；旧版单次 Colab 台账折叠为 `<details>` | `2026-12-01 22:18` |
| **Stage 9** | **Phase III · 全量测试 + `v0.5.1` 推送打标 + 原生热重启与全盘归档** | `[x]` 已完成 | 新增静态资产 & `StorageBackend` 端到端单测（Fleet `33/33`、三仓 `42/42` 全绿）；版本对齐 `0.5.1` 推送打标；原生 `WinSta0\Default` 热重启实测 + 双端日志闭环 | `2026-12-01 22:22` |
| **Stage 10** | **Phase IV · MV3 扩展装完零点击自动配对 + Cookie 轮换即时同步 + 一键开目录** | `[x]` 已完成 | 扩展 `v1.1.0` `onInstalled/onStartup` 自动调 `/heartbeat-config` 零粘贴配对 + `cookies.onChanged` 60s 防抖直推 + 弹窗账号下拉选择 + 控制台一键打开扩展目录 | `2026-12-01 22:31` |
| **Stage 11** | **Phase IV · `StorageBackend` 跨平台工厂与 Google Drive REST v3 远端后端** | `[x]` 已完成 | 新增 `GDriveRestBackend`（`httpx` Drive API v3 CRUD/multipart 上传/PATCH 原子覆盖/下载）+ `create_storage_backend()` 工厂，诊断探针透出 `supported_backends` | `2026-12-01 22:32` |
| **Stage 12** | **Phase IV · Win64 PyInstaller 生态包补齐 + 全测验收 + `v0.5.2` 发版与归档** | `[x]` 已完成 | `notebooklm_fleet.spec` 补齐 `notebooklm_unified_api`/`colab_cloud_relay`/`browser_extension`；三仓 `43/43` 全绿 + 推送 `v0.5.2` + 热重启实测 + 云盘归档 | `2026-12-01 22:35` |

---

## Stage 1 · 免手动常驻激活与零人工连接

- [x] **1.1 扩展跨域与本机安全放行**（`19:33:25`）：在 `app/main.py` 配置 `CORSMiddleware` 严格正则放行 `chrome-extension://*`、`moz-extension://*` 与 `127.0.0.1/localhost` 及 `X-Fleet-Heartbeat-Token` 请求头。
- [x] **1.2 服务守护自愈脚本与双触发计划任务**（`19:34:32`）：新增 `scripts/ensure_fleet_daemon.ps1` 并升级 `scripts/install_autostart_task.ps1`，实机注册 `NotebookLM-Fleet-Daemon`（登录自启）+ `NotebookLM-Fleet-Watchdog`（每 15 分钟巡检自愈），均运行于原生交互桌面 `WinSta0\Default`。
- [x] **1.3 启动预置 Token 与心跳观测增强**（`19:36:02`）：`lifespan()` 启动时自动预生成本机 `cookie_heartbeat_token`；`/api/accounts/cookie-heartbeat` 记录 `last_cookie_heartbeat_at/alias` 并透出至 `/api/system/diagnostics`；同步恢复此前被编辑器旧缓存覆写的 `app/api/accounts.py` 完整 621 行基底。
- [x] **1.4 实机验证与时间戳归档**（`19:45`）：双任务已激活，重启常驻服务核验 `interactive_desktop: true` 与 `heartbeat_token_configured: true`。

---

## Stage 2 · 架构减法：真实删减与合并

- [x] **2.1 剥离教学站点 `web/learn.html` 出运行时目录**（`19:36:24`）：`git mv web/learn.html docs/learn/index.html`（`web/` 净减 **2,335 行**），`app/main.py` 兼容回退加载 `docs/learn/index.html`，`GET /learn` 零回归。
- [x] **2.2 合并精简重复 Colab 引擎**（`19:38:27`）：在 `Colab-Cloud-Relay/colab_cloud_relay/notebook_builder.py` 导出 `get_baidu_engine_core_source()`；`NotebookLM-Fleet/app/core/colab_bridge.py` 删除 313 行重复 `ColabBaiduClient` / `baidu_sign2` 实现改为单一来源调用（`1,138 → 825` 行）。
- [x] **2.3 回归测试核算**（`19:44:26`）：`Colab-Cloud-Relay` `3/3` + `NotebookLM-Fleet` `31/31` 全绿。

---

## Stage 3 · 协议层收敛：消除双仓重复官方 API 代码并打补丁

- [x] **3.1 上游补丁注入（`NotebookLM-Unified-API`）**（`19:43:10`）：
  - `official_rest.py` 补齐 `page_token` 游标分页、`get_notebook`、`update_notebook`（含 `name` 字段）、`get_source`、`wait_source_active`；
  - `official_mcp.py` 补齐 `_normalize_notebook_name`、`filter_expr`、`create_source_url`、`create_source_text`、`list_sources`、`get_source` 以及 `tools/call` 传输异常捕获补丁。
- [x] **3.2 建立正式依赖与委托瘦身（`NotebookLM-Fleet`）**（`19:43:32`）：
  - 将 `notebooklm-unified-api` 正式安装至 `NotebookLM-Fleet/.venv`；
  - `app/adapters/official_mcp_client.py` 委托上游（`506 → 215` 行，净删 **291 行**）；
  - `app/adapters/official_api.py` 委托上游 REST 传输/重试/上传/CRUD（`709 → 579` 行，净删 **130 行**）。
- [x] **3.3 三仓联调验证、Git 三仓推送与双端时间戳日志闭环**（`19:44:26`）：`NotebookLM-Unified-API (5/5)` + `Colab-Cloud-Relay (3/3)` + `NotebookLM-Fleet (31/31)` = **39 / 39 全部通过**。

---

## Stage 4 · Phase II：上游测试加固、生态依赖规范与发版准备

- [x] **4.1 上游 `NotebookLM-Unified-API` 补齐补丁单测**（`22:08:17`）：新增 `test_upstream_rest_and_mcp_patched_methods` 覆盖 `page_token`、`get_notebook`、`update_notebook`、`wait_source_active` 及 `official_mcp` 全套来源工具（`6/6 PASSED`）。
- [x] **4.2 上游 `Colab-Cloud-Relay` 补齐共享引擎核心单测**（`22:08:18`）：校验 `get_baidu_engine_core_source()` AST 编译通过与核心符号导出（`3/3 PASSED`）。
- [x] **4.3 规范 `NotebookLM-Fleet/pyproject.toml`**（`22:08:22`）：版本号升至 `0.5.0`，显式声明 `ecosystem` 依赖组并新增 `scripts/sync_ecosystem_deps.ps1` 一键联调安装脚本。

---

## Stage 5 · Phase II：长耗时 Studio 任务断点续轮询状态机

- [x] **5.1 断点续轮询协议支持（`nlm_py_adapter.py` + `router.py`）**（`22:09:21`）：`generate_and_download()` 新增 `resume_task_id`；已有有效 `remote_task_id` 时跳过 Phase 1 重新提交（零重复消耗 Ultra 额度），直达 Phase 2 轮询与 Phase 3 403 续期重试下载。
- [x] **5.2 调度器无损恢复衔接（`scheduler.py`）**（`22:09:23`）：恢复执行 Studio 任务时自动传入既有 `remote_task_id` 作为 `resume_task_id`。
- [x] **5.3 回归测试覆盖**（`22:10:10`）：新增 `test_studio_resumable_task_skips_regeneration_and_retries_403_download`，验证 `generate_cinematic_video` 调用 `0` 次、直接续轮询并完成 403 续期下载（`32/32 PASSED`）。

---

## Stage 6 · Phase II：三仓语义化发版打 Tag 与全盘时间戳归档

- [x] **6.1 三仓跨库全量回归**（`22:10:10`）：`NotebookLM-Unified-API (6/6)` + `Colab-Cloud-Relay (3/3)` + `NotebookLM-Fleet (32/32)` = **41 / 41 PASSED**。
- [x] **6.2 三仓推送与语义化 Tag 发布**（`22:11`）：发布 `NotebookLM-Fleet@v0.5.0`、`Colab-Cloud-Relay@v0.1.0`、`NotebookLM-Unified-API@v0.1.1`。
- [x] **6.3 热重启原生常驻服务与全盘日志刷新**（`22:11`）：更新双端路线图、时间戳日志与云盘游标。

---

## Stage 7 · Phase III：4,939 行前端巨石 `web/index.html` 零构建模块化拆解

- [x] **7.1 FastAPI `/static` 挂载与防缓存头**（`22:14:30`）：在 `app/main.py` 挂载 `web/static` 静态路由并附加 `_no_cache_static_middleware`（`Cache-Control: no-store, no-cache, must-revalidate`），同步更新 `build/notebooklm_fleet.spec` 确保桌面打包包含 `web/static` 与 `docs/learn`。
- [x] **7.2 拆离全量样式至 `web/static/styles.css`**（`22:15:10`）：将 332 行内联 `<style>` 从 `web/index.html` 完整抽离至 `web/static/styles.css`。
- [x] **7.3 按业务域拆离 `<script>` 至 6 个 `web/static/js/*.js` 模块**（`22:16:00`）：拆分为 `00-core-workspace.js` (477 行)、`10-dashboard-lab.js` (454 行)、`20-tabs-ledger.js` (533 行)、`30-notebooks-studio.js` (715 行)、`40-bridge-desktop.js` (766 行)、`50-colab-relay.js` (724 行)；`web/index.html` 瘦身为 941 行纯语义 HTML，全部 JS 通过 `node --check` 6/6，静态审计 `188` 个 HTML ID、`210` 处 `$('#id')` 引用与 `103` 个内联事件处理器 100% 零缺失。

---

## Stage 8 · Phase III：`StorageBackend` 抽象底座 + Colab 面板旧版折叠收口

- [x] **8.1 新增并接入 `app/core/storage_backend.py`**（`22:18:34`）：定义 `StorageEntry`、`StorageBackend` Protocol 与 `LocalDriveFSBackend`（含路径穿越防护、原子写入 `.tmp → os.replace`、目录列举），接入 `app/core/drive_hub.py`（`resolve_safe_subpath` 委托）及 `/api/system/diagnostics`（输出 `storage_backend` 实时健康态）。
- [x] **8.2 前端 Colab 面板视觉减负**（`22:18:32`）：保持 `Colab-Cloud-Relay` 永久插件与云端队列置顶，将旧版单次 Colab 台账折叠为 `<details>` 并柔化兼容单次 `.ipynb` 按钮权重，保留全部 DOM ID 零回归。

---

## Stage 9 · Phase III：全量回归验证、`v0.5.1` 发版与全盘日志归档

- [x] **9.1 补齐静态资产与 `StorageBackend` 自动化测试**（`22:21:10`）：新增 `test_modular_static_assets_and_storage_backend` 验证 `/`、`/static/styles.css`、全部 6 个 `/static/js/*.js`（HTTP 200 + `no-store`）、`LocalDriveFSBackend` 越界拦截与原子读写、以及 `/api/system/info` 统一版本单一来源（`request.app.version`）；全量回归 **33 / 33 PASSED**（三仓 **42 / 42 ALL GREEN**）。
- [x] **9.2 推送 `v0.5.1` Tag 与原生服务热重启实测**（`22:22`）：推送 `NotebookLM-Fleet@v0.5.1`，通过 Windows 计划任务热重启 `WinSta0\Default` 原生守护并验证 `/` 与全部 `/static/*` 实盘 HTTP 200。
- [x] **9.3 更新双端路线图、时间戳日志与云盘游标**（`22:22`）：同步写入 `docs/OPTIMIZATION_LOG.md`、云盘 `07_推进路线与执行清单.md`、快照归档、`02_增量开发日志_CHANGELOG.md`、`00_项目总览与当前状态.md` 与 `sync_state.json`。

---

## Stage 10 · Phase IV：MV3 扩展「装完即配对」零手工升级与目录直达

- [x] **10.1 扩展装完自动配对与 Cookie 轮换即时防抖同步（`browser_extension/background.js`、`manifest.json`）**（`22:31:01`）：在 `onInstalled` / `onStartup` / 缺 Token 时自动向 `http://127.0.0.1:8765/api/accounts/heartbeat-config` 完成零手工配对并立即首次同步；监听 `chrome.cookies.onChanged`（仅响应 Google `SID`/`OSID` 变更，60 秒防抖 Alarm），在轮换瞬间即时推送；版本号升至 `1.1.0`。
- [x] **10.2 弹窗多账号下拉选择器（`browser_extension/popup.html`、`popup.js`）**（`22:31:39`）：打开弹窗自动静默拉取已登记账号下拉列表，多 Chrome Profile 切换副号只需点选，零手工敲邮箱。
- [x] **10.3 控制台一键打开扩展目录（`app/api/accounts.py`、`app/api/system.py`、`web/static/js/10-dashboard-lab.js`）**（`22:32:32`）：`/api/accounts/heartbeat-config` 返回 `extension_dir`；`/api/system/reveal-path` 白名单安全放行 `browser_extension` 目录；前端「保活指引」弹窗新增「📂 打开扩展目录」与「📋 复制路径」按钮。

---

## Stage 11 · Phase IV：`StorageBackend` 跨平台工厂与 Google Drive REST v3 远端后端

- [x] **11.1 新增 `GDriveRestBackend` 与统一工厂（`app/core/storage_backend.py`）**（`22:32:35`）：基于 `httpx` 实现 Google Drive REST API v3 后端（支持路径穿越拦截、Folder ID 缓存、`ensure_dir`、`list_entries`、`write_bytes_atomic` multipart 新建 / PATCH 覆盖、`read_bytes`、`is_available`、`status_dict`），提供 `create_storage_backend(mode, ...)` 支持 `local_drivefs` 与 `gdrive_rest_v3` 双模式切换。
- [x] **11.2 诊断端点透出后端模式与支持列表（`app/api/system.py`）**（`22:32:38`）：`/api/system/diagnostics` 的 `storage_backend` 返回 `mode`、`supported_backends`、`hub`、`library`。

---

## Stage 12 · Phase IV：Win64 PyInstaller 打包清单修补、全测验收与 `v0.5.2` 发版

- [x] **12.1 修补桌面打包清单（`build/notebooklm_fleet.spec`）**（`22:33:09`）：将 `notebooklm_unified_api`、`colab_cloud_relay` 加入 `collect_all`，并将 `browser_extension` 加入 `datas`，防止桌面 EXE 打包后缺失生态协议包或扩展目录。
- [x] **12.2 补齐 Phase IV 全量自动化测试与静态检查**（`22:35`）：新增 `test_phase4_mv3_extension_autopair_gdrive_rest_backend_and_spec`；8/8 JS `node --check` 与 Fleet 全量 `34/34`（三仓 **43/43**）通过。
- [x] **12.3 推送 `v0.5.2` Tag、热重启 `WinSta0\Default` 原生服务并同步云盘日志与游标**（`22:36`）。
