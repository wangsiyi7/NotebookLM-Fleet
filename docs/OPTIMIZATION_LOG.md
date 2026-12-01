# NotebookLM-Fleet 工程优化时间戳日志（OPTIMIZATION_LOG）

> **维护规则**：每次代码重构、Bug 修复或架构瘦身，均按北京时间（`+08:00`）倒序追加精确时间戳条目，记录**目标 → 改动文件 → 核心实现 → 实测验证结果**，并同步镜像至 Google 云盘 `A 项目日志库 / NotebookLM-Fleet_生态开发项目日志`。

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
