const ALARM_NAME = "fleet_cookie_keepalive";
const ALARM_DEBOUNCE = "fleet_cookie_rotation_debounce";
const DEFAULT_BASE_URL = "http://127.0.0.1:8765";
const DEFAULT_INTERVAL_MIN = 20;
const ROTATION_DEBOUNCE_MIN = 1;

const WATCHED_COOKIE_NAMES = new Set(["SID", "OSID", "__Secure-OSID", "__Host-OSID"]);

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

async function autoPairIfNeeded(baseUrlOverride = "") {
  const cfg = await chrome.storage.local.get([
    "baseUrl",
    "token",
    "email",
    "alias",
    "authuser",
    "enabled"
  ]);
  const baseUrl = (baseUrlOverride || cfg.baseUrl || DEFAULT_BASE_URL).trim().replace(/\/+$/, "");
  const hasToken = Boolean(String(cfg.token || "").trim());
  const hasIdentity = Boolean(String(cfg.email || "").trim() || String(cfg.alias || "").trim());
  if (hasToken && hasIdentity) {
    return { paired: true, auto: false, baseUrl, ...cfg };
  }
  try {
    const resp = await fetch(`${baseUrl}/api/accounts/heartbeat-config`);
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.token) {
      return { paired: false, detail: data.detail || `HTTP ${resp.status}`, baseUrl, ...cfg };
    }
    const accounts = Array.isArray(data.accounts) ? data.accounts : [];
    const primary = accounts.find((a) => a.enabled) || accounts[0] || null;
    const nextEmail = String(cfg.email || "").trim() || (primary ? (primary.email || primary.alias || "") : "");
    const nextCfg = {
      baseUrl,
      token: String(data.token).trim(),
      email: nextEmail,
      alias: String(cfg.alias || "").trim(),
      authuser: Number.isInteger(cfg.authuser) ? cfg.authuser : 0,
      enabled: cfg.enabled !== false,
      cachedAccounts: accounts
    };
    await chrome.storage.local.set(nextCfg);
    return { paired: true, auto: true, ...nextCfg };
  } catch (err) {
    return { paired: false, detail: `无法自动配对本机 Fleet (${baseUrl}): ${err.message}`, baseUrl, ...cfg };
  }
}

async function syncOnce(reason = "alarm") {
  let cfg = await chrome.storage.local.get([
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
  if (!String(cfg.token || "").trim() || (!String(cfg.email || "").trim() && !String(cfg.alias || "").trim())) {
    const paired = await autoPairIfNeeded(cfg.baseUrl || "");
    if (paired.paired) {
      cfg = paired;
    }
  }
  const baseUrl = (cfg.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const token = String(cfg.token || "").trim();
  const email = String(cfg.email || "").trim();
  const alias = String(cfg.alias || "").trim();
  const authuser = Number.isInteger(cfg.authuser) ? cfg.authuser : 0;

  if (!token || (!email && !alias)) {
    const res = { ok: false, detail: "尚未配对本机 Token 或填写账号邮箱/别名（请确认本机 Fleet 8765 已启动）" };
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
  autoPairIfNeeded().then(() => syncOnce("install"));
});

chrome.runtime.onStartup.addListener(() => {
  ensureAlarm();
  autoPairIfNeeded().then(() => syncOnce("startup"));
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    syncOnce("alarm");
  } else if (alarm.name === ALARM_DEBOUNCE) {
    syncOnce("cookie_rotation");
  }
});

if (chrome.cookies && chrome.cookies.onChanged) {
  chrome.cookies.onChanged.addListener((changeInfo) => {
    if (!changeInfo || changeInfo.removed || !changeInfo.cookie) return;
    const { name, domain } = changeInfo.cookie;
    if (!WATCHED_COOKIE_NAMES.has(name)) return;
    const dom = String(domain || "").toLowerCase();
    if (!dom.includes("google.com")) return;
    chrome.alarms.create(ALARM_DEBOUNCE, { delayInMinutes: ROTATION_DEBOUNCE_MIN });
  });
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === "SYNC_NOW") {
    syncOnce("manual").then(sendResponse);
    return true;
  }
  if (msg && msg.type === "AUTO_PAIR") {
    autoPairIfNeeded(msg.baseUrl || "").then(sendResponse);
    return true;
  }
  return false;
});
