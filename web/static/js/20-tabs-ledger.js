/* ================= Existing Tabs Rendering & Actions ================= */
function renderTopics(){
  const tb = $("#topicsBody");
  const selDrive = $("#driveTargetTopic");
  if(selDrive){
    const prev = selDrive.value;
    selDrive.innerHTML = STATE.topics.length
      ? STATE.topics.map(t => `<option value="${t.id}">导入目标主题: ${esc(t.name)}</option>`).join("")
      : '<option value="">请先在「主题与批量协作」新建一个主题</option>';
    if(prev) selDrive.value = prev;
  }
  const selBrTopic = $("#brAutoTopicSel");
  if(selBrTopic){
    const prevBr = selBrTopic.value;
    selBrTopic.innerHTML = ['<option value="">暂不自动导入（仅网盘同步）</option>'].concat(
      STATE.topics.map(t => `<option value="${t.id}">同步完成后自动导入主题: ${esc(t.name)}</option>`)
    ).join("");
    if(prevBr) selBrTopic.value = prevBr;
  }

  if(!STATE.topics.length){
    tb.innerHTML = '<tr><td colspan="7" class="empty">暂无学习主题 — 点击「＋ 新建学习主题」会自动在 Google Drive 创建对应目录</td></tr>';
    updateBatchBar();
    return;
  }
  tb.innerHTML = STATE.topics.map(t => {
    const chk = STATE.selectedTopics.has(t.id) ? "checked" : "";
    const sharedTxt = (t.shared_emails || []).length ? esc(t.shared_emails.join(", ")) : '<span class="hint">未共享</span>';
    const nbLinks = (t.notebooks || []).map(nb => `<a class="pill p-green" href="/notebooks/${nb.id}" style="text-decoration:none;margin-right:4px">📖 ${esc(nb.account_alias)}: ${nb.artifact_count || 0} Studio</a>`).join("");
    return `<tr>
      <td><input type="checkbox" ${chk} onchange="toggleTopic(${t.id}, this.checked)"></td>
      <td><b>${esc(t.name)}</b><div class="sub mono">${esc(t.drive_folder_path)}</div>${nbLinks ? `<div style="margin-top:4px">${nbLinks}</div>` : ""}</td>
      <td>${esc(t.master_alias || "自动")}</td>
      <td><span class="pill p-blue">${esc(t.coupling_mode)}</span></td>
      <td class="num">${t.source_count || 0} 源 / ${t.remote_artifact_count || t.artifact_count || 0} 产物</td>
      <td style="max-width:200px;word-break:break-all;font-size:12px">${sharedTxt}</td>
      <td class="ops">
        <button class="link" onclick="openIngestModal(${t.id})">导入链接/文本</button>
        <button class="link" onclick="shareTopicAll(${t.id})">跨号共享</button>
        <button class="link" onclick="openBatchModal(${t.id})">生成</button>
        <button class="link danger" onclick="deleteTopic(${t.id})">删除</button>
      </td>
    </tr>`;
  }).join("");
  updateBatchBar();
}

function toggleTopic(id, checked){ if(checked) STATE.selectedTopics.add(id); else STATE.selectedTopics.delete(id); updateBatchBar(); }
function toggleAllTopics(checked){ STATE.selectedTopics.clear(); if(checked) STATE.topics.forEach(t => STATE.selectedTopics.add(t.id)); renderTopics(); }
function clearTopicSelection(){ STATE.selectedTopics.clear(); $("#chkAllTopics").checked = false; renderTopics(); }
function updateBatchBar(){ const n = STATE.selectedTopics.size; $("#batchCountText").textContent = `已选择 ${n} 个主题`; $("#topicBatchBar").classList.toggle("show", n > 0); }

