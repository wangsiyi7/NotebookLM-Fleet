const baseUrlEl = document.getElementById("baseUrl");
const emailEl = document.getElementById("email");
const authuserEl = document.getElementById("authuser");
const tokenEl = document.getElementById("token");
const statusBox = document.getElementById("statusBox");

function renderStatus(res) {
  if (!res) return;
  statusBox.className = "status " + (res.ok ? "ok" : "err");
  const when = res.ts ? ` [${res.ts.replace("T", " ").slice(0, 19)}]` : "";
  statusBox.textContent = `${res.ok ? "OK" : "提示"}: ${res.detail || ""}${when}`;
}

async function init() {
  const cfg = await chrome.storage.local.get([
    "baseUrl",
    "email",
    "authuser",
    "token",
    "lastResult"
  ]);
  if (cfg.baseUrl) baseUrlEl.value = cfg.baseUrl;
  if (cfg.email) emailEl.value = cfg.email;
  if (typeof cfg.authuser === "number") authuserEl.value = String(cfg.authuser);
  if (cfg.token) tokenEl.value = cfg.token;
  if (cfg.lastResult) renderStatus(cfg.lastResult);
}

document.getElementById("pairBtn").addEventListener("click", async () => {
  const baseUrl = (baseUrlEl.value || "http://127.0.0.1:8765").trim().replace(/\/+$/, "");
  statusBox.className = "status";
  statusBox.textContent = "正在向本机 Fleet 请求配对 Token...";
  try {
    const resp = await fetch(`${baseUrl}/api/accounts/heartbeat-config`);
    const data = await resp.json();
    if (!resp.ok || !data.token) {
      throw new Error(data.detail || `HTTP ${resp.status}`);
    }
    tokenEl.value = data.token;
    if (!emailEl.value.trim() && Array.isArray(data.accounts) && data.accounts.length > 0) {
      emailEl.value = data.accounts[0].email || data.accounts[0].alias || "";
    }
    await chrome.storage.local.set({
      baseUrl,
      token: data.token,
      email: emailEl.value.trim(),
      authuser: Math.max(0, parseInt(authuserEl.value || "0", 10) || 0),
      enabled: true
    });
    renderStatus({ ok: true, detail: `配对成功（检测到 ${data.accounts?.length || 0} 个登记账号），请点击「保存并同步」` });
  } catch (err) {
    renderStatus({ ok: false, detail: `配对失败：请先启动本机 Fleet (8765) — ${err.message}` });
  }
});

document.getElementById("saveSyncBtn").addEventListener("click", async () => {
  const baseUrl = (baseUrlEl.value || "http://127.0.0.1:8765").trim().replace(/\/+$/, "");
  const email = emailEl.value.trim();
  const authuser = Math.max(0, parseInt(authuserEl.value || "0", 10) || 0);
  const token = tokenEl.value.trim();
  await chrome.storage.local.set({ baseUrl, email, authuser, token, enabled: true });
  statusBox.className = "status";
  statusBox.textContent = "正在推送当前浏览器 Cookie 至本机 Fleet...";
  const res = await chrome.runtime.sendMessage({ type: "SYNC_NOW" });
  renderStatus({ ...res, ts: new Date().toISOString() });
});

init();
