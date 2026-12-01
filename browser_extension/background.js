const ALARM_NAME = "fleet_cookie_keepalive";
const DEFAULT_BASE_URL = "http://127.0.0.1:8765";
const DEFAULT_INTERVAL_MIN = 20;

const TARGET_URLS = [
  "https://notebook.google.com/",
  "https://notebooklm.google.com/",
  "https://accounts.google.com/",
  "https://www.google.com/"
];

function mapSameSite(raw) {
  const s = String(raw || "").toLowerCase();
  if (s === "lax") return "Lax";
  if (s === "strict") return "Strict";
  return "None";
}

async function collectNotebookCookies() {
  const dedup = new Map();
  for (const url of TARGET_URLS) {
    let list = [];
    try {
      list = await chrome.cookies.getAll({ url });
    } catch {
      continue;
    }
    for (const c of list) {
      if (!c || !c.name || !c.value || !c.domain) continue;
      const key = `${c.name}||${c.domain}||${c.path || "/"}`;
      dedup.set(key, {
        name: c.name,
        value: c.value,
        domain: c.domain,
        path: c.path || "/",
        expires: typeof c.expirationDate === "number" ? c.expirationDate : -1,
        httpOnly: Boolean(c.httpOnly),
        secure: Boolean(c.secure),
        sameSite: mapSameSite(c.sameSite)
      });
    }
  }
  return Array.from(dedup.values());
}

function hasValidSession(cookies) {
  let hasSid = false;
  let hasOsid = false;
  for (const c of cookies) {
    if (c.name === "SID" && c.value) hasSid = true;
    const dom = String(c.domain || "").toLowerCase();
    if (
      (c.name === "OSID" || c.name === "__Secure-OSID" || c.name === "__Host-OSID") &&
      (dom.includes("notebook.google.com") || dom.includes("notebooklm.google.com"))
    ) {
      hasOsid = true;
    }
  }
  return hasSid && hasOsid;
}

async function syncOnce(reason = "alarm") {
  const cfg = await chrome.storage.local.get([
    "baseUrl",
    "token",
    "email",
    "alias",
    "authuser",
    "enabled"
  ]);
  if (cfg.enabled === false) {
    return { ok: false, skipped: true, detail: "自动保活已暂停" };
  }
  const baseUrl = (cfg.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const token = String(cfg.token || "").trim();
  const email = String(cfg.email || "").trim();
  const alias = String(cfg.alias || "").trim();
  const authuser = Number.isInteger(cfg.authuser) ? cfg.authuser : 0;

  if (!token || (!email && !alias)) {
    const res = { ok: false, detail: "尚未配对本机 Token 或填写账号邮箱/别名" };
    await chrome.storage.local.set({ lastResult: { ...res, ts: new Date().toISOString(), reason } });
    return res;
  }

  const cookies = await collectNotebookCookies();
  if (!hasValidSession(cookies)) {
    const res = { ok: false, detail: "当前浏览器配置尚未登录 notebook.google.com（缺少 SID/OSID）" };
    await chrome.storage.local.set({ lastResult: { ...res, ts: new Date().toISOString(), reason } });
    return res;
  }

  try {
    const resp = await fetch(`${baseUrl}/api/accounts/cookie-heartbeat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Fleet-Heartbeat-Token": token
      },
      body: JSON.stringify({
        email: email || null,
        alias: alias || null,
        authuser,
        cookies,
        source: `mv3_extension:${reason}`
      })
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      const res = { ok: false, status: resp.status, detail: data.detail || `HTTP ${resp.status}` };
      await chrome.storage.local.set({ lastResult: { ...res, ts: new Date().toISOString(), reason } });
      return res;
    }
    const res = {
      ok: true,
      alias: data.alias,
      cookieCount: data.saved?.cookie_count || cookies.length,
      hasLsid: Boolean(data.saved?.has_lsid),
      detail: `已同步 ${data.alias || email}（${data.saved?.cookie_count || cookies.length} cookies）`
    };
    await chrome.storage.local.set({ lastResult: { ...res, ts: new Date().toISOString(), reason } });
    return res;
  } catch (err) {
    const res = { ok: false, detail: `无法连接本机 Fleet (${baseUrl}): ${err.message}` };
    await chrome.storage.local.set({ lastResult: { ...res, ts: new Date().toISOString(), reason } });
    return res;
  }
}

async function ensureAlarm() {
  const existing = await chrome.alarms.get(ALARM_NAME);
  if (!existing) {
    chrome.alarms.create(ALARM_NAME, { periodInMinutes: DEFAULT_INTERVAL_MIN });
  }
}

chrome.runtime.onInstalled.addListener(() => {
  ensureAlarm();
});

chrome.runtime.onStartup.addListener(() => {
  ensureAlarm();
  syncOnce("startup");
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    syncOnce("alarm");
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === "SYNC_NOW") {
    syncOnce("manual").then(sendResponse);
    return true;
  }
  return false;
});