function renderTasks(){
  const tb = $("#tasksBody");
  const hasActive = (STATE.tasks || []).some(t => t.status === "pending" || t.status === "running");
  const liveHint = $("#taskQueueLiveHint");
  if(liveHint){
    liveHint.textContent = hasActive ? "⏳ 有任务正在执行，每 5 秒自动刷新进度…" : "同一账号严格串行并带 8–18 秒防风控间隔";
  }
  if(hasActive && !window._mainTaskPollTimer){
    window._mainTaskPollTimer = setInterval(() => {
      if($("#panelTasks") && $("#panelTasks").classList.contains("show")) loadTasks();
    }, 5000);
  }else if(!hasActive && window._mainTaskPollTimer){
    clearInterval(window._mainTaskPollTimer);
    window._mainTaskPollTimer = null;
  }

  if(!STATE.tasks.length){
    tb.innerHTML = '<tr><td colspan="8" class="empty">暂无任务 — 可在「主题与批量协作」或 Antigravity 对话中批量下发</td></tr>';
    return;
  }
  tb.innerHTML = STATE.tasks.map(t => {
    const costTxt = `${t.est_cost_pct != null ? Number(t.est_cost_pct).toFixed(1)+"%" : "—"} / ${t.actual_delta_5h_pct != null ? Number(t.actual_delta_5h_pct).toFixed(2)+"%" : "—"}`;
    const outTxt = t.error_msg
      ? `<span style="color:var(--red)">${esc(t.error_msg)}</span>`
      : esc(t.result_artifact_path || t.result_text || (t.remote_task_id ? `云端任务 ${t.remote_task_id}` : (t.scheduled_after ? "预计唤醒: " + fmtReset(t.scheduled_after) : "—")));
    const targetCell = t.topic_name
      ? `<b>${esc(t.topic_name)}</b>`
      : (t.notebook_id
          ? `<a class="link" href="/notebooks/${t.notebook_id}" style="padding:0;font-weight:700;text-decoration:none">📖 ${esc(t.notebook_title || ("笔记本 #" + t.notebook_id))}</a>`
          : '<b>未关联</b>');
    return `<tr>
      <td class="mono">#${t.id}</td>
      <td>${targetCell}<div class="sub mono">${esc(t.batch_id || "")}</div></td>
      <td class="mono">${esc(t.task_type)}</td>
      <td>${esc(t.assigned_alias || (t.preferred_alias ? "偏好:"+t.preferred_alias : "自动调度"))}<div class="sub mono">${esc(t.channel_used || "")}</div></td>
      <td class="num mono">${costTxt}</td>
      <td>${taskPill(t.status)}</td>
      <td style="max-width:280px;word-break:break-all;font-size:12px">${outTxt}</td>
      <td class="ops">
        ${t.status === "failed" || t.status === "canceled" ? `<button class="link" onclick="retryTask(${t.id})">重试</button>` : ""}
        ${["pending","waiting_quota","deferred_later"].includes(t.status) ? `<button class="link danger" onclick="cancelTask(${t.id})">取消</button>` : ""}
      </td>
    </tr>`;
  }).join("");
}

function setTaskQuickStatus(st){
  const sel = $("#taskStatusFilter");
  if(sel) sel.value = st;
  document.querySelectorAll("#taskQuickPills .fpill").forEach(b => b.classList.toggle("active", b.dataset.st === st));
  loadTasks();
}
function onTaskStatusSelectChange(){
  const st = $("#taskStatusFilter") ? $("#taskStatusFilter").value : "all";
  document.querySelectorAll("#taskQuickPills .fpill").forEach(b => b.classList.toggle("active", b.dataset.st === st));
  loadTasks();
}
async function loadTasks(){
  const st = $("#taskStatusFilter").value;
  const data = await api(`/api/tasks?status=${encodeURIComponent(st)}&limit=150`);
  STATE.tasks = data.tasks || [];
  renderTasks();
}

