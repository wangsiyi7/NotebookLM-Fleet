/* ================= Core Data Refresh ================= */
async function refreshAll(){
  try{
    const [dash, accts, topics, tasks, diag] = await Promise.all([
      api("/api/dashboard"),
      api("/api/accounts"),
      api("/api/topics"),
      api("/api/tasks?limit=120"),
      api("/api/system/diagnostics").catch(() => null)
    ]);
    STATE.dashboard = dash;
    STATE.accounts = accts.accounts || [];
    STATE.topics = topics.topics || [];
    STATE.tasks = tasks.tasks || [];
    STATE.settings = dash.settings || {};
    STATE.diagnostics = diag;
    $("#connBadge").textContent = "● 已连接本地服务";
    $("#connBadge").className = "save ok";
    renderDashboard();
    renderKeepaliveBanner();
    renderTopics();
    renderTasks();
    renderLedgerAndSettings();
    syncLabSelectors();
  }catch(e){
    $("#connBadge").textContent = "● 连接异常";
    $("#connBadge").className = "save warn";
    toast("刷新失败: " + e.message, true);
  }
}

function renderKeepaliveBanner(){
  const box = $("#dashKeepaliveBanner");
  if(!box) return;
  const diag = STATE.diagnostics;
  if(!diag){ box.style.display = "none"; return; }
  const ka = diag.session_keepalive || {};
  const expList = Array.isArray(diag.expiring_soon_accounts) ? diag.expiring_soon_accounts : [];
  const desktopLabel = diag.interactive_desktop
    ? `原生交互桌面 (${esc(diag.desktop_name || "Default")})`
    : `隔离桌面 (${esc(diag.desktop_name || "isolated")})`;
  const expHtml = expList.length
    ? `<div style="margin-top:6px;padding:7px 10px;border-radius:8px;background:color-mix(in oklch, var(--amber) 14%, transparent);border:1px solid color-mix(in oklch, var(--amber) 38%, transparent);font-size:12px">
        <b>30 天到期预警：</b>${expList.map(a => `<span class="pill p-amber" style="margin-right:6px">${esc(a.alias)} · ${esc(a.expire_date)} (剩 ${a.days_left} 天)</span>`).join("")}
      </div>`
    : "";
  const ch2Warn = Number(ka.ch2_expired_count || 0) > 0
    ? `<span class="pill p-red">Ch2 已过期 ${ka.ch2_expired_count} 个（建议配对 MV3 扩展或 CMD 登录刷新）</span>`
    : `<span class="pill p-green">Ch2 会话正常 (${ka.ch2_ok_count || 0})</span>`;
  box.style.display = "block";
  box.innerHTML = `<div class="card-box" style="padding:10px 14px;margin-bottom:0">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12.5px">
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
        <span class="pill ${diag.interactive_desktop ? "p-green" : "p-amber"}">${desktopLabel}</span>
        <span class="pill p-blue">Ch1 官方 OAuth: ${ka.ch1_ok_count || 0}</span>
        ${ch2Warn}
        <span class="pill">主动续期: 每 ${ka.proactive_refresh_hours || 4}h</span>
        <span class="pill ${ka.heartbeat_token_configured ? "p-green" : ""}">MV3 扩展: ${ka.heartbeat_token_configured ? "已生成配对 Token" : "未配对"}</span>
      </div>
      <span class="hint">备份 ${diag.backups_count || 0} 份 · DB ${(Number(diag.db_size_bytes || 0)/1024/1024).toFixed(2)} MB</span>
    </div>
    ${expHtml}
  </div>`;
}

