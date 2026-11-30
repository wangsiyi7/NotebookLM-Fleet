# NotebookLM 交互式学习网页构建提示词（双轨三版本精选）

> **关联笔记本**：`https://notebook.google.com/notebook/<YOUR_NOTEBOOK_ID>`（《全项目架构与工程实战精讲：NotebookLM-Fleet · Colab-Cloud-Relay》）  
> **参考灵感来源**：`byte-sized-algorithms.vercel.app`、`designed-to-scale.vercel.app`、`protocol-explorer-alpha.vercel.app`、`learn-arduino-red.vercel.app`、`electronics-101-six.vercel.app`、`roverkit.vercel.app`

> **双轨使用说明**：
> - **Track 1（NotebookLM Studio 原生互动学习网页）**：适用于 NotebookLM 右侧 `Studio -> Reports [New!] -> Interactive`（互动报告，可内嵌测验、思维导图、幻灯片等 Studio 交互内容），避免触发对话中对独立 `.html` 文件产物（`ARTIFACT_TYPE_FILE`）的策略拦截。
> - **Track 2（独立 HTML/CSS/JS 单页交互实验台）**：适用于本地网页直接构建、Antigravity Web 工程或支持前端直出的交互画布环境，提供完整滑块仿真、帧步进协议示波器、拨码故障注入与组件装配沙盒。

---

## 版本对比矩阵

| 版本 | 名称与定位 | 对标参考网站 | 视觉主题与空间布局 | 最适合的学习目标 |
| :--- | :--- | :--- | :--- | :--- |
| **版本 A** | **架构演进与系统吞吐仿真实验室** | `Designed to Scale` × `Byte-Sized Algorithms` | 暖纸编辑工坊 (`oklch` 暖米纸 + 左侧 `01–06` 演进轨道 + 右侧交互舞台) | 理解「为什么必须三模块协同」「单机到 TB 级云端扩容的因果取舍」「双通道路由与配额防风控」 |
| **版本 B** | **零服务器协议与 FUSE 状态机解剖仪** | `Protocol Explorer` × `Electronics 101` | 黑曜石精密仪器深色 (`oklch` 深岩墨 + 发丝边框 + 示波器信号流 + 故障拨码开关) | 逐帧吃透 `CR-5e66fd0e12` 原子文件队列、`.tmp -> replace()`、`os.sync()` FUSE 刷盘与 `unassign()` 算力回收，及故障注入实验 |
| **版本 C** | **模块化工程套件拆解与装配工作台** | `RoverKit` × `Learn Arduino` | 工程蓝图双主题工作台（爆炸零件图谱 + 6 步交互装配向导 + 源码注释 + 过关测验） | 像拼装硬件套件一样掌握 12 个核心模块接口、10 张 SQLite 表、`NLM_Hub` 五目录与插件挂载实战 |

---

## Track 1 · NotebookLM Studio「Interactive Report（互动学习网页）」原生提示词

### Track 1 · 版本 A（架构演进与系统吞吐学习页 · 对标 Designed to Scale × Byte-Sized Algorithms）

```text
请严格基于本笔记本来源《全项目架构与工程实战精讲》，创建一份中文「架构演进与系统吞吐」互动学习报告（风格参考 Designed to Scale 与 Byte-Sized Algorithms 的分步递进教学法）：
1. 按 01–06 演进阶段拆解系统如何从「百度网盘 SVIP10 vs NotebookLM 依赖 Google Drive」的单机痛点，逐步演进到：TUN Fake-IP (198.18.0.0/15) 导致 d.pcs.baidu.com SSLEOFError → 本机 SVIP10 流式管道 (asyncio.Queue(maxsize=64)、4 并发 8MiB Range .bdpart、4MiB superfile2、\\?\ 长路径) → Google Colab 零 VPN 云端直传 (700GB/天安全阀避开 750GB 上限 + skip_existing) → OpenList 远程中继 → NotebookLM-Fleet 统一控制中枢。
2. 制作「三引擎对比与场景决策矩阵」（按 10GB / 200GB / 2TB 与是否开启 TUN 代理给出选型结论、本机磁盘占用、VPN 流量与断点续传策略）。
3. 深度图解 CapabilityRouter 双通道路由（Official v1alpha REST / Remote MCP vs notebooklm-py Studio 通道）、Ultra/Pro/Free 5小时与周窗口配额调度、zh-Hans -> zh_Hans 语种护栏与 8–18s 防风控延时。
4. 整理「8 大真实实战排障诊断卡」（现象 → 根因 → 工程解药），并关联穿插已有的架构图、思维导图与幻灯片等 Studio 内容，最后附 3 道情景自测题帮助巩固。
```