async function loadDrive(){
  try{
    const [inbox, lib, topicsDrive] = await Promise.all([
      api("/api/drive/inbox"),
      api(`/api/drive/library?subpath=${encodeURIComponent(STATE.libSubpath)}`),
      api("/api/drive/topics")
    ]);
    $("#hubRootLabel").textContent = (inbox.hub_root || "") + "\\01_Inbox";
    const inboxEntries = inbox.entries || [];
    $("#inboxBody").innerHTML = inboxEntries.length ? inboxEntries.map(e => `<tr>
      <td>${e.is_dir ? "" : `<input type="checkbox" ${STATE.selectedDriveFiles.has(e.path) ? "checked" : ""} onchange="toggleDriveFile(decodeURIComponent('${encodeURIComponent(e.path)}'), this.checked)">`}</td>
      <td style="word-break:break-all">${e.is_dir ? "📁 " : "📄 "}${esc(e.name)}</td>
      <td class="num">${fmtBytes(e.size_bytes)}</td>
      <td class="mono">${esc(e.modified_at)}</td>
    </tr>`).join("") : '<tr><td colspan="4" class="empty">01_Inbox 暂无文件</td></tr>';

    $("#libSubpathLabel").textContent = "/" + (lib.subpath || "");
    const libEntries = lib.entries || [];
    $("#libraryBody").innerHTML = libEntries.length ? libEntries.map(e => `<tr>
      <td>${e.is_dir ? "" : `<input type="checkbox" ${STATE.selectedDriveFiles.has(e.path) ? "checked" : ""} onchange="toggleDriveFile(decodeURIComponent('${encodeURIComponent(e.path)}'), this.checked)">`}</td>
      <td style="word-break:break-all">${e.is_dir ? `<button class="link" onclick="navLibrary(decodeURIComponent('${encodeURIComponent(e.relative_path)}'))">📁 ${esc(e.name)}</button>` : "📄 " + esc(e.name)}</td>
      <td class="num">${fmtBytes(e.size_bytes)}</td>
    </tr>`).join("") : '<tr><td colspan="3" class="empty">目录为空或云盘未挂载</td></tr>';

    const arts = topicsDrive.recent_artifacts || [];
    $("#artifactsBody").innerHTML = arts.length ? arts.map(r => `<tr>
      <td><b>${esc(r.topic_name || "—")}</b></td>
      <td class="mono">${esc(r.kind)}</td>
      <td>${esc(r.title)}</td>
      <td>${esc(r.account_alias || "—")}</td>
      <td class="mono" style="max-width:300px;word-break:break-all">${esc(r.local_drive_path || "—")}</td>
      <td class="mono">${esc(r.created_at)}</td>
    </tr>`).join("") : '<tr><td colspan="6" class="empty">尚无产物归档记录</td></tr>';
  }catch(e){ toast("加载云盘失败: " + e.message, true); }
}
function toggleDriveFile(path, checked){ if(checked) STATE.selectedDriveFiles.add(path); else STATE.selectedDriveFiles.delete(path); }
function navLibrary(sub){ STATE.libSubpath = sub; loadDrive(); }
function navLibraryUp(){ if(!STATE.libSubpath) return; const parts = STATE.libSubpath.split(/[\\/]+/).filter(Boolean); parts.pop(); STATE.libSubpath = parts.join("/"); loadDrive(); }

function renderLedgerAndSettings(){
  $("#ledgerBody").innerHTML = STATE.accounts.map(a => `<tr>
    <td><b>${esc(a.alias)}</b>${a.is_hub_master ? ' <span class="pill p-green">主盘</span>' : ""}</td>
    <td class="mono">${esc(a.email)}</td>
    <td>${tierPill(a.tier)}</td>
    <td class="num mono">${a.notebook_limit || 500} / ${a.source_limit || 600}</td>
    <td>${authPill(a.nlm_auth_status)}</td>
    <td>${authPill(a.oauth_status_live || a.official_oauth_status)}</td>
    <td>${daysLeftBadge(a.expire_date)}</td>
    <td class="mono">${a.cdp_port || "—"}</td>
    <td style="max-width:180px">${esc(a.note)}</td>
    <td class="ops">
      <button class="link" onclick="openAccountModal(${a.id})">编辑</button>
      <button class="link danger" onclick="deleteAccount(${a.id})">删除</button>
    </td>
  </tr>`).join("");

  const s = STATE.settings || {};
  $("#stTierPolicy").value = s.tier_policy || "conserve_ultra";
  $("#stCouplingMode").value = s.coupling_mode || "shared_with_drive_fallback";
  $("#stSafetyBuf").value = s.safety_buffer_pct || "10";
  $("#stPollMin").value = s.poll_interval_min || "12";
  if($("#stProactiveRefreshH")) $("#stProactiveRefreshH").value = s.proactive_refresh_hours || "4";
  $("#stDelayMin").value = s.task_delay_min_sec || "8";
  $("#stDelayMax").value = s.task_delay_max_sec || "18";
  $("#stLang").value = (s.default_language || "zh_Hans").replace("zh-Hans", "zh_Hans");
  $("#stWorkspaceRoot").value = s.workspace_root || "";
  if($("#stLibraryRoot")) $("#stLibraryRoot").value = s.drive_library_root || "";
  $("#stHubRoot").value = s.drive_hub_root || "";
  $("#stOfficialEnabled").value = s.official_api_enabled || "false";
  $("#stOfficialProxy").value = s.official_proxy_url || "";
}