async function openKeepaliveGuideModal(){
  try{
    const cfg = await api("/api/accounts/heartbeat-config");
    const token = cfg.token || "";
    const extDir = cfg.extension_dir || "";
    const encExt = encodeURIComponent(extDir);
    showModal(`<h3>MV3 浏览器自动保活伴生扩展（装完零点击自动配对）</h3>
      <p class="hint" style="margin-bottom:10px">原理：借用 Chrome / Edge 原生 Cookie 轮换机制，装完后自动向 <span class="mono">127.0.0.1:8765</span> 配对 Token；除每 20 分钟定时同步外，检测到 Google 轮换 SID/OSID 后 60 秒内自动防抖推送。</p>
      <div class="form-grid">
        <label class="full">扩展目录路径（加载已解压扩展时直接选中此目录）
          <div class="path-row">
            <input id="mv3ExtDirField" class="mono" readonly value="${esc(extDir)}">
            ${extDir ? `<button class="btn sm primary" type="button" onclick="revealPath(decodeURIComponent('${encExt}'))">📂 打开扩展目录</button>` : ""}
            ${extDir ? `<button class="btn sm" type="button" onclick="copyTextValue(decodeURIComponent('${encExt}'))">📋 复制路径</button>` : ""}
          </div>
        </label>
        <label class="full">本机配对 Token（扩展装完将自动读取，仅限 127.0.0.1 可读）
          <div class="path-row">
            <input id="mv3TokenField" class="mono" readonly value="${esc(token)}">
            <button class="btn sm" type="button" onclick="copyMv3Token()">复制 Token</button>
          </div>
        </label>
        <div class="full" style="font-size:12.5px;line-height:1.65;padding:10px 12px;border-radius:10px;background:var(--bg);border:1px solid var(--line)">
          <b>20 秒零手工安装步骤：</b><br>
          1. 在 Chrome 打开 <span class="mono">chrome://extensions/</span>（Edge 打开 <span class="mono">edge://extensions/</span>），开启右上角「开发者模式」；<br>
          2. 点击「加载已解压的扩展程序」，选中上方 <span class="mono">browser_extension</span> 目录（可点「打开扩展目录」直达）；<br>
          3. <b>装完瞬间即自动配对主号并完成首次同步</b>；如该浏览器配置对应副号（ultra-2 / ultra-3），点开扩展图标在下拉列表切换账号后点「保存并同步」即可。
        </div>
      </div>
      <div class="modal-actions">
        <button class="btn primary" onclick="closeModal()">完成</button>
      </div>`);
  }catch(e){ toast("读取保活配对信息失败: " + e.message, true); }
}

async function copyMv3Token(){
  const el = $("#mv3TokenField");
  if(!el) return;
  try{
    await navigator.clipboard.writeText(el.value);
    toast("已复制本机配对 Token");
  }catch{
    el.select();
    document.execCommand("copy");
    toast("已复制本机配对 Token");
  }
}

