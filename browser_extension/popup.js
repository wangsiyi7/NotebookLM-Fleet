const baseUrlEl = document.getElementById("baseUrl");
const accountPickerEl = document.getElementById("accountPicker");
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

function populateAccounts(accounts, selectedEmail = "") {
  if (!accountPickerEl) return;
  accountPickerEl.innerHTML = "";
  const list = Array.isArray(accounts) ? accounts : [];
  if (!list.length) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "-- 未检测到账号（请点自动配对） --";
    accountPickerEl.appendChild(opt);
    return;
  }
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "-- 选择当前浏览器对应的 Fleet 账号 --";
  accountPickerEl.appendChild(placeholder);
  for (const a of list) {
    const val = a.email || a.alias || "";
    const opt = document.createElement("option");
    opt.value = val;
    opt.textContent = `${a.alias || val} (${a.tier || "free"})${a.email ? " · " + a.email : ""}`;
    if (selectedEmail && val.toLowerCase() === selectedEmail.toLowerCase()) {
      opt.selected = true;
    }
    accountPickerEl.appendChild(opt);
  }
}

if (accountPickerEl) {
  accountPickerEl.addEventListener("change", () => {
    if (accountPickerEl.value) {
      emailEl.value = accountPickerEl.value;
    }
  });
}

async function fetchHeartbeatConfig(silent = false) {
  const baseUrl = (baseUrlEl.value || "http://127.0.0.1:8765").trim().replace(/\/+$/, "");
  if (!silent) {
    statusBox.className = "status";
    statusBox.textContent = "正在向本机 Fleet 请求配对 Token...";
  }
  try {
    const resp = await fetch(`${baseUrl}/api/accounts/heartbeat-config`);
    const data = await resp.json();
    if (!resp.ok || !data.token) {
      throw new Error(data.detail || `HTTP ${resp.status}`);
    }
    tokenEl.value = data.token;
    const accounts = Array.isArray(data.accounts) ? data.accounts : [];
    if (!emailEl.value.trim() && accounts.length > 0) {
      emailEl.value = accounts[0].email || accounts[0].alias || "";
    }
    populateAccounts(accounts, emailEl.value.trim());
    await chrome.storage.local.set({
      baseUrl,
      token: data.token,
      email: emailEl.value.trim(),
      authuser: Math.max(0, parseInt(authuserEl.value || "0", 10) || 0),
      enabled: true,
      cachedAccounts: accounts
    });
    if (!silent) {
      renderStatus({ ok: true, detail: `配对成功（检测到 ${accounts.length} 个登记账号），可直接点击「保存并同步」` });
    }
    return true;
  } catch (err) {
    if (!silent) {
      renderStatus({ ok: false, detail: `配对失败：请先启动本机 Fleet (8765) — ${err.message}` });
    }
    return false;
  }
}

async function init() {
  const cfg = await chrome.storage.local.get([
    "baseUrl",
    "email",
    "authuser",
    "token",
    "lastResult",
    "cachedAccounts"
  ]);
  if (cfg.baseUrl) baseUrlEl.value = cfg.baseUrl;
  if (cfg.email) emailEl.value = cfg.email;
  if (typeof cfg.authuser === "number") authuserEl.value = String(cfg.authuser);
  if (cfg.token) tokenEl.value = cfg.token;
  populateAccounts(cfg.cachedAccounts || [], cfg.email || "");
  if (cfg.lastResult) renderStatus(cfg.lastResult);
  // Refresh local accounts list & auto-pair seamlessly when Fleet is reachable
  await fetchHeartbeatConfig(true);
}

document.getElementById("pairBtn").addEventListener("click", () => {
  fetchHeartbeatConfig(false);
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