async function pollOne(id){
  toast("正在查询实时 5h 与周额度…");
  try{ const r = await api(`/api/accounts/${id}/poll-quota`, {method:"POST"}); toast(`${r.alias}: ${r.nlm_auth_status === "ok" ? "5h剩余 " + Number(r.five_hour_remaining_pct).toFixed(1) + "%" : r.nlm_auth_status}`); await refreshAll(); }
  catch(e){ toast(e.message, true); }
}
async function pollAll(){
  toast("正在轮询全部在线账号额度…");
  try{ await api("/api/accounts/poll-all", {method:"POST"}); await refreshAll(); toast("全池额度已刷新"); }
  catch(e){ toast(e.message, true); }
}
function openCh2LoginModal(id){
  const a = STATE.accounts.find(x => x.id === id) || { id, alias: "账号#" + id, email: "", cdp_port: 9222 };
  const isolated = Boolean(STATE.sys && STATE.sys.interactive_desktop === false);
  const isoBanner = isolated ? `
    <div class="card-box" style="margin-bottom:10px;border-color:#d9a441;background:#fff8eb">
      <div style="font-weight:700;color:var(--amber);margin-bottom:4px">⚠️ 当前后台服务运行在隔离桌面（${esc((STATE.sys && STATE.sys.desktop_name) || "isolated")}）</div>
      <div class="hint">在此隔离环境下，直接点击“弹出浏览器”窗口不会显示在您的桌面上！请点击下方 <b>「📥 下载一键 CMD 登录脚本」</b> 并双击运行，系统会在您的真实桌面打开 CMD + 浏览器直达最新 Google 登录页并自动持久回写 Cookie。</div>
    </div>` : "";
  const persistNote = a.persistence_level === "long_term"
    ? '<span class="pill p-green">🔒 当前已持久保存 LSID + 独立档案</span>'
    : (a.has_browser_profile
        ? '<span class="pill p-blue">💾 已有独立浏览器档案，可点无感续期</span>'
        : '<span class="pill p-amber">⏱️ 建议使用独立窗口/CMD 登录以持久化 LSID</span>');

  showModal(`<h3>🔐 登录 Channel 2 会话（实时测额 / 生成 Studio / Chat）· ${esc(a.alias)}</h3>
    <div class="hint" style="margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
      <span>目标账号：<b class="mono">${esc(a.email)}</b></span>
      ${persistNote}
    </div>
    ${isoBanner}
    <div class="card-box" style="margin-bottom:10px;background:#faf8f3">
      <div style="font-weight:700;margin-bottom:6px">方式一（长期持久 · 独立 Chrome/Edge 或 CMD 终端跳转到最新 Google 登录页）</div>
      <div class="hint" style="margin-bottom:8px">登录目标账号进入 <span class="mono">notebook.google.com</span> 主页后，系统自动保存完整多域 Cookie (<span class="mono">LSID + OSID</span>) 到独立配置目录以长期维持登录态：</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn primary" onclick="launchCh2Browser(${a.id}, 'chrome')">🚀 Chrome 打开最新登录页 (:${esc(a.cdp_port || 9222)})</button>
        <button class="btn primary" style="background:#0f5c8f;border-color:#0f5c8f" onclick="launchCh2Browser(${a.id}, 'edge')">🌐 Edge 打开最新登录页 (:${esc(a.cdp_port || 9222)})</button>
        <button class="btn" onclick="launchCh2CmdLogin(${a.id}, 'chrome')">🖥️ 激活 CMD 终端登录</button>
        <a class="btn" href="/api/accounts/${a.id}/login-script.cmd?browser=chrome" download style="text-decoration:none">📥 下载 CMD 脚本 (Chrome)</a>
        <a class="btn" href="/api/accounts/${a.id}/login-script.cmd?browser=edge" download style="text-decoration:none">📥 下载 CMD 脚本 (Edge)</a>
        <button class="btn" id="btnCaptureCdp" onclick="captureCdpSession(${a.id})">⚡ 手动同步并测额</button>
        <button class="btn" onclick="refreshSession(${a.id}, this)">♻️ 无感续期</button>
      </div>
      <div id="ch2ManualCmdBox" style="display:none;margin-top:10px;padding-top:10px;border-top:1px dashed var(--line)"></div>
    </div>
    <div class="card-box" style="margin-bottom:10px">
      <div style="font-weight:700;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <span>方式二（5 秒极速 · 直接从当前浏览器导入，不用重输密码）</span>
        <a class="btn sm" href="https://notebook.google.com/" target="_blank" rel="noopener">🔗 在当前浏览器打开 notebook.google.com</a>
      </div>
      <div class="hint" style="margin-bottom:6px">
        在已登录的浏览器打开上面链接，按 <b class="mono">F12</b> → 切到 <b class="mono">Network</b> → 刷新一次 → 右键第一条 <span class="mono">notebook.google.com</span> 请求选 <b>Copy → Copy as cURL (bash)</b> 粘贴到下面（注意：cURL 导入缺少 LSID，推荐偶发失效后改用方式一持久化）：
      </div>
      <div class="form-grid">
        <label class="full">
          <textarea id="ch2RawCookieInput" rows="4" class="mono" placeholder="支持粘贴 Copy as cURL (bash/cmd)、Cookie: SID=... 或 Cookie-Editor JSON"></textarea>
        </label>
      </div>
      <div style="margin-top:8px;display:flex;justify-content:flex-end">
        <button class="btn primary sm" id="btnImportRawCookie" onclick="submitRawCookies(${a.id})">⚡ 解析导入并立即测额</button>
      </div>
    </div>
    <div class="hint mono" id="ch2LoginStatus" style="margin-top:6px"></div>
    <details style="margin-top:8px">
      <summary class="link" style="padding:0">备用方式（关闭日常 Chrome 后提取本地库 / Playwright 终端）</summary>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
        <button class="btn sm" onclick="importChromeCookies(${a.id})">提取本机 Chrome Cookie</button>
        <button class="btn sm" onclick="loginNlm(${a.id})">旧版 Playwright 终端登录</button>
      </div>
    </details>
    <div class="modal-actions">
      <button class="btn" onclick="closeModal()">关闭</button>
    </div>`);
}
function _renderCh2FallbackBox(r, label){
  const box = $("#ch2ManualCmdBox");
  if(!box) return;
  box.style.display = "block";
  const dlUrl = r.script_download_url || `/api/accounts/${r.id || 1}/login-script.cmd`;
  box.innerHTML = `<div class="hint" style="margin-bottom:6px;color:var(--ink)">
      <b>请在您的 Windows 桌面执行以下任一步骤（窗口将真正在桌面弹出）：</b>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:6px">
      <a class="btn primary sm" href="${esc(dlUrl)}" download style="text-decoration:none">📥 下载 login_${esc(r.alias || "account")}.cmd 并双击运行</a>
      <span class="hint">或在 Win+R / CMD 中粘贴下方命令：</span>
    </div>
    <div style="display:flex;gap:6px;align-items:center">
      <input type="text" class="mono" readonly value="${esc(r.manual_cmd || "")}" style="flex:1;padding:5px 8px;border:1px solid var(--line);border-radius:6px;background:#fff;font-size:11.5px" onclick="this.select()">
      <button class="btn sm" type="button" onclick="copyTextValue(decodeURIComponent('${encodeURIComponent(r.manual_cmd || "")}'))">📋 复制命令</button>
    </div>`;
}
async function copyTextValue(txt){
  try{
    await navigator.clipboard.writeText(txt);
    toast("已复制到剪贴板，可直接粘贴到 Windows CMD 运行");
  }catch(_){ toast("请手动全选文本框内容复制", true); }
}
function _startCh2CdpPoller(id, usedLabel){
  if(window._ch2PollTimer){ clearInterval(window._ch2PollTimer); window._ch2PollTimer = null; }
  const st = $("#ch2LoginStatus");
  let busy = false;
  window._ch2PollTimer = setInterval(async () => {
    if(busy) return;
    busy = true;
    try{
      const res = await api(`/api/accounts/${id}/capture-cdp?silent=true`, {method: "POST"});
      if(res.ok){
        clearInterval(window._ch2PollTimer);
        window._ch2PollTimer = null;
        await refreshAll();
        const q = res.quota || {};
        closeModal();
        toast(`🎉 ${usedLabel} 同步成功！5h剩余 ${q.five_hour_remaining_pct != null ? Number(q.five_hour_remaining_pct).toFixed(1) + "%" : "OK"}`);
      }else if(res.waiting === false){
        clearInterval(window._ch2PollTimer);
        window._ch2PollTimer = null;
        const errTxt = (res.quota && res.quota.error_msg) || res.detail || "捕获到会话但测额失败，请确认登录的是对应邮箱账号";
        if(st){ st.style.color = "var(--red)"; st.textContent = "❌ " + errTxt; }
        toast(errTxt, true);
      }
    }catch(_){
      // Waiting for browser / CMD script to come online on CDP port.
    }finally{
      busy = false;
    }
  }, 2500);
}
async function launchCh2Browser(id, browser="chrome"){
  if(window._ch2PollTimer){ clearInterval(window._ch2PollTimer); window._ch2PollTimer = null; }
  const acct = STATE.accounts.find(x => x.id === id) || { email: "", cdp_port: 9222 };
  const label = browser === "edge" ? "Edge" : "Chrome";
  const st = $("#ch2LoginStatus");
  if(st){ st.style.color = "var(--accent)"; st.textContent = `⏳ 正在检测桌面环境并启动专属 ${label} (:${acct.cdp_port || 9222})…`; }
  try{
    const r = await api(`/api/accounts/${id}/open-browser`, {
      method: "POST",
      body: JSON.stringify({url: "https://notebook.google.com/", browser})
    });
    const usedLabel = r.browser === "edge" ? "Edge" : "Chrome";
    if(r.desktop_isolated && !r.already_running){
      _renderCh2FallbackBox(r, usedLabel);
      if(st){ st.style.color = "var(--amber)"; st.textContent = "⚠️ " + (r.message || "当前为隔离桌面环境，请下载并双击 CMD 脚本在真实桌面打开登录窗口；本页正在后台自动等待同步…"); }
      toast("隔离桌面下请点击「下载 CMD 脚本」双击运行", true);
      _startCh2CdpPoller(id, usedLabel);
      return;
    }
    if(!r.cdp_ready){
      _renderCh2FallbackBox(r, usedLabel);
      if(st){ st.style.color = "var(--amber)"; st.textContent = "⚠️ " + (r.message || `未检测到 CDP 端口 :${r.cdp_port}，建议改用「下载 CMD 脚本」直接启动`); }
      toast("未检测到调试端口响应，请查看弹窗内的 CMD fallback 方案", true);
      _startCh2CdpPoller(id, usedLabel);
      return;
    }
    if(st){
      st.style.color = "var(--accent)";
      st.textContent = `⏳ 已弹出 ${usedLabel} 登录窗口 (:${r.cdp_port}) 并跳转到 Google 登录页，请登录 ${acct.email || "目标账号"} 进入主页；每 2.5 秒自动检测同步…`;
    }
    toast(`已打开专属 ${usedLabel} 窗口，登录后将自动同步持久 Cookie`);
    _startCh2CdpPoller(id, usedLabel);
  }catch(e){
    if(st){ st.style.color = "var(--red)"; st.textContent = "❌ " + e.message; }
    toast(e.message, true);
  }
}
async function launchCh2CmdLogin(id, browser="chrome"){
  if(!$("#ch2LoginStatus")) openCh2LoginModal(id);
  const st = $("#ch2LoginStatus");
  if(st){ st.style.color = "var(--accent)"; st.textContent = "⏳ 正在准备 CMD 交互式登录终端…"; }
  try{
    const r = await api(`/api/accounts/${id}/launch-cmd-login`, {
      method: "POST",
      body: JSON.stringify({url: "https://notebook.google.com/", browser})
    });
    const usedLabel = r.browser === "edge" ? "Edge" : "Chrome";
    _renderCh2FallbackBox(r, usedLabel);
    if(r.launched){
      if(st){ st.style.color = "var(--accent)"; st.textContent = "✅ 已打开桌面 CMD 登录终端！在弹出浏览器完成 Google 登录后，回 CMD 按任意键或等待本页自动完成同步。"; }
      toast("已启动 CMD 登录终端");
    }else{
      if(st){ st.style.color = "var(--amber)"; st.textContent = "⚠️ " + (r.message || "隔离桌面下请点击上方按钮下载 .cmd 文件并双击运行；本页会自动监听同步结果。"); }
      toast("请点击弹窗内「下载 .cmd 并双击运行」", true);
    }
    _startCh2CdpPoller(id, usedLabel);
  }catch(e){
    if(st){ st.style.color = "var(--red)"; st.textContent = "❌ " + e.message; }
    toast(e.message, true);
  }
}
async function refreshSession(id, btn=null){
  const prevText = btn ? btn.textContent : "";
  if(btn){ btn.disabled = true; btn.textContent = "续期中…"; }
  try{
    const r = await api(`/api/accounts/${id}/refresh-session`, {method: "POST"});
    if(r.ok){
      await refreshAll();
      toast(`♻️ 无感续期成功 (${r.source || "profile"})，会话状态保持活跃`);
    }else{
      toast(r.detail || "未能无感续期，请点击「一键登录会话」重新登录一次", true);
    }
  }catch(e){ toast(e.message, true); }
  finally{
    if(btn){ btn.disabled = false; btn.textContent = prevText; }
  }
}
async function captureCdpSession(id){
  const st = $("#ch2LoginStatus");
  const btn = $("#btnCaptureCdp");
  if(btn){ btn.disabled = true; btn.textContent = "同步并测额中…"; }
  if(st){ st.style.color = "var(--muted)"; st.textContent = "⏳ 正在从专属 Chrome 读取认证 Cookie 并实时测算 5h/周额度…"; }
  try{
    const r = await api(`/api/accounts/${id}/capture-cdp`, {method:"POST"});
    await refreshAll();
    if(r.ok){
      const q = r.quota || {};
      closeModal();
      toast(`🎉 Ch2 会话同步成功！5h剩余 ${q.five_hour_remaining_pct != null ? Number(q.five_hour_remaining_pct).toFixed(1) + "%" : "OK"}`);
    }else{
      const errTxt = (r.quota && r.quota.error_msg) || "Cookie 已写入但测额返回未认证，请确认浏览器已进入 NotebookLM 笔记本主页";
      if(st){ st.style.color = "var(--red)"; st.textContent = "❌ " + errTxt; }
      toast(errTxt, true);
    }
  }catch(e){
    if(st){ st.style.color = "var(--red)"; st.textContent = "❌ " + e.message; }
    toast(e.message, true);
  }finally{
    if(btn){ btn.disabled = false; btn.textContent = "⚡ ② 我已进入主页，一键同步会话并测额"; }
  }
}
async function submitRawCookies(id){
  const rawInput = ($("#ch2RawCookieInput") && $("#ch2RawCookieInput").value || "").trim();
  if(!rawInput) return toast("请先粘贴 Copy as cURL 或 Cookie 字符串", true);
  const st = $("#ch2LoginStatus");
  const btn = $("#btnImportRawCookie");
  if(btn){ btn.disabled = true; btn.textContent = "解析验证中…"; }
  if(st){ st.style.color = "var(--muted)"; st.textContent = "⏳ 正在解析 Cookie、写入隔离档案并实时测额…"; }
  try{
    const r = await api(`/api/accounts/${id}/import-cookies-raw`, {method:"POST", body:JSON.stringify({raw_input: rawInput})});
    await refreshAll();
    if(r.ok){
      const q = r.quota || {};
      closeModal();
      toast(`🎉 Cookie 导入成功！5h剩余 ${q.five_hour_remaining_pct != null ? Number(q.five_hour_remaining_pct).toFixed(1) + "%" : "OK"}`);
    }else{
      const errTxt = (r.quota && r.quota.error_msg) || "Cookie 已写入但测额未通过，请重新刷新 notebook.google.com 后复制第一条请求 cURL";
      if(st){ st.style.color = "var(--red)"; st.textContent = "❌ " + errTxt; }
      toast(errTxt, true);
    }
  }catch(e){
    if(st){ st.style.color = "var(--red)"; st.textContent = "❌ " + e.message; }
    toast(e.message, true);
  }finally{
    if(btn){ btn.disabled = false; btn.textContent = "⚡ 解析导入并立即测额"; }
  }
}
async function loginNlm(id){
  try{ const r = await api(`/api/accounts/${id}/login`, {method:"POST"}); toast(r.message || "已弹出登录窗口"); }
  catch(e){ toast(e.message, true); }
}
async function importChromeCookies(id){
  toast("正在同步专属 Chrome / 本机 Cookie 并测额…");
  try{
    const r = await api(`/api/accounts/${id}/import-browser-cookies`, {method:"POST"});
    await refreshAll();
    if(r.ok){
      const q = r.quota || {};
      const fRem = q.five_hour_remaining_pct != null ? ` · 5h剩余 ${Number(q.five_hour_remaining_pct).toFixed(1)}%` : "";
      const wRem = q.weekly_remaining_pct != null ? ` · 周剩余 ${Number(q.weekly_remaining_pct).toFixed(1)}%` : "";
      toast(`🎉 Cookie 同步成功${fRem}${wRem}`);
    }else{
      toast(r.detail || "提取失败，请改用「一键登录会话」", true);
      if(r.source !== "cdp") openCh2LoginModal(id);
    }
  }catch(e){ toast(e.message, true); }
}
function oauthOfficial(id){
  const acct = STATE.accounts.find(a => a.id === id) || { id, alias: "账号#" + id, email: "" };
  const redirectUrl = `/api/accounts/${id}/oauth-redirect?t=${Date.now()}`;
  const permUrl = `${window.location.origin}/api/accounts/${id}/oauth-redirect`;
  window._lastOauthUrl = permUrl;

  // Synchronously open inside user click event so Chrome never blocks the popup.
  let win = null;
  try{ win = window.open(redirectUrl, "_blank", "noopener"); }catch(_){}

  showModal(`<h3>🔑 官方 Gemini Notebook API OAuth 授权 · ${esc(acct.alias)}</h3>
    <div class="hint" style="margin-bottom:8px">
      ${win ? "已在浏览器新标签页打开 Google 授权页，" : "浏览器未直接打开新标签页，请点击下方按钮打开：" }
      请使用账号 <b class="mono">${esc(acct.email || "")}</b> 点击同意授权（每次点击都会自动刷新 30 分钟本地回调端口，永不过期）。
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">
      <a class="btn primary" href="${esc(redirectUrl)}" target="_blank" rel="noopener">🔗 ${win ? "重新打开" : "打开"} Google 授权页</a>
      <button class="btn" onclick="copyOauthLink()">📋 复制永久授权入口</button>
    </div>
    <div class="hint mono" id="oauthWaitMsg" style="margin-top:8px">⏳ 正在等待浏览器完成 Google 授权回调（每 2 秒自动检测）…</div>
    <div class="modal-actions">
      <button class="btn" onclick="closeModal()">关闭</button>
    </div>`);

  if(window._oauthPollTimer) clearInterval(window._oauthPollTimer);
  window._oauthPollTimer = setInterval(async () => {
    try{
      const st = await api("/api/official/status");
      const hit = (st.accounts || []).find(a => a.id === id);
      if(hit && hit.official_oauth_status === "ok"){
        clearInterval(window._oauthPollTimer);
        window._oauthPollTimer = null;
        closeModal();
        await Promise.all([refreshAll(), loadOfficialStatus()]);
        toast("🎉 官方 API OAuth 授权成功！");
      }else if(hit && hit.oauth_last_error){
        const msgEl = $("#oauthWaitMsg");
        if(msgEl){
          msgEl.style.color = "var(--red)";
          msgEl.textContent = "❌ 授权错误: " + hit.oauth_last_error;
        }
      }
    }catch(_){}
  }, 2000);
}
async function copyOauthLink(){
  if(!window._lastOauthUrl) return;
  try{
    await navigator.clipboard.writeText(window._lastOauthUrl);
    toast("已复制永久授权链接，直接粘贴到浏览器打开即可");
  }catch(e){ toast("复制失败，请直接点击绿色授权按钮", true); }
}
async function openChrome(id){
  try{
    const r = await api(`/api/accounts/${id}/open-browser`, {method:"POST", body:JSON.stringify({url:"https://notebook.google.com/", browser:"auto"})});
    const label = r.browser === "edge" ? "Edge" : "Chrome";
    if((r.desktop_isolated && !r.already_running) || !r.cdp_ready){
      openCh2LoginModal(id);
      _renderCh2FallbackBox(r, label);
      const st = $("#ch2LoginStatus");
      if(st){ st.style.color = "var(--amber)"; st.textContent = "⚠️ " + (r.message || "未能在桌面弹出浏览器，请直接下载并运行 CMD 脚本"); }
      toast("请使用弹窗内的「下载 CMD 脚本」完成登录", true);
      return;
    }
    const msg = r.already_running
      ? `已为专属 ${label} (CDP :${r.cdp_port}) 打开新窗口，请在对应浏览器登录 NotebookLM 后点击同步`
      : `已在桌面启动专属纯净 ${label} (CDP :${r.cdp_port})，请在弹出窗口登录 NotebookLM 后点击同步`;
    const st = $("#ch2LoginStatus");
    if(st){ st.style.color = "var(--accent)"; st.textContent = "✅ " + msg; }
    toast(msg);
  }catch(e){ toast(e.message, true); }
}