function renderDashboard(){
  const k = (STATE.dashboard && STATE.dashboard.kpis) || {};
  $("#kpi5h").textContent = k.avg_five_hour_remaining_pct != null ? k.avg_five_hour_remaining_pct + "%" : "待测额";
  $("#kpiWeek").textContent = k.avg_weekly_remaining_pct != null ? k.avg_weekly_remaining_pct + "%" : "待测额";
  $("#kpiAccts").textContent = `${k.accounts_healthy || 0} / ${k.accounts_total || 0}`;
  $("#kpiTasks").textContent = `${k.pending_tasks || 0} / ${k.running_tasks || 0}`;
  $("#kpiDoneHint").textContent = `已完成 ${k.done_tasks || 0} · 延时 ${k.deferred_tasks || 0}`;
  if($("#kpiNotebooks")){
    $("#kpiNotebooks").textContent = `${k.notebooks_count || 0} / ${k.remote_artifacts_total || 0}`;
    $("#kpiNbHint").textContent = k.notebooks_count
      ? `已统计 ${k.notebooks_scanned || 0} / ${k.notebooks_count} 本 Studio 占比`
      : "点击右上角同步拉取全池笔记本";
  }
  const nbBadge = $("#tabNbCount");
  if(nbBadge){
    if(k.notebooks_count > 0){ nbBadge.style.display = "inline-block"; nbBadge.textContent = k.notebooks_count; }
    else nbBadge.style.display = "none";
  }
  const brBadge = $("#tabBridgeCount");
  if(brBadge){
    const actBr = Number(k.bridge_active_jobs || 0);
    if(actBr > 0){ brBadge.style.display = "inline-block"; brBadge.textContent = actBr; }
    else brBadge.style.display = "none";
  }
  const clBadge = $("#tabColabCount");
  if(clBadge){
    const clCnt = Number(k.colab_jobs_count || 0);
    if(clCnt > 0){ clBadge.style.display = "inline-block"; clBadge.textContent = clCnt; }
    else clBadge.style.display = "none";
  }
  $("#kpiTopics").textContent = `${k.topics_count || 0} / ${k.artifacts_count || 0}`;
  const off = (STATE.dashboard && STATE.dashboard.official_api) || {};
  $("#kpiOauthHint").textContent = off.enabled && off.project_id ? `官方 API 已启用 (${off.project_id})` : "官方 API 待配置 (Ch2/Lab 可用)";

  const grid = $("#acctCards");
  if(!STATE.accounts.length){
    grid.innerHTML = '<div class="card-box">暂无账号，请点击右上角「＋ 新增账号」。</div>';
    return;
  }
  grid.innerHTML = STATE.accounts.map(a => {
    const fUsed = a.five_hour_used_pct != null ? Number(a.five_hour_used_pct).toFixed(1) : null;
    const fRem = a.five_hour_remaining_pct != null ? Number(a.five_hour_remaining_pct).toFixed(1) : null;
    const wUsed = a.weekly_used_pct != null ? Number(a.weekly_used_pct).toFixed(1) : null;
    const wRem = a.weekly_remaining_pct != null ? Number(a.weekly_remaining_pct).toFixed(1) : null;
    const keyKinds = ["audio_overview","video_overview","slides","quiz","reports","qna"];
    const actionChips = (a.actions || []).filter(x => keyKinds.includes(x.kind)).map(x => {
      const label = {audio_overview:"音频",video_overview:"视频",slides:"PPT",quiz:"测验",reports:"报告",qna:"对话"}[x.kind] || x.kind;
      const cost = x.estimated_cost_percent != null ? `${Number(x.estimated_cost_percent).toFixed(1)}%` : "?";
      const cls = x.has_sufficient_quota ? "chip" : "chip low";
      return `<span class="${cls}">${label}: ${cost}${x.remaining_deferred_artifact_generations ? " · 延时"+x.remaining_deferred_artifact_generations : ""}</span>`;
    }).join("");

    const persistPill = a.nlm_auth_status === "ok"
      ? (a.persistence_level === "long_term"
          ? '<span class="pill p-green" title="已保存 accounts.google.com LSID 与独立浏览器配置档案，支持长期无感续期">🔒 长期持久</span>'
          : '<span class="pill p-amber" title="当前为临时 cURL 会话（缺少 LSID）；建议用 CMD / 独立浏览器登录一次获取长期持久">⏱️ 临时cURL</span>')
      : (a.has_browser_profile
          ? '<span class="pill p-blue" title="检测到已登录过的独立浏览器配置档案，可尝试无感续期">💾 有本地档案</span>'
          : "");

    return `<div class="acct-card ${a.enabled ? "" : "disabled"}">
      <div class="acct-head">
        <div>
          <div class="acct-title">
            <span>${esc(a.alias)}</span>
            ${tierPill(a.tier)}
            ${a.is_hub_master ? '<span class="pill p-green">Drive 主盘</span>' : ""}
          </div>
          <div class="acct-email">${esc(a.email)}</div>
        </div>
        <div style="text-align:right;display:flex;flex-direction:column;gap:4px;align-items:flex-end">
          <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;justify-content:flex-end">Ch2 ${authPill(a.nlm_auth_status)} ${persistPill}</div>
          <div>Ch1 ${authPill(a.oauth_status_live || a.official_oauth_status)}</div>
        </div>
      </div>

      <div class="meter-block">
        <div class="meter-row">
          <span>5 小时窗口${fRem != null ? ` · 剩余 <b>${fRem}%</b>` : " · 尚未测额"}</span>
          <span>${fUsed != null ? `已用 ${fUsed}% · ` : ""}重置: ${fmtReset(a.five_hour_resets_at)}</span>
        </div>
        <div class="bar"><span class="${barColor(fRem)}" style="width:${fRem != null ? Math.max(2, Math.min(100, fRem)) : 0}%"></span></div>
      </div>

      <div class="meter-block">
        <div class="meter-row">
          <span>周窗口上限${wRem != null ? ` · 剩余 <b>${wRem}%</b>` : " · 尚未测额"}</span>
          <span>${wUsed != null ? `已用 ${wUsed}% · ` : ""}重置: ${fmtReset(a.weekly_resets_at)}</span>
        </div>
        <div class="bar"><span class="${barColor(wRem)}" style="width:${wRem != null ? Math.max(2, Math.min(100, wRem)) : 0}%"></span></div>
      </div>

      ${actionChips ? `<div class="chips">${actionChips}</div>` : `<div class="hint">限制: ${a.notebook_limit || 500} 本 / ${a.source_limit || 600} 源 · 登录后点「测额」获取精确算力成本</div>`}

      <div class="card-actions">
        <button class="btn primary sm" onclick="openCh2LoginModal(${a.id})">一键登录会话</button>
        <button class="btn sm" onclick="launchCh2CmdLogin(${a.id}, 'chrome')">🖥️ CMD登录</button>
        <button class="btn sm" onclick="refreshSession(${a.id}, this)">♻️ 无感续期</button>
        <button class="btn sm" onclick="pollOne(${a.id})">测额</button>
        <button class="btn sm" onclick="filterNotebooksByAccount(${a.id})">📚 查看笔记本</button>
        <button class="btn sm" onclick="openChrome(${a.id})">弹出专属Chrome</button>
        <button class="btn sm" onclick="oauthOfficial(${a.id})">官方API授权</button>
      </div>
    </div>`;
  }).join("");
}