### Track 1 · 版本 B（零服务器协议与 FUSE 状态机解剖页 · 对标 Protocol Explorer × Electronics 101）

```text
请严格基于本笔记本来源《全项目架构与工程实战精讲》，创建一份中文「零服务器协议与 FUSE 状态机深度解剖」互动学习报告（风格参考 Protocol Explorer 的逐帧报文拆解与 Electronics 101 的故障机理实验）：
1. 以真实跑通的实测工单 CR-5e66fd0e12（28,118 字节，耗时 11.6s）为主线，分 Frame 01–07 逐帧拆解全链路协议：.tmp 写盘 + 原子 replace() 落入 queue/ → Colab 内存读取 userdata.get('BAIDU_COOKIE') → 迁入 running/ 与 worker_heartbeat.json 心跳 → pan.baidu.com/api/download 签名拉流写 .bdpart → verify_transferred_files() 逐文件字节核验 → _compute_final_status() 统一写回 _sync_manifest.json 与 done/ + os.sync() FUSE 刷盘 → worker_heartbeat 标为 disconnected_after_verify 并调用 google.colab.runtime.unassign() 释放计算单元。
2. 逐字段解释关键安全与一致性不变量：Zero-Secret Invariant（零明文 BDUSS/STOKEN）、127.0.0.1 本地回环白名单、原子替换防半写 JSON、FUSE 刷盘防丢缓存。
3. 构建「4 大混沌故障注入推演」（若开启 TUN Fake-IP / 若关闭 .tmp 原子写 / 若跳过 os.sync() 直接断机 / 若单日任务超 700GB），对比故障后果与系统防御机制。
4. 对比 4 类多工单协议（baidu_to_gdrive / gdrive_to_baidu / url_to_gdrive / gdrive_organize）的适用场景与字段差异，并结合 Studio 视觉产物与关键自测问答收尾。
```

### Track 1 · 版本 C（模块化工程套件拆解与装配手册 · 对标 RoverKit × Learn Arduino）

```text
请严格基于本笔记本来源《全项目架构与工程实战精讲》，创建一份中文「模块化个人 AI 资料中枢：组件拆解与分步装配」互动学习报告（风格参考 RoverKit 的零件拆解/接口连线与 Learn Arduino 的分步实操指南）：
1. 「三大舱室 · 12 核心组件零件清单」：系统拆解 NotebookLM-Fleet（FastAPI 入口、SQLite WAL 10 张核心表、CapabilityRouter、Official v1/MCP、notebooklm-py、NLM_Hub 五目录）、Colab-Cloud-Relay（原子队列、Colab_Cloud_Relay.ipynb、create_colab_relay_router 路由工厂、7 工具 FastMCP & CLI）与 BaiduPan-MCP/Windows Runtime（SVIP10 流式客户端、隔离桌面 CMD+CDP 接管与长路径适配），讲清每个零件的职责、接口与依赖关系。
2. 「6 步渐进式工程装配指南」：从初始化 NLM_Hub 五目录与 14 份 SQLite 在线备份开始，到多账号接管、双通道与语种护栏配置、一行 include_router 挂载插件、绑定自有云盘 colab_drive_url 免警告弹窗、最终完成端到端入库实测。
3. 「关键工程模式精读」：提炼最值得复用到其他开源项目的 5 个工程设计（无服务器 FUSE 队列、路由工厂插件化、零明文隔离、流式生产者-消费者管道、防风控串行调度）。
4. 附「6 道实战排障过关挑战题」与答案解析，并穿插关联本笔记本的 Studio 思维导图、信息图与幻灯片。
```

