# NotebookLM-Fleet 架构演进与工程推进总路线图（EXECUTION_ROADMAP）

> **文档角色**：本项目持续推进的唯一总控制清单（同步镜像至 Google 云盘 `A 项目日志库 / NotebookLM-Fleet_生态开发项目日志 / 07_推进路线与执行清单.md`）。  
> **创建时间戳**：`2026-12-01 19:32:00 (+08:00)`  
> **最后更新时间**：`2026-12-01 22:11:00 (+08:00)`  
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