/* ================= Official API & MCP Lab ================= */
function syncLabSelectors(){
  const sel = $("#labAccountSelect");
  if(sel){
    const prev = sel.value;
    sel.innerHTML = STATE.accounts.map(a => `<option value="${a.id}">${esc(a.alias)} (${esc(a.email)})</option>`).join("");
    if(prev) sel.value = prev;
  }
  const pidInput = $("#labProjectId");
  if(pidInput && !pidInput.value && STATE.settings.official_api_project_id){
    pidInput.value = STATE.settings.official_api_project_id;
  }
  const nbSel = $("#nbAcctFilter");
  if(nbSel){
    const prevNb = nbSel.value;
    nbSel.innerHTML = ['<option value="">全部账号</option>'].concat(
      STATE.accounts.map(a => `<option value="${a.id}">${esc(a.alias)} (${esc(a.email)})</option>`)
    ).join("");
    if(prevNb) nbSel.value = prevNb;
  }
}

function renderOfficialToolsGrid(tools){
  $("#labOfficialToolsGrid").innerHTML = (tools || []).map(t => {
    const ann = t.annotations || {};
    const ro = ann.readOnlyHint ? '<span class="pill p-blue">只读</span>' : '<span class="pill p-amber">写入</span>';
    return `<div class="tool-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
        <b class="mono">${esc(t.name)}</b>${ro}
      </div>
      <div class="sub" style="margin-top:4px">${esc(t.description)}</div>
      <details><summary>查看 JSON Input Schema</summary><pre class="code-pre">${esc(JSON.stringify(t.inputSchema, null, 2))}</pre></details>
    </div>`;
  }).join("");
}