---

## Track 2 · 独立 HTML/CSS/JS 交互式单页实验台提示词

### Track 2 · 版本 A（架构演进与系统吞吐仿真实验室）

```text
请严格基于当前笔记本的来源资料（《全项目架构与工程实战精讲：NotebookLM-Fleet · Colab-Cloud-Relay · BaiduPan-MCP》），为我创建一个完整、独立可运行、可直接交互探索的中文单页学习应用（HTML/CSS/JS）。

【灵感与教学范式】
融合 Designed to Scale（分步系统架构演进 + 动态流量/吞吐仿真）与 Byte-Sized Algorithms（精炼分步演进 + 等距/流程图状态推进）的交互体验：不要写成静态长文档，而是把每一个架构决策做成“可拖拽、可切换、可看到因果变化”的交互舞台。

【必须包含的 4 大交互模块（全部严格忠于笔记本资料）】
1. 「01–06 架构演进轨道（可点击/可自动播放）」：
   - 01 痛点起点：百度网盘 SVIP10 海量资料 vs NotebookLM 依赖 Google Drive；
   - 02 代理冲突爆发：本机开启 TUN Fake-IP（198.18.0.0/15）导致控制面 pan.baidu.com 正常但数据面 d.pcs.baidu.com 出现 SSLEOFError；
   - 03 本机 SVIP10 流式引擎：probe_connectivity 自诊 + iter_walk_files 与 asyncio.Queue(maxsize=64) 生产者-消费者管道 + 4 并发 8MiB Range（.bdpart）与 4MiB superfile2 分片 + \\?\ 长路径；
   - 04 Google Colab 零 VPN 云端引擎：Colab-Cloud-Relay 利用 Google 机房直连拉流写入 Drive，0 本机硬盘 / 0 VPN 流量 + 700GB/天安全阀（避开 750GB 上限）+ skip_existing 断点续传；
   - 05 三引擎协同矩阵：本机直传 / Colab 零 VPN / OpenList 远程中继（/api/fs/copy + Rclone WebDAV）；
   - 06 大脑统一调度：NotebookLM-Fleet 管控 10 张 SQLite WAL 表、NLM_Hub 五目录与双通道智能路由。
2. 「可把玩参数仿真实验台（实时滑块 + 动态数据流 SVG）」：
   - 提供可调控件：资料总规模（10 GB ～ 3000 GB）、本地代理模式（关闭 / TUN Fake-IP 198.18.x.x）、传输引擎选择（本机 SVIP10 / Colab 零 VPN / OpenList 中继）、并发分片数（1～8）。
   - 实时动态计算并可视化：本机磁盘占用、VPN 流量消耗、是否触发 TUN SSLEOFError 告警（附 Clash DIRECT 规则提示）、是否触发 700GB/天自动分段保护与预计完成天数。
3. 「CapabilityRouter 双通道与多账号配额路由器模拟」：
   - 用户点击模拟任务按钮（如「新建笔记本/导入 PDF」「批量生成 Audio / Slides」「生成 Cinematic Video」「传入 zh-Hans 语种参数」），SVG 路径动画演示任务如何分流到 Channel 1a Official v1alpha REST / Channel 1b Remote MCP 或 Channel 2 notebooklm-py，并在 Ultra / Pro / Free 账号池中按 5h 窗口与周窗口余量路由、自动归一化 zh-Hans -> zh_Hans、插入 8–18 秒随机防风控延时。
4. 「8 大真实排障案例交互诊断抽屉」：
   - 用可展开折叠卡片呈现资料中的 8 个实战踩坑点（隔离桌面无弹窗、Studio 语言码拒收、多账号 G:/H:/I: 盘符错位、GitHub Colab 警告弹窗、TUN Fake-IP 断流、_sync_manifest.json 终态残留、Windows 260 字符限制、中文输入法误提交与 DOM 审计），支持按类别筛选并对照「故障现象 → 底层根因 → 工程解药」。

【视觉与现代 Web 工程标准】
- 采用「暖纸编辑工坊（Warm Editorial Atelier）」视觉体系：严禁纯白 #FFFFFF 配纯黑 #000000；使用三层 oklch() 暖纸表面阶梯（画布 oklch(0.968 0.011 84)、表面层、抬升层）、深炭墨正文（对比度 >= 4.5:1）、森林绿/钴蓝/琥珀功能语义色与 1px color-mix() 镜面发丝边框。
- 布局采用左侧固定 220px 编号导航轨道（01–06）+ 右侧交互主舞台与参数面板；使用 clamp() 流式字号与 tabular-nums 等宽数字。
- 界面 Chrome 零装饰性 Emoji，统一使用 1.5px 描边内联 SVG 图标与等宽数字编号；尊重 prefers-reduced-motion，在支持时使用 document.startViewTransition 切换状态，交互流畅无外部 CDN 依赖报错。
```

