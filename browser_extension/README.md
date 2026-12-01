# NotebookLM-Fleet 本地自动保活伴生扩展（Chrome / Edge MV3）

> **核心原理**：借用你日常真实浏览器的原生 `RotateCookies` 与 DBSC 设备绑定信任，每 20 分钟把新鲜的 Google / NotebookLM 会话 Cookie 静默同步给本机 `http://127.0.0.1:8765/api/accounts/cookie-heartbeat`（仅限本机回环 + 独立配对 Token 鉴权）。

## 30 秒安装步骤（Chrome 与 Edge 通用）

1. 在浏览器地址栏打开 `chrome://extensions/`（Edge 打开 `edge://extensions/`）。
2. 开启右上角 **「开发者模式」**。
3. 点击 **「加载已解压的扩展程序」**，选择本目录：`NotebookLM-Fleet\browser_extension`。
4. 点开扩展图标：
   - 点 **「自动配对」**（自动向本机 `127.0.0.1:8765` 获取随机配对 Token）；
   - 核对当前浏览器登录的 Gmail 邮箱与 `authuser` 槽位（多 Profile 隔离浏览器填 `0`）；
   - 点 **「保存并同步」** 即可。
5. 之后只要日常开着浏览器，每 20 分钟自动保活，无需再手动 F12 复制 cURL 或重复登录。