async function loadOfficialStatus(){
  try{
    const st = await api("/api/official/status");
    STATE.officialStatus = st;
    const sp = $("#labSecretPill");
    if(st.client_secret_present){
      sp.textContent = "client_secret.json: 已就绪";
      sp.className = "pill p-green";
    }else{
      sp.textContent = "client_secret.json: 未放置";
      sp.className = "pill p-amber";
    }
    if(st.project_id && !$("#labProjectId").value) $("#labProjectId").value = st.project_id;
    if(!STATE.officialTools.length && st.last_verified_mcp_probe && Array.isArray(st.last_verified_mcp_probe.tools) && st.last_verified_mcp_probe.tools.length){
      const snap = st.last_verified_mcp_probe;
      STATE.officialTools = snap.tools;
      $("#labProbeSummary").innerHTML = `<b>已加载上次在线探测验证快照</b> (<span class="mono">${esc(snap.captured_at || "")}</span> · 协议 <span class="mono">${esc(snap.protocol_version || "")}</span> · ${snap.tool_count || snap.tools.length} 个官方工具) — 点击上方按钮可重新在线探测`;
      renderOfficialToolsGrid(STATE.officialTools);
    }
    const lm = st.local_mcp || {};
    const lmb = $("#localMcpBadge");
    lmb.textContent = lm.registered ? "已注册到 Antigravity" : "未注册";
    lmb.className = "pill " + (lm.registered ? "p-green" : "p-amber");
    $("#localMcpPath").textContent = lm.config_path || "";
    $("#localMcpTools").innerHTML = (lm.tools || []).map(t => `<span class="chip mono">${esc(t)}</span>`).join("");
  }catch(e){ toast(e.message, true); }
}

async function probeOfficialLive(){
  const btn = $("#btnProbeOfficial");
  btn.disabled = true; btn.textContent = "探测中…";
  try{
    const res = await api("/api/official/probe", {method:"POST"});
    const mcp = res.mcp || {};
    const rest = res.rest || {};
    const mp = $("#labMcpPill"), rp = $("#labRestPill");
    mp.textContent = mcp.reachable ? `Official MCP: HTTP ${mcp.status_code} (${mcp.latency_ms}ms · ${mcp.tool_count}工具)` : "Official MCP: 不可达";
    mp.className = "pill " + (mcp.reachable ? "p-green" : "p-red");
    rp.textContent = rest.reachable ? `Official REST: HTTP ${rest.status_code} (${rest.latency_ms}ms)` : "Official REST: 不可达";
    rp.className = "pill " + (rest.reachable ? "p-green" : "p-red");

    STATE.officialTools = mcp.tools || [];
    $("#labProbeSummary").innerHTML = mcp.reachable
      ? `<b>握手成功：</b> 协议版本 <span class="mono">${esc(mcp.protocol_version)}</span> · 服务端 <span class="mono">${esc(JSON.stringify(mcp.server_info))}</span> · 端点 <span class="mono">${esc(mcp.mcp_url)}</span>`
      : `<span style="color:var(--red)">探测失败: ${esc(mcp.error || rest.detail)}</span>`;

    renderOfficialToolsGrid(STATE.officialTools);
    if(mcp.reachable){
      toast(`探测完成：发现 ${STATE.officialTools.length} 个官方 MCP 工具`);
    }else{
      toast("官方 MCP 探测失败: " + (mcp.error || rest.detail || "连接超时"), true);
    }
  }catch(e){ toast("探测失败: " + e.message, true); }
  finally{ btn.disabled = false; btn.textContent = "🌐 探测官方 API & Remote MCP 连通性"; }
}