### Track 2 · 版本 B（零服务器协议与 FUSE 状态机解剖仪）

```text
请严格基于当前笔记本的来源资料（《全项目架构与工程实战精讲：NotebookLM-Fleet · Colab-Cloud-Relay · BaiduPan-MCP》），构建一个「零服务器云端传输协议与状态机交互解剖仪」单页中文 Web 学习应用（HTML/CSS/JS）。

【灵感与教学范式】
融合 Protocol Explorer（逐帧协议步进 + 数据包/载荷逐字段高亮解码）与 Electronics 101（精密仪表盘 + 拨码开关故障注入 + 实时电流/信号流可视化）的交互体验，让学习者像用示波器和协议分析仪一样，彻底看懂 Colab-Cloud-Relay 如何做到“无公网 IP、零明文密钥、FUSE 不丢缓存、跑完即断开省算力”。

【必须包含的 4 大交互模块（全部严格忠于笔记本资料）】
1. 「7 帧全链路协议步进播放器（以真实实测工单 CR-5e66fd0e12 为样本）」：
   - 支持「上一步 / 下一步 / 自动播放 / 帧时间轴跳转」，顶部用动态信号总线 SVG 展示 4 个节点：本机 FastAPI(127.0.0.1) ⇄ Google Drive FUSE 总线（ColabCloudRelay/） ⇄ Colab Ultra 容器 ⇄ 百度网盘控制面/CDN。
   - 逐帧拆解：
     · Frame 01【原子入队】：本机写 .tmp 隐藏文件 → 原子 replace() 落入 queue/CR-5e66fd0e12.json（展示零明文 BDUSS/STOKEN 校验灯）；
     · Frame 02【内存取密】：Colab 挂载 /content/drive 并仅在内存读取 userdata.get('BAIDU_COOKIE')；
     · Frame 03【领单与心跳】：工单迁入 running/，原子更新 worker_heartbeat.json（RAM、Drive 剩余空间）；
     · Frame 04【云端直连拉流】：调用 pan.baidu.com/api/download 签名 dlink → Google 机房直连拉取写入 .bdpart 临时文件（共 28,118 字节）；
     · Frame 05【逐文件核验】：verify_transferred_files() 校验脱去 .bdpart 且 dest.stat().st_size == expected_size；
     · Frame 06【终态与 FUSE 刷盘】：_compute_final_status(stats) 统一写回 _sync_manifest.json 与 done/CR-5e66fd0e12.json（耗时 11.6s），执行 os.sync() + FUSE 宽限刷盘；
     · Frame 07【算力回收切断】：写回 worker_heartbeat.json = "disconnected_after_verify"，调用 google.colab.runtime.unassign() 释放容器，计算单元消耗仪表盘归零。
2. 「双栏实时报文与状态解码器（Packet & State Inspector）」：
   - 左侧高亮显示当前帧对应的真实 JSON 载荷（如 queue/*.json、_sync_manifest.json、worker_heartbeat.json、SQLite WAL 状态），点击任意字段弹出工程原理解释；
   - 右侧显示 4 盏安全与一致性指示灯：Zero-Secret Invariant（零明文密钥）、Localhost-Only Guard（127.0.0.1 白名单）、Atomic Replace（防半写残缺 JSON）、FUSE Flush（防云盘缓存丢失）。
3. 「混沌故障注入拨码盘（Chaos Engineering Toggles，致敬 Electronics 101）」：
   - 提供 4 个物理拨码开关，拨动后立即在总线 SVG 与状态日志中复现故障并演示系统防御机制：
     · 开关 1：启用本机 TUN Fake-IP（198.18.0.0/15）→ 观察 d.pcs.baidu.com 触发 SSLEOFError 与 Colab 绕行对比；
     · 开关 2：关闭 .tmp → replace() 原子写 → 演示 Drive 桌面端读到截断 JSON 解析失败；
     · 开关 3：跳过 os.sync() 直接 unassign() → 演示 Linux FUSE 脏页未上传导致云盘丢文件；
     · 开关 4：注入 920 GB 任务量 → 演示 700 GB 单轮安全阀触发 paused_daily_limit 与次日 skip_existing 断点续传。
4. 「4 类多工单引擎协议切换器」：
   - 支持一键切换查看 baidu_to_gdrive、gdrive_to_baidu、url_to_gdrive（海外大文件直链离线下载）、gdrive_organize（云盘大文件 Top10 扫描）四种工单的字段结构与数据流向差异。

【视觉与现代 Web 工程标准】
- 采用「黑曜石精密深色（Obsidian Precision）」仪器视觉体系：严禁纯黑 #000000；使用三层 oklch() 深岩墨表面（画布 oklch(0.145 0.016 258)、仪器面板、抬升浮层）、高对比度浅岩灰正文、霓虹青/翠绿/警示琥珀信号色、1px 镜面发丝边框与等宽数字 tabular-nums。
- 界面 Chrome 零装饰性 Emoji，全部采用 1.5px 描边内联 SVG 矢量图标与等宽帧号（01–07）；兼容 prefers-reduced-motion，所有交互逻辑纯原生前端实现，开箱即用。
```