async function saveLabProjectId(){
  const pid = $("#labProjectId").value.trim();
  try{
    await api("/api/settings", {method:"PUT", body:JSON.stringify({updates:{official_api_project_id: pid, official_api_enabled: pid ? "true" : "false"}})});
    await refreshAll();
    toast("Project ID 已保存并开启官方通道路由");
  }catch(e){ toast(e.message, true); }
}
async function oauthSelectedLabAccount(){
  const id = Number($("#labAccountSelect").value);
  if(!id) return toast("请选择账号", true);
  await oauthOfficial(id);
}
async function uploadSecretFile(input){
  const f = input.files && input.files[0];
  if(!f) return;
  const fd = new FormData();
  fd.append("file", f);
  try{
    const r = await api("/api/official/upload-client-secret", {method:"POST", body:fd});
    if(r.project_id && !$("#labProjectId").value) $("#labProjectId").value = r.project_id;
    await Promise.all([loadOfficialStatus(), refreshAll()]);
    toast(`client_secret.json (${r.type}) 已保存: ${r.client_id_preview}`);
  }catch(e){ toast(e.message, true); }
}
async function uploadSecretText(){
  const content = $("#labSecretText").value.trim();
  if(!content) return toast("请粘贴 JSON 内容", true);
  try{
    const r = await api("/api/official/upload-client-secret", {method:"POST", body:JSON.stringify({content})});
    $("#labSecretText").value = "";
    if(r.project_id && !$("#labProjectId").value) $("#labProjectId").value = r.project_id;
    await Promise.all([loadOfficialStatus(), refreshAll()]);
    toast(`client_secret.json (${r.type}) 已校验并保存`);
  }catch(e){ toast(e.message, true); }
}