### Track 2 · 版本 C（模块化工程套件拆解与装配工作台）

```text
请严格基于当前笔记本的来源资料（《全项目架构与工程实战精讲：NotebookLM-Fleet · Colab-Cloud-Relay · BaiduPan-MCP》），构建一个「模块化个人 AI 资料中枢：拆解与交互装配工作台」中文单页学习网页（HTML/CSS/JS）。

【灵感与教学范式】
融合 RoverKit（#parts 交互式模块化零件爆炸图 + 引脚/接口连线 + 分步组装指南 + 虚拟沙盒试跑）与 Learn Arduino（分步实操课程 + 逐行注解代码对照 + 即时反馈工作台）的体验：把复杂的三项目软件架构，变成一套可以“点开每个零件看接口、按步骤亲手拼装、并在沙盒里验证跑通”的工程套件。

【必须包含的 4 大交互模块（全部严格忠于笔记本资料）】
1. 「Parts Explorer · 12 大核心组件交互爆炸图（致敬 RoverKit）」：
   - 将整个系统拆解为 3 大舱室、12 个可点击高亮的工程组件卡：
     · 控制中枢舱（NotebookLM-Fleet）：FastAPI 生命周期入口、SQLite WAL 十表底座（accounts/quota_snapshots/topics/notebooks/tasks/artifacts/app_settings/cloud_bridge_jobs/cloud_bridge_items/colab_jobs）、CapabilityRouter 双通道路由、Official v1/MCP 适配器、notebooklm-py Studio 引擎、NLM_Hub 五目录规范（00_System/01_Inbox/02_Topics/03_Exports/04_Colab_Jobs）；
     · 云端搬运舱（Colab-Cloud-Relay）：ColabQueueManager 原子队列、Colab_Cloud_Relay.ipynb 永久守护节点、create_colab_relay_router() 路由工厂、7 工具 FastMCP & CLI；
     · 接入与平台舱（BaiduPan-MCP & Windows Runtime）：BaiduPan SVIP10 流式客户端、Windows 隔离桌面 CMD+CDP 登录接管与长路径适配层。
   - 点击任意组件时，SVG 蓝图高亮显示它的上下游依赖连线（Pin-out 接口映射），右侧面板弹出：职责定位、对外 API/表结构、以及一段带“逐行可点击解释”的关键工程模式伪代码/配置注解（如 app.include_router、.tmp -> replace()、normalize_studio_language、_win_long_path）。
2. 「6 步沉浸式交互装配向导（致敬 Learn Arduino / RoverKit Assembly）」：
   - 学习者逐步点击「装配此模块」把零散零件拼成完整系统，每装配一步，蓝图上点亮对应图层并显示系统解锁的新能力：
     · Step 1 初始化 NLM_Hub 五目录与 SQLite WAL（含 14 份在线一致 backup）；
     · Step 2 接入多账号池与隔离桌面 CMD+CDP 接管；
     · Step 3 接通 Official v1/MCP + notebooklm-py 双通道与 zh_Hans 语种护栏；
     · Step 4 一行挂载 create_colab_relay_router(prefix="/api/colab-relay") 插件；
     · Step 5 绑定自有云盘 colab_drive_url（免 GitHub 警告框）与 Colab Secret；
     · Step 6 组装完成进入「虚拟试跑沙盒」。
3. 「虚拟试跑沙盒（Virtual Arena）」：
   - 允许学习者勾选一个模拟资料包（如「PDF 教材 120MB」「课程视频合集 850GB」「外部论文直链 URL」），选择目标学习主题，点击「启动端到端推演」，动画实时演练：文件经由对应引擎进入 Google Drive → 归档至 02_Topics/<主题>/Sources → 由 Official REST/MCP 建本导入 → 调度 Ultra 账号生成 Audio/Mind Map 产物并归档至 Artifacts。
4. 「工程复盘过关测验（6 道真实排障情景题）」：
   - 基于资料中的真实踩坑与架构取舍出题（例如：为什么用 Google Drive 文件夹当队列而不用数据库/HTTP 回调？为什么 _sync_manifest.json 需要 _compute_final_status 统一写回？为什么多盘符 G:/H:/I: 需要显式传入 drive_library_root？），答题即时给出解析、自动关联高亮对应组件卡，并更新右上角等宽进度指标（0/6 ～ 6/6）。

【视觉与现代 Web 工程标准】
- 采用「双主题工程蓝图工作台」：默认使用精密深色蓝图或温润暖纸主题，右上角提供一键亮/暗主题切换（使用 document.startViewTransition?.() 过渡），全站基于三层 oklch() 语义 Token、color-mix() 发丝边框、clamp() 流式排版与 tabular-nums 等宽数字，严禁纯白/纯黑平涂。
- 界面 Chrome 零装饰性 Emoji，统一使用 1.5px 描边内联 SVG 图标与编号索引；支持 prefers-reduced-motion 与键盘可访问性，单文件自包含可直接渲染交互。
```