async function runFullOfficialVerify(createTest){
  const id = Number($("#labAccountSelect").value);
  const pid = $("#labProjectId").value.trim();
  if(!id) return toast("请选择账号", true);
  $("#labVerifyOutput").innerHTML = '<div class="hint" style="margin-top:8px">正在探测官方 Remote MCP、REST v1 及账号凭据状态…</div>';
  try{
    const r = await api("/api/official/rest/verify", {
      method:"POST",
      body:JSON.stringify({account_id: id, project_id: pid || null, create_test_notebook: createTest})
    });
    const rows = (r.steps || []).map(s => {
      const badge = s.status === "pass" ? '<span class="pill p-green">PASS</span>' : s.status === "warn" ? '<span class="pill p-amber">WARN</span>' : '<span class="pill p-red">FAIL</span>';
      return `<tr><td><b>${esc(s.step)}</b></td><td>${badge}</td><td class="num mono">${s.latency_ms != null ? s.latency_ms + "ms" : "—"}</td><td style="word-break:break-all">${esc(s.detail)}</td></tr>`;
    }).join("");
    $("#labVerifyOutput").innerHTML = `<div class="tablebox" style="margin-top:8px"><table style="min-width:520px"><thead><tr><th>检查项</th><th>结果</th><th class="num">耗时</th><th>详情</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    toast(r.ready ? "官方 API + MCP 全部就绪！" : "已生成自检报告，请查看黄色/红色待配置项");
  }catch(e){ toast(e.message, true); }
}

async function fetchLabNotebooks(){
  const id = Number($("#labAccountSelect").value);
  const ch = $("#qaChannel").value;
  if(!id) return toast("请选择账号", true);
  try{
    const r = await api(`/api/official/notebooks?account_id=${id}&channel=${encodeURIComponent(ch)}`);
    const sel = $("#qaNotebookSelect");
    const opts = ['<option value="">-- 新建笔记本（使用下方名称）--</option>'].concat(
      (r.notebooks || []).map(nb => `<option value="${esc(nb.resource_name || nb.id)}">${esc(nb.title)} [${esc(nb.id)}]</option>`)
    );
    sel.innerHTML = opts.join("");
    toast(`已通过 ${r.channel_used} 拉取 ${(r.notebooks||[]).length} 个笔记本`);
  }catch(e){ toast(e.message, true); }
}

async function fetchLabSources(){
  const id = Number($("#labAccountSelect").value);
  const nb = $("#qaNotebookSelect").value;
  const ch = $("#qaChannel").value;
  if(!id || !nb) return toast("请先选择账号并选中一个笔记本", true);
  try{
    const r = await api(`/api/official/sources?account_id=${id}&notebook_id=${encodeURIComponent(nb)}&channel=${encodeURIComponent(ch)}`);
    const rows = (r.sources || []).map(s => `<tr><td class="mono">${esc(s.displayName || s.title || s.name)}</td><td><span class="pill p-blue">${esc(s.state || s.status || "OK")}</span></td><td class="mono">${esc(s.name || s.id)}</td></tr>`).join("");
    $("#qaResultBox").innerHTML = `<div class="tablebox"><table style="min-width:460px"><thead><tr><th>来源名称</th><th>状态</th><th>资源标识</th></tr></thead><tbody>${rows || '<tr><td colspan="3" class="empty">该笔记本暂无来源</td></tr>'}</tbody></table></div>`;
  }catch(e){ toast(e.message, true); }
}

async function submitQuickAdd(){
  const id = Number($("#labAccountSelect").value);
  const ch = $("#qaChannel").value;
  const nbId = $("#qaNotebookSelect").value;
  const newTitle = $("#qaNewNbTitle").value.trim();
  const files = Array.from(STATE.stagedFiles.keys());
  const urls = $("#qaUrls").value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  const inlineTitle = $("#qaInlineTitle").value.trim();
  const inlineText = $("#qaInlineText").value.trim();
  const mimeType = $("#qaMimeType").value;

  if(!id) return toast("请选择账号", true);
  if(!nbId && !newTitle) return toast("请选择现有笔记本，或填写新笔记本名称", true);
  if(!files.length && !urls.length && !inlineText) return toast("请先从左侧工作区勾选文件，或输入 URL / 文本", true);

  const btn = $("#btnQuickAdd");
  btn.disabled = true; btn.textContent = "正在写入笔记本…";
  try{
    const r = await api("/api/official/quick-add", {
      method:"POST",
      body:JSON.stringify({
        account_id: id,
        notebook_id: nbId || null,
        new_notebook_title: nbId ? null : newTitle,
        channel: ch,
        file_paths: files,
        urls: urls,
        inline_title: inlineTitle || null,
        inline_text: inlineText || null,
        mime_type: mimeType
      })
    });
    const rows = (r.results || []).map(x => `<tr>
      <td>${esc(x.item)}</td>
      <td class="mono">${esc(x.channel)}</td>
      <td>${x.ok ? `<span class="pill p-green">${esc(x.state || "OK")}</span>` : '<span class="pill p-red">失败</span>'}</td>
      <td class="mono" style="word-break:break-all">${esc(x.source_name || x.error || "")}</td>
    </tr>`).join("");
    $("#qaResultBox").innerHTML = `<div class="hint" style="margin-bottom:6px">目标笔记本: <b class="mono">${esc(r.notebook_id)}</b> · 通道: <b class="mono">${esc(r.channel_used)}</b> · 成功 ${r.success_count} / 失败 ${r.error_count}</div>
      <div class="tablebox"><table style="min-width:460px"><thead><tr><th>资料项</th><th>通道</th><th>状态</th><th>资源名 / 错误</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    toast(`写入完成：成功 ${r.success_count} 项`);
  }catch(e){ toast(e.message, true); }
  finally{ btn.disabled = false; btn.textContent = "🚀 立即添加到笔记本"; }
}

function fillMcpToolTemplate(){
  const name = $("#mcpToolSelect").value;
  $("#mcpToolArgs").value = JSON.stringify(OFFICIAL_TOOL_TEMPLATES[name] || {}, null, 2);
}
async function runOfficialMcpToolCall(){
  const id = Number($("#labAccountSelect").value);
  const pid = $("#labProjectId").value.trim();
  const toolName = $("#mcpToolSelect").value;
  let args = {};
  try{ args = JSON.parse($("#mcpToolArgs").value || "{}"); }
  catch(e){ return toast("Arguments JSON 格式错误: " + e.message, true); }
  try{
    const res = await api("/api/official/mcp/call", {
      method:"POST",
      body:JSON.stringify({account_id:id, project_id:pid || null, tool_name:toolName, arguments:args})
    });
    const pre = $("#mcpCallResult");
    pre.style.display = "block";
    pre.textContent = JSON.stringify(res, null, 2);
    toast(res.ok ? `MCP ${toolName} 调用成功` : `MCP 调用返回错误`);
  }catch(e){ toast(e.message, true); }
}

