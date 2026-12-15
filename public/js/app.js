/* PrimeAMZ Ads Intelligence – front-end */
(() => {
  'use strict';
  const E = window.PAMZ;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ------------------------------------------------------------ icons
  const P = {
    overview: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
    actions: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    campaigns: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
    terms: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    ngrams: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
    placements: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
    products: '<path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7z"/><path d="M3.3 7L12 12l8.7-5M12 22V12"/>',
    trends: '<path d="M23 6l-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>',
    report: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5M12 3v12"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/>',
    sun: '<circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    alert: '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    x: '<circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    bid: '<path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    harvest: '<path d="M12 2l3 7h7l-5.5 4.5 2 7.5L12 16.5 5.5 21l2-7.5L2 9h7z"/>',
    negative: '<circle cx="12" cy="12" r="10"/><path d="M4.9 4.9l14.2 14.2"/>',
    budget: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
    strategy: '<path d="M12 20V10M18 20V4M6 20v-4"/>',
    sparkle: '<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    print: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    up: '<path d="M12 19V5M5 12l7-7 7 7"/>', down: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
    trash: '<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  };
  const icon = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

  const CATS = {
    bid: { label: 'Bid changes', icon: 'bid' }, harvest: { label: 'Keyword harvest', icon: 'harvest' }, negative: { label: 'Negatives', icon: 'negative' },
    placement: { label: 'Placements', icon: 'placements' }, budget: { label: 'Budgets', icon: 'budget' }, productAd: { label: 'Product ads', icon: 'products' },
    strategy: { label: 'Bid strategy', icon: 'strategy' }, ngram: { label: 'N-gram negatives', icon: 'ngrams' },
  };
  const VIEWS = [
    { sec: 'Analyze' },
    { id: 'overview', label: 'Overview', icon: 'overview' },
    { id: 'actions', label: 'Action Plan', icon: 'actions', badge: true },
    { id: 'campaigns', label: 'Campaigns', icon: 'campaigns' },
    { id: 'terms', label: 'Search Terms', icon: 'terms' },
    { id: 'ngrams', label: 'N-Gram Analysis', icon: 'ngrams' },
    { id: 'placements', label: 'Placements', icon: 'placements' },
    { id: 'products', label: 'Products', icon: 'products' },
    { id: 'trends', label: 'Trends', icon: 'trends' },
    { sec: 'Share' },
    { id: 'report', label: 'Client Report', icon: 'report' },
    { sec: 'Manage', admin: true },
    { id: 'upload', label: 'Upload Data', icon: 'upload', admin: true },
    { id: 'settings', label: 'Settings', icon: 'settings', admin: true },
  ];

  // ------------------------------------------------------------ state
  const S = { me: null, clients: [], client: null, periods: [], period: null, result: null, prev: null, view: 'overview', charts: [], tables: {}, ui: { cat: 'all', prio: 'all', q: '', selOnly: false, termTab: 'all', termCamp: '', termQ: '', ngramN: 2, ngramQ: '' }, upload: {} };
  const isAdmin = () => S.me && S.me.role === 'admin';

  // ------------------------------------------------------------ api
  async function api(method, url, body) {
    const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
    if (r.status === 401) { location.href = '/login'; throw new Error('Signed out'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Request failed (${r.status})`);
    return j;
  }
  function toast(msg, err) {
    const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.innerHTML = (err ? icon('alert') : icon('check')).replace('<svg', '<svg width="16" height="16"') + `<span>${esc(msg)}</span>`;
    $('#toasts').appendChild(t); setTimeout(() => t.remove(), err ? 6000 : 3200);
  }

  // ------------------------------------------------------------ format
  let CUR = 'USD';
  const nf = (o) => new Intl.NumberFormat('en-US', o);
  const money = (n, dp = 2) => (isFinite(n) ? nf({ style: 'currency', currency: CUR, minimumFractionDigits: dp, maximumFractionDigits: dp }).format(n) : '—');
  const moneyK = (n) => (Math.abs(n) >= 10000 ? nf({ style: 'currency', currency: CUR, notation: 'compact', maximumFractionDigits: 1 }).format(n) : money(n, Math.abs(n) >= 1000 ? 0 : 2));
  const moneyTick = (v) => (Math.abs(v) >= 10000 ? moneyK(v) : money(v, 0));
  const int = (n) => nf({ maximumFractionDigits: 0 }).format(n || 0);
  const pct = (x, dp = 1) => (isFinite(x) ? (x * 100).toFixed(dp) + '%' : '—');
  const T = () => (S.result ? S.result.settings.targetAcos / 100 : 0.3);
  function acosHtml(m) {
    if (!m.sales && !m.spend) return '<span class="acos none">—</span>';
    if (!m.sales) return '<span class="tag crit">No sales</span>';
    const t = T(); const c = m.acos <= t ? 'good' : m.acos <= t * 1.3 ? 'warn' : 'bad';
    return `<span class="acos ${c}">${pct(m.acos)}</span>`;
  }
  const fmtDate = (d) => (d ? new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : '');
  const fmtDateY = (d) => (d ? new Date(d + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '');
  const periodLabel = (p) => p.label || (p.start ? `${fmtDate(p.start)} – ${fmtDateY(p.end)}` : new Date(p.uploadedAt).toLocaleDateString());
  const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  // ------------------------------------------------------------ boot
  async function boot() {
    try {
      S.me = await api('GET', '/api/me');
      document.body.classList.toggle('viewer', !isAdmin());
      $$('.admin-only').forEach((el) => el.classList.toggle('hidden', !isAdmin()));
      $('#whoName').textContent = S.me.user; $('#whoRole').textContent = isAdmin() ? 'Administrator' : 'Client (view only)';
      $('#avatar').textContent = (S.me.user || 'P')[0].toUpperCase();
      S.clients = await api('GET', '/api/clients');
      const want = localStorage.getItem('pamz-client');
      await selectClient((S.clients.find((c) => c.id === want) || S.clients[0] || {}).id);
      const hv = location.hash.slice(1); if (VIEWS.some((v) => v.id === hv)) S.view = hv;
      if (!S.clients.length && isAdmin()) S.view = 'upload';
      render();
    } catch (e) { $('#content').innerHTML = `<div class="empty"><h3>Couldn't load the dashboard</h3><p>${esc(e.message)}</p></div>`; }
  }

  function renderClientSelect() {
    $('#clientSel').innerHTML = S.clients.length ? S.clients.map((c) => `<option value="${c.id}" ${S.client && c.id === S.client.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('') : '<option value="">No clients yet</option>';
  }
  async function selectClient(id) {
    S.client = S.clients.find((c) => c.id === id) || null;
    S.periods = []; S.period = null; S.result = null; S.prev = null;
    renderClientSelect();
    if (!S.client) { renderPeriodSelect(); return; }
    localStorage.setItem('pamz-client', S.client.id);
    S.periods = await api('GET', `/api/clients/${S.client.id}/periods`);
    renderPeriodSelect();
    if (S.periods.length) await selectPeriod(S.periods[0].id);
  }
  function renderPeriodSelect() {
    const sel = $('#periodSel');
    sel.innerHTML = S.periods.length ? S.periods.map((p) => `<option value="${p.id}" ${S.period && p.id === S.period.id ? 'selected' : ''}>${esc(periodLabel(p))}</option>`).join('') : '<option>No data yet</option>';
    sel.disabled = !S.periods.length;
  }
  async function selectPeriod(id) {
    S.period = await api('GET', `/api/clients/${S.client.id}/periods/${id}`);
    const idx = S.periods.findIndex((p) => p.id === id);
    S.prev = S.periods[idx + 1] || null;
    await analyzeCurrent();
    renderPeriodSelect();
  }
  async function analyzeCurrent() {
    if (!S.period) { S.result = null; return; }
    const settings = Object.assign({}, E.DEFAULT_SETTINGS, S.client.settings || {});
    let historyST = [];
    if (settings.lookbackPeriods > 1) {
      const idx = S.periods.findIndex((p) => p.id === S.period.id);
      const older = S.periods.slice(idx + 1, idx + settings.lookbackPeriods);
      for (const p of older) { try { const full = await api('GET', `/api/clients/${S.client.id}/periods/${p.id}`); historyST.push(full.st ? full.st.rows : (full.bulk.embeddedST || [])); } catch { /* skip */ } }
    }
    CUR = (S.period.st && S.period.st.currency) || S.client.currency || 'USD';
    try { nf({ style: 'currency', currency: CUR }); } catch { CUR = 'USD'; }
    S.result = E.analyze({ bulk: S.period.bulk, st: S.period.st, historyST, settings });
    const dec = S.period.decisions || {};
    S.result.recs.forEach((r) => { const d = dec[r.key]; if (d) { if (d.s !== undefined) r.selected = d.s; if (d.v !== undefined && d.v !== null) r.proposed = d.v; } });
  }

  let saveT = null;
  function saveDecisions() {
    if (!isAdmin() || !S.period) return;
    clearTimeout(saveT);
    saveT = setTimeout(async () => {
      const dec = {};
      S.result.recs.forEach((r) => {
        const o = {}; if (r.selected !== r.defaultSelected) o.s = r.selected; if (r.proposed !== r.original) o.v = r.proposed;
        if (Object.keys(o).length) dec[r.key] = o;
      });
      S.period.decisions = dec;
      try { await api('PATCH', `/api/clients/${S.client.id}/periods/${S.period.id}`, { decisions: dec }); } catch (e) { toast('Could not save selections: ' + e.message, true); }
    }, 700);
  }

  // ------------------------------------------------------------ chrome
  function renderNav() {
    const n = S.result ? S.result.recs.filter((r) => r.selected && !r.infoOnly).length : 0;
    $('#nav').innerHTML = VIEWS.filter((v) => !v.admin || isAdmin()).map((v) => v.sec ? `<div class="nav-sec">${v.sec}</div>` :
      `<a data-view="${v.id}" class="${S.view === v.id ? 'active' : ''}">${icon(v.icon)}<span>${v.label}</span>${v.badge && n ? `<span class="badge">${n}</span>` : ''}</a>`).join('');
  }
  function setTopbar(title) {
    $('#title').textContent = title;
    $('#crumb').textContent = S.client ? S.client.name + (S.period ? ' · ' + periodLabel(S.period) : '') : 'PrimeAMZ';
    $('#themeBtn').innerHTML = icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon');
    const n = S.result ? S.result.recs.filter((r) => r.selected && !r.infoOnly).length : 0;
    $('#dlTopBtn').innerHTML = `${icon('download')} Bulk file${n ? ` (${n})` : ''}`;
    $('#dlTopBtn').disabled = !S.result || !n;
  }
  function destroyCharts() { S.charts.forEach((c) => c.destroy()); S.charts = []; }

  function render() {
    destroyCharts();
    renderNav();
    const v = VIEWS.find((x) => x.id === S.view) || VIEWS[1];
    setTopbar(v.label);
    if (location.hash.slice(1) !== S.view) history.replaceState(null, '', '#' + S.view);
    const c = $('#content');
    const needsData = !['upload', 'settings'].includes(S.view);
    if (!S.client) { c.innerHTML = emptyState('No client accounts yet', isAdmin() ? 'Create your first client, then upload a bulk file and a search term report.' : 'No client accounts have been set up yet.', isAdmin() ? '<button class="btn primary" data-act="new-client">+ Create client</button>' : ''); return; }
    if (needsData && !S.result) { c.innerHTML = emptyState(`No data for ${esc(S.client.name)} yet`, 'Upload the bulk file and Sponsored Products search term report for this period to see the analysis.', isAdmin() ? `<button class="btn primary" data-view-go="upload">${icon('upload')} Upload data</button>` : ''); return; }
    const fn = { overview: vOverview, actions: vActions, campaigns: vCampaigns, terms: vTerms, ngrams: vNgrams, placements: vPlacements, products: vProducts, trends: vTrends, report: vReport, upload: vUpload, settings: vSettings }[S.view];
    c.innerHTML = fn();
    const post = { overview: pOverview, actions: pActions, campaigns: pCampaigns, terms: pTerms, ngrams: pNgrams, trends: pTrends, report: pReport, upload: pUpload, settings: pSettings, placements: pPlacements, products: pProducts }[S.view];
    if (post) post();
  }
  const emptyState = (h, p, btn) => `<div class="card"><div class="empty"><div class="ic">${icon('upload')}</div><h3>${h}</h3><p>${p}</p>${btn || ''}</div></div>`;

  // ------------------------------------------------------------ generic sortable table
  function table(id, cols, rows, opts = {}) {
    const st = S.tables[id] || (S.tables[id] = { key: opts.sortKey || null, dir: opts.sortDir || -1, page: 0 });
    const pageSize = opts.pageSize || 0;
    let data = rows.slice();
    if (st.key) { const col = cols.find((c) => c.k === st.key); if (col) { const f = col.sv || col.v; data.sort((a, b) => { const x = f(a); const y = f(b); return (typeof x === 'string' ? x.localeCompare(y) : (x - y)) * st.dir; }); } }
    const total = data.length; const pages = pageSize ? Math.max(1, Math.ceil(total / pageSize)) : 1;
    if (st.page >= pages) st.page = pages - 1;
    if (pageSize) data = data.slice(st.page * pageSize, st.page * pageSize + pageSize);
    const th = cols.map((c) => `<th class="${c.n ? 'n' : ''} ${c.v || c.sv ? 'sort' : ''}" data-sort="${c.v || c.sv ? c.k : ''}">${c.label}${st.key === c.k ? `<span class="arr">${st.dir > 0 ? '▲' : '▼'}</span>` : ''}</th>`).join('');
    const body = data.length ? data.map((r, i) => (opts.rowHtml ? opts.rowHtml(r, i) : `<tr>${cols.map((c) => `<td class="${c.n ? 'n' : ''} ${c.cls || ''}">${c.f ? c.f(r) : esc(c.v(r))}</td>`).join('')}</tr>`)).join('') : `<tr><td colspan="${cols.length}" class="muted" style="text-align:center;padding:30px">${opts.empty || 'Nothing to show'}</td></tr>`;
    const foot = opts.foot ? `<tfoot><tr>${opts.foot}</tr></tfoot>` : '';
    const pager = pageSize && total > pageSize ? `<div class="pager">${st.page * pageSize + 1}–${Math.min(total, (st.page + 1) * pageSize)} of ${int(total)} <button class="btn sm" data-page="-1" ${st.page ? '' : 'disabled'}>‹ Prev</button><button class="btn sm" data-page="1" ${st.page < pages - 1 ? '' : 'disabled'}>Next ›</button></div>` : '';
    return `<div class="table-wrap" data-table="${id}" style="${opts.maxH ? `max-height:${opts.maxH}px` : ''}"><table class="t"><thead><tr>${th}</tr></thead><tbody>${body}</tbody>${foot}</table></div>${pager}`;
  }
  document.addEventListener('click', (e) => {
    const th = e.target.closest('th[data-sort]');
    if (th && th.dataset.sort) { const id = th.closest('[data-table]').dataset.table; const st = S.tables[id]; if (st.key === th.dataset.sort) st.dir *= -1; else { st.key = th.dataset.sort; st.dir = -1; } st.page = 0; rerenderView(); return; }
    const pg = e.target.closest('[data-page]');
    if (pg) { const id = pg.parentElement.previousElementSibling.dataset.table; S.tables[id].page += +pg.dataset.page; rerenderView(); }
  });
  function rerenderView() { const y = window.scrollY; render(); window.scrollTo(0, y); }

  // ------------------------------------------------------------ charts
  function chartBase() {
    const grid = cssVar('--grid'); const text = cssVar('--text-2');
    Chart.defaults.font.family = cssVar('--font') || 'system-ui'; Chart.defaults.font.size = 12; Chart.defaults.color = text;
    return {
      responsive: true, maintainAspectRatio: false, animation: { duration: 450 },
      interaction: { mode: 'index', intersect: false },
      plugins: { legend: { display: false }, tooltip: { backgroundColor: cssVar('--side-bg') || '#0b1020', titleColor: '#fff', bodyColor: '#e5e7eb', padding: 10, cornerRadius: 8, boxPadding: 4, usePointStyle: true } },
      scales: { x: { grid: { display: false }, border: { color: cssVar('--axis') }, ticks: { maxRotation: 0, autoSkipPadding: 14 } }, y: { grid: { color: grid }, border: { display: false }, beginAtZero: true, ticks: { padding: 6 } } },
    };
  }
  function mkChart(id, cfg) { const el = document.getElementById(id); if (!el) return; S.charts.push(new Chart(el, cfg)); }
  const lineDs = (label, data, color, extra = {}) => Object.assign({ label, data, borderColor: color, backgroundColor: color, borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, pointHoverBorderWidth: 2, pointHoverBorderColor: cssVar('--surface'), tension: 0.3 }, extra);
  const barDs = (label, data, color, extra = {}) => Object.assign({ label, data, backgroundColor: color, borderRadius: 4, borderSkipped: 'start', maxBarThickness: 22, categoryPercentage: 0.7, barPercentage: 0.9, borderColor: cssVar('--surface'), borderWidth: { right: 2 } }, extra);
  const legend = (items) => `<div class="legend">${items.map(([l, c]) => `<span><i style="background:${c}"></i>${l}</span>`).join('')}</div>`;

  // ------------------------------------------------------------ KPI helpers
  function delta(cur, prev, goodUp) {
    if (prev === undefined || prev === null || !isFinite(prev) || !isFinite(cur) || prev === 0) return '';
    const d = (cur - prev) / Math.abs(prev); if (Math.abs(d) < 0.005) return '<span class="delta flat">0%</span>';
    const cls = goodUp === null ? 'flat' : ((d > 0) === goodUp ? 'good' : 'bad');
    return `<span class="delta ${cls}">${d > 0 ? '▲' : '▼'} ${Math.abs(d * 100).toFixed(0)}%</span>`;
  }
  function kpiTiles(r, prev, compact) {
    const m = r.total; const p = prev && prev.summary ? prev.summary : null; const t = r.settings.targetAcos / 100;
    const acosW = m.sales ? Math.min(100, m.acos / (t * 2) * 100) : 100;
    const acosColor = m.acos <= t ? 'var(--good)' : m.acos <= t * 1.3 ? 'var(--warn)' : 'var(--crit)';
    const tiles = [
      ['Ad spend', moneyK(m.spend), delta(m.spend, p && p.spend, null), 'var(--series-2)'],
      ['Ad sales', moneyK(m.sales), delta(m.sales, p && p.sales, true), 'var(--series-1)'],
      ['ACOS', pct(m.acos), delta(m.acos, p && p.acos, false), null, `<div class="target-bar" title="Target ${r.settings.targetAcos}%"><span style="width:${acosW}%;background:${acosColor}"></span><b style="left:50%"></b></div>`, `target ${r.settings.targetAcos}%`],
      ['ROAS', m.roas.toFixed(2) + '×', delta(m.roas, p && p.roas, true)],
      ['Orders', int(m.orders), delta(m.orders, p && p.orders, true), null, '', `${int(m.units)} units`],
      ['Avg. CPC', money(m.cpc), delta(m.cpc, p && p.cpc, false), null, '', `${int(m.clicks)} clicks`],
      ['CTR', pct(m.ctr, 2), delta(m.ctr, p && p.ctr, true), null, '', `${int(m.impressions)} impr.`],
      ['Conversion rate', pct(m.cvr), delta(m.cvr, p && p.cvr, true), null, '', `AOV ${money(m.aov)}`],
    ];
    return `<div class="kpis">${tiles.slice(0, compact ? 4 : 8).map(([l, v, d, c, extra, foot]) => `<div class="card kpi"><div class="lbl">${c ? `<i style="background:${c}"></i>` : ''}${l}</div><div class="val num">${v}</div><div class="foot">${d}${d && p ? '<span>vs prior period</span>' : ''}${!d && foot ? `<span>${foot}</span>` : (d && foot ? '' : '')}</div>${extra || ''}</div>`).join('')}</div>`;
  }
  function healthCard(r) {
    const s = r.health; const C = 2 * Math.PI * 54; const col = s >= 75 ? 'var(--good)' : s >= 50 ? 'var(--warn)' : 'var(--crit)';
    const lbl = s >= 75 ? 'Healthy' : s >= 50 ? 'Needs attention' : 'At risk';
    return `<div class="card"><div class="card-h"><h3>Account health</h3><span class="spacer"></span><span class="tag ${s >= 75 ? 'good' : s >= 50 ? 'warn' : 'crit'}">${icon(s >= 75 ? 'check' : 'alert')}${lbl}</span></div><div class="card-b"><div class="health">
      <div class="ring"><svg width="132" height="132" viewBox="0 0 132 132"><circle cx="66" cy="66" r="54" fill="none" stroke="var(--surface-3)" stroke-width="12"/><circle cx="66" cy="66" r="54" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C * s / 100} ${C}"/></svg><div class="lab"><div><b class="num">${s}</b><small>of 100</small></div></div></div>
      <div class="hparts">${r.healthParts.map((h) => `<div class="hpart"><div class="row"><span>${h.label}</span><span class="num">${Math.round(h.score * h.weight)}/${h.weight}</span></div><div class="meter"><span style="width:${h.score * 100}%"></span></div></div>`).join('')}</div>
    </div></div></div>`;
  }
  const insightHtml = (i) => `<div class="insight s-${i.kind}"><div class="ic">${icon({ good: 'check', warning: 'alert', critical: 'x', info: 'info' }[i.kind])}</div><div><b>${esc(i.title)}</b><p>${esc(i.text)}</p></div></div>`;
  function savingsOf(recs) { return recs.filter((r) => r.selected && r.impact && r.impact.type === 'savings').reduce((s, r) => s + Math.max(0, r.impact.value || 0), 0); }

  // ------------------------------------------------------------ OVERVIEW
  function vOverview() {
    const r = S.result; const sel = r.recs.filter((x) => x.selected && !x.infoOnly);
    const catCounts = {}; sel.forEach((x) => { catCounts[x.category] = (catCounts[x.category] || 0) + 1; });
    const sdIdle = r.other.filter((o) => o.enabled && o.m.impressions === 0);
    const extraInsights = sdIdle.map((o) => ({ kind: 'warning', title: `${o.type}: ${o.enabled} enabled campaign${o.enabled > 1 ? 's' : ''} with zero impressions`, text: `${o.names.join(', ')} is live but got no impressions this period. Check its bids, targeting and creative approval.` }));
    return `
    <div class="hero">
      <div><h2>${esc(S.client.name)} · ${esc(periodLabel(S.period))}</h2>
        <p>${r.period.days}-day Sponsored Products review. ${int(r.counts.campaigns)} campaigns, ${int(r.counts.terms)} search terms analysed, ${sel.length} recommended changes ready to apply.</p>
        <div class="meta"><span class="pill">Target ACOS ${r.settings.targetAcos}%</span><span class="pill">${r.stSource === 'report' ? 'Search term report included' : r.stSource === 'bulk' ? 'Search terms from bulk file' : 'No search term data'}</span>${S.prev ? `<span class="pill">Compared with ${esc(periodLabel(S.prev))}</span>` : ''}</div></div>
      <div class="spacer"></div>
      <button class="btn" data-view-go="actions">${icon('actions')} Review action plan</button>
    </div>
    <div class="mt">${kpiTiles(r, S.prev)}</div>
    <div class="grid g-main mt">
      <div class="card"><div class="card-h"><h3>Daily performance</h3><span class="sub">from search term report</span><span class="spacer"></span>${legend([['Sales', cssVar('--series-1')], ['Spend', cssVar('--series-2')]])}</div><div class="card-b">${r.daily.length ? '<div class="chart-wrap"><canvas id="chDaily"></canvas></div>' : '<div class="empty small">Upload a search term report with dates to see the daily trend.</div>'}</div></div>
      ${healthCard(r)}
    </div>
    <div class="grid g-main mt">
      <div class="card"><div class="card-h"><h3>Campaign spend vs sales</h3><span class="spacer"></span>${legend([['Sales', cssVar('--series-1')], ['Spend', cssVar('--series-2')]])}</div><div class="card-b"><div class="chart-wrap" style="height:${Math.max(220, r.campaigns.length * 46 + 40)}px"><canvas id="chCamp"></canvas></div></div></div>
      <div class="card"><div class="card-h"><h3>Optimisation queue</h3><span class="sub">selected changes</span><span class="spacer"></span><a data-view-go="actions" style="cursor:pointer;font-weight:600;font-size:12.5px">Open →</a></div><div class="card-b">
        <div class="opt-tiles">${['bid', 'harvest', 'negative', 'placement', 'budget', 'productAd'].map((k) => `<div class="opt-tile" data-go-cat="${k}"><b class="num">${catCounts[k] || 0}</b><span>${CATS[k].label}</span></div>`).join('')}</div>
        <div style="margin-top:14px;padding:14px;border-radius:12px;background:var(--good-soft);color:var(--good-ink)"><div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.05em">Estimated waste cut</div><div style="font-size:24px;font-weight:800" class="num">${money(savingsOf(r.recs), 0)}<span style="font-size:13px;font-weight:600"> / 14 days</span></div><div class="small">Projected from this period's spend on the targets being cut.</div></div>
        ${isAdmin() ? `<button class="btn primary" style="width:100%;justify-content:center;margin-top:12px" data-act="download">${icon('download')} Download bulk file</button>` : ''}
      </div></div>
    </div>
    <div class="grid g-2 mt">
      <div class="card"><div class="card-h"><h3>Key insights</h3></div><div class="card-b"><div class="insights">${extraInsights.concat(r.insights).map(insightHtml).join('')}</div></div></div>
      ${aiCard()}
    </div>`;
  }
  function aiCard() {
    const ai = (S.period && S.period.ai) || {};
    const has = S.me.ai;
    return `<div class="card"><div class="card-h"><h3>${icon('sparkle').replace('<svg', '<svg width="16" height="16" style="color:var(--brand)"')} Executive summary</h3><span class="spacer"></span>${isAdmin() && has ? `<div class="seg"><button data-ai="client">Client summary</button><button data-ai="internal">Strategist review</button></div>` : ''}</div>
      <div class="card-b">${ai.client || ai.internal ? `${ai.client ? `<div class="small muted" style="margin-bottom:6px">AI client summary${ai.clientModel ? ' · ' + esc(ai.clientModel) : ''}</div><div class="ai-box">${esc(ai.client)}</div>` : ''}${ai.internal ? `<div class="small muted" style="margin:${ai.client ? '16px' : '0'} 0 6px">AI strategist review (internal)</div><div class="ai-box">${esc(ai.internal)}</div>` : ''}` :
        `<div class="ai-box">${esc(ruleSummary())}</div>${has ? '' : `<p class="small muted" style="margin-top:12px">${isAdmin() ? 'Add OPENAI_API_KEY in Railway to generate AI-written summaries.' : ''}</p>`}`}</div></div>`;
  }
  function ruleSummary() {
    const r = S.result; const m = r.total; const t = r.settings.targetAcos / 100;
    const sel = r.recs.filter((x) => x.selected && !x.infoOnly);
    const cnt = (c) => sel.filter((x) => x.category === c).length;
    const best = r.campaigns.filter((c) => c.m.orders).sort((a, b) => a.m.acos - b.m.acos)[0];
    const lines = [];
    lines.push(`Over ${r.period.days} days, ${money(m.spend)} in ad spend generated ${money(m.sales)} in sales from ${int(m.orders)} orders: a ${pct(m.acos)} ACOS (${m.roas.toFixed(2)}× ROAS) against a ${r.settings.targetAcos}% target.`);
    if (S.prev && S.prev.summary) { const p = S.prev.summary; lines.push(`Compared with the previous period, sales are ${m.sales >= p.sales ? 'up' : 'down'} ${pct(Math.abs(m.sales - p.sales) / (p.sales || 1), 0)} and ACOS moved from ${pct(p.acos)} to ${pct(m.acos)}.`); }
    if (best) lines.push(`${best.name} is the strongest campaign at ${pct(best.m.acos)} ACOS.`);
    lines.push('');
    lines.push('This cycle we are:');
    if (cnt('bid')) lines.push(`• Adjusting ${cnt('bid')} bids: raising them on profitable targets and lowering them where ACOS is above ${r.settings.targetAcos}%.`);
    if (cnt('harvest')) lines.push(`• Moving ${cnt('harvest')} converting search terms into new manual Exact campaigns, so we control their bids directly.`);
    if (cnt('negative')) lines.push(`• Adding ${cnt('negative')} negative keywords to stop wasted spend and isolate the harvested terms.`);
    if (cnt('placement')) lines.push(`• Rebalancing ${cnt('placement')} placement bid adjustments toward the placements that convert.`);
    if (cnt('budget')) lines.push(`• Updating ${cnt('budget')} campaign budgets.`);
    if (cnt('productAd')) lines.push(`• Pausing ${cnt('productAd')} product ads that are losing money in shared ad groups.`);
    lines.push('');
    lines.push(m.acos > t ? `Expected outcome: lower ACOS next period as wasted spend is cut, with sales held steady by the new Exact campaigns.` : `Expected outcome: more sales at a similar ACOS as budget shifts to the winning targets.`);
    return lines.join('\n');
  }
  function pOverview() {
    const r = S.result; const base = chartBase();
    if (r.daily.length) {
      mkChart('chDaily', { type: 'line', data: { labels: r.daily.map((d) => fmtDate(d.date)), datasets: [lineDs('Sales', r.daily.map((d) => +d.sales.toFixed(2)), cssVar('--series-1')), lineDs('Spend', r.daily.map((d) => +d.spend.toFixed(2)), cssVar('--series-2'))] },
        options: Object.assign(base, { plugins: Object.assign(base.plugins, { tooltip: Object.assign(base.plugins.tooltip, { callbacks: { label: (c) => ` ${c.dataset.label}: ${money(c.parsed.y)}`, afterBody: (items) => { const d = r.daily[items[0].dataIndex]; return [`ACOS: ${d.sales ? pct(d.acos) : '—'}`, `Orders: ${d.orders.toFixed(0)}`]; } } }) }), scales: Object.assign(base.scales, { y: Object.assign(base.scales.y, { ticks: { callback: (v) => moneyTick(v) } }) }) }) });
    }
    const cs = r.campaigns.slice(0, 12); const b2 = chartBase();
    mkChart('chCamp', { type: 'bar', data: { labels: cs.map((c) => c.name.length > 34 ? c.name.slice(0, 33) + '…' : c.name), datasets: [barDs('Sales', cs.map((c) => c.m.sales), cssVar('--series-1')), barDs('Spend', cs.map((c) => c.m.spend), cssVar('--series-2'))] },
      options: Object.assign(b2, { indexAxis: 'y', interaction: { mode: 'index', axis: 'y', intersect: false }, plugins: Object.assign(b2.plugins, { tooltip: Object.assign(b2.plugins.tooltip, { callbacks: { title: (it) => cs[it[0].dataIndex].name, label: (c) => ` ${c.dataset.label}: ${money(c.parsed.x)}`, afterBody: (it) => { const c = cs[it[0].dataIndex]; return [`ACOS: ${c.m.sales ? pct(c.m.acos) : 'no sales'}`, `Orders: ${c.m.orders}`]; } } }) }),
        scales: { x: { grid: { color: cssVar('--grid') }, border: { display: false }, beginAtZero: true, ticks: { callback: (v) => moneyTick(v) } }, y: { grid: { display: false }, border: { color: cssVar('--axis') } } } }) });
    bindAi();
  }
  function bindAi() {
    $$('[data-ai]').forEach((b) => b.addEventListener('click', async () => {
      const mode = b.dataset.ai; const box = b.closest('.card').querySelector('.card-b');
      box.innerHTML = '<div class="ai-box loading"><span class="spin"></span> Writing the summary…</div>';
      try {
        const res = await api('POST', '/api/ai', { mode, context: aiContext() });
        S.period.ai = Object.assign({}, S.period.ai || {}, { [mode]: res.text, [mode + 'Model']: res.model, at: new Date().toISOString() });
        await api('PATCH', `/api/clients/${S.client.id}/periods/${S.period.id}`, { ai: S.period.ai });
        rerenderView();
      } catch (e) { toast(e.message, true); rerenderView(); }
    }));
  }
  function aiContext() {
    const r = S.result; const sm = (m) => ({ spend: +m.spend.toFixed(2), sales: +m.sales.toFixed(2), orders: m.orders, clicks: m.clicks, impressions: m.impressions, acos: m.sales ? +(m.acos * 100).toFixed(1) : null, cpc: +m.cpc.toFixed(2), cvr: +(m.cvr * 100).toFixed(1) });
    return {
      client: S.client.name, period: { start: r.period.start, end: r.period.end, days: r.period.days }, targetAcosPct: r.settings.targetAcos,
      totals: sm(r.total), previousPeriod: S.prev && S.prev.summary ? S.prev.summary : null, healthScore: r.health,
      campaigns: r.campaigns.slice(0, 20).map((c) => ({ name: c.name, type: c.targetingType, budget: c.budget, budgetUtilPct: +(c.util * 100).toFixed(0), strategy: c.strategy, ...sm(c.m), placements: c.placements.map((p) => ({ placement: p.placement, adjPct: p.percentage, ...sm(p.m) })) })),
      products: r.products.map((p) => ({ sku: p.sku, asin: p.asin, ...sm(p.m), aov: +p.m.aov.toFixed(2), breakEvenCpc: +p.breakEvenCpc.toFixed(2) })),
      topConvertingTerms: r.terms.filter((t) => t.m.orders).sort((a, b) => b.m.sales - a.m.sales).slice(0, 15).map((t) => ({ term: t.term, campaign: t.campaignName, ...sm(t.m) })),
      topWastedTerms: r.terms.filter((t) => !t.m.orders).slice(0, 15).map((t) => ({ term: t.term, campaign: t.campaignName, ...sm(t.m) })),
      wastedSpendNoOrders: r.wastedSpend,
      actionPlan: r.recs.filter((x) => x.selected && !x.infoOnly).slice(0, 40).map((x) => ({ type: CATS[x.category].label, campaign: x.campaignName, target: x.target, from: x.current, to: x.proposed, why: x.reason })),
      insights: r.insights.map((i) => i.title + ': ' + i.text),
    };
  }

  // ------------------------------------------------------------ ACTION PLAN
  function filteredRecs() {
    const u = S.ui; const q = u.q.toLowerCase();
    return S.result.recs.filter((r) => (u.cat === 'all' || r.category === u.cat) && (u.prio === 'all' || r.priority === u.prio) && (!u.selOnly || r.selected) && (!q || (r.target + ' ' + r.campaignName + ' ' + r.adGroupName + ' ' + r.reason).toLowerCase().includes(q)));
  }
  function changeCell(r) {
    const editable = isAdmin() && !!r.unit && !r.infoOnly;
    if (!r.unit) {
      return `<div style="max-width:190px;font-size:12.5px">${r.current !== null && r.current !== undefined ? `<span class="from muted" style="text-decoration:line-through">${esc(r.current)}</span> → ` : ''}<b>${esc(r.proposed)}</b></div>`;
    }
    const fmtv = (v) => (r.unit === '$' ? money(+v) : v + '%');
    const d = r.current ? (r.proposed - r.current) / r.current : null;
    return `<span class="chg">${r.current !== null && r.current !== undefined ? `<span class="from num">${fmtv(r.current)}</span> →` : '<span class="muted small">new</span>'} ${editable ? `<input class="num ${r.proposed !== r.original ? 'edited' : ''}" type="number" step="${r.unit === '$' ? '0.01' : '1'}" min="0" value="${r.proposed}" data-edit="${r.id}" aria-label="New value">${r.unit === '%' ? '%' : ''}` : `<b class="num">${fmtv(r.proposed)}</b>`}</span>${d !== null && isFinite(d) && r.current ? ` <span class="pct ${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${(r.unit === '%' ? (r.proposed - r.current) + ' pts' : (d * 100).toFixed(0) + '%')}</span>` : ''}`;
  }
  const prioTag = (p) => `<span class="tag ${p === 'high' ? 'crit' : p === 'medium' ? 'warn' : 'neutral'}">${p === 'high' ? icon('up') : ''}${p[0].toUpperCase() + p.slice(1)}</span>`;
  function vActions() {
    const r = S.result; const all = r.recs;
    const counts = {}; all.forEach((x) => { counts[x.category] = (counts[x.category] || 0) + 1; });
    const list = filteredRecs();
    const admin = isAdmin();
    const cols = [
      admin ? { k: 'sel', label: `<input type="checkbox" class="cb" id="selAllVis" ${list.length && list.every((x) => x.selected) ? 'checked' : ''} aria-label="Select all">` } : null,
      { k: 'prio', label: 'Priority', sv: (x) => ({ high: 3, medium: 2, low: 1 }[x.priority]) },
      { k: 'cat', label: 'Type', sv: (x) => x.category },
      { k: 'camp', label: 'Campaign / ad group', sv: (x) => x.campaignName },
      { k: 'target', label: 'Target & reason', sv: (x) => String(x.target) },
      { k: 'chg', label: 'Change' },
      { k: 'imp', label: 'Impact', n: true, sv: (x) => x.impact.value || 0 },
    ].filter(Boolean);
    const rowHtml = (x) => `<tr class="${x.selected ? '' : 'sel-off'}">
      ${admin ? `<td>${x.infoOnly ? '' : `<input type="checkbox" class="cb" data-sel="${x.id}" ${x.selected ? 'checked' : ''} aria-label="Apply">`}</td>` : ''}
      <td>${prioTag(x.priority)}</td>
      <td><span class="tag brand">${icon(CATS[x.category].icon)}${CATS[x.category].label}</span><div class="small muted" style="margin-top:4px;max-width:150px">${esc(x.action)}</div></td>
      <td class="name"><span class="trunc" style="max-width:200px" title="${esc(x.campaignName)}">${esc(x.campaignName)}</span>${x.adGroupName && x.adGroupName !== x.campaignName ? `<small class="trunc" style="max-width:200px">${esc(x.adGroupName)}</small>` : ''}</td>
      <td class="wrap"><b style="color:var(--text);font-size:13px">${esc(x.target)}</b> <span class="small muted">· ${esc(x.targetType)}</span><div style="margin-top:3px">${esc(x.reason)}</div></td>
      <td>${changeCell(x)}</td>
      <td class="n">${x.impact.type === 'savings' && x.impact.value > 0 ? `<span class="tag good">−${money(x.impact.value, 0)}</span>` : x.impact.type === 'growth' ? '<span class="tag info">Growth</span>' : '<span class="muted">—</span>'}</td></tr>`;
    const sel = all.filter((x) => x.selected && !x.infoOnly);
    return `
    <div class="cat-chips">
      <div class="cat-chip ${S.ui.cat === 'all' ? 'on' : ''}" data-cat="all"><div class="ic">${icon('actions')}</div><div><b class="num">${all.length}</b><span>All recommendations</span></div></div>
      ${Object.keys(CATS).filter((k) => counts[k]).map((k) => `<div class="cat-chip ${S.ui.cat === k ? 'on' : ''}" data-cat="${k}"><div class="ic">${icon(CATS[k].icon)}</div><div><b class="num">${counts[k]}</b><span>${CATS[k].label}</span></div></div>`).join('')}
    </div>
    <div class="toolbar">
      <div class="seg">${['all', 'high', 'medium', 'low'].map((p) => `<button class="${S.ui.prio === p ? 'on' : ''}" data-prio="${p}">${p === 'all' ? 'All priorities' : p[0].toUpperCase() + p.slice(1)}<span class="c">${p === 'all' ? all.length : all.filter((x) => x.priority === p).length}</span></button>`).join('')}</div>
      <div class="search">${icon('terms')}<input class="input" id="recQ" placeholder="Search target, campaign…" value="${esc(S.ui.q)}"></div>
      ${admin ? `<label class="small" style="display:flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" class="cb" id="selOnly" ${S.ui.selOnly ? 'checked' : ''}> Selected only</label>` : ''}
      <span class="spacer"></span>
      ${admin ? `<button class="btn sm" data-act="sel-prio">Reset to recommended</button><button class="btn sm ghost" data-act="sel-none">Clear all</button>` : ''}
    </div>
    <div class="card">${table('recs', cols, list, { rowHtml, empty: 'No recommendations match these filters.' })}</div>
    <div class="sticky-bar">
      <div class="stat"><b class="num">${sel.length}</b><span>changes selected</span></div><div class="sep"></div>
      <div class="stat"><b class="num">${money(savingsOf(all), 0)}</b><span>est. waste cut / 14 days</span></div><div class="sep"></div>
      <div class="stat"><b class="num">${sel.filter((x) => x.category === 'harvest').length}</b><span>new exact keywords</span></div>
      <span class="spacer"></span>
      <button class="btn" data-act="export-plan">${icon('file')} Export plan (.xlsx)</button>
      ${admin ? `<button class="btn" data-act="preview">${icon('eye')} Preview bulk rows</button><button class="btn primary" data-act="download">${icon('download')} Download bulk file</button>` : ''}
    </div>
    <p class="small muted" style="margin-top:14px">Harvested keywords go into one new manual campaign per source ad group (budget ${money(r.settings.harvestBudget, 0)}/day, "Dynamic bids - down only"), advertising the same SKUs. Review the edited values before uploading in Amazon Ads → Bulk operations.</p>`;
  }
  function pActions() {
    $$('[data-cat]').forEach((el) => el.addEventListener('click', () => { S.ui.cat = el.dataset.cat; S.tables.recs && (S.tables.recs.page = 0); rerenderView(); }));
    $$('[data-prio]').forEach((el) => el.addEventListener('click', () => { S.ui.prio = el.dataset.prio; rerenderView(); }));
    const q = $('#recQ'); if (q) q.addEventListener('input', debounce(() => { S.ui.q = q.value; rerenderView(); $('#recQ').focus(); const v = $('#recQ').value; $('#recQ').setSelectionRange(v.length, v.length); }, 250));
    const so = $('#selOnly'); if (so) so.addEventListener('change', () => { S.ui.selOnly = so.checked; rerenderView(); });
    $$('[data-sel]').forEach((el) => el.addEventListener('change', () => { const x = S.result.recs.find((y) => y.id === el.dataset.sel); x.selected = el.checked; saveDecisions(); rerenderView(); }));
    const sa = $('#selAllVis'); if (sa) sa.addEventListener('change', () => { filteredRecs().forEach((x) => { if (!x.infoOnly) x.selected = sa.checked; }); saveDecisions(); rerenderView(); });
    $$('[data-edit]').forEach((el) => el.addEventListener('change', () => {
      const x = S.result.recs.find((y) => y.id === el.dataset.edit); let v = parseFloat(el.value);
      if (!isFinite(v) || v < 0) { el.value = x.proposed; return; }
      if (x.unit === '$') v = Math.round(v * 100) / 100; else v = Math.round(v);
      if (x.field === 'Bid' && (v < 0.02)) { toast('Amazon\'s minimum bid is $0.02', true); el.value = x.proposed; return; }
      x.proposed = v; x.selected = true; saveDecisions(); rerenderView();
    }));
  }
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  // ------------------------------------------------------------ bulk download / preview / exports
  function selectedForBulk() { return S.result.recs.filter((r) => r.selected && !r.infoOnly); }
  function fileSafe(s) { return String(s).replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, ''); }
  async function downloadBulk() {
    const sel = selectedForBulk(); if (!sel.length) { toast('Select at least one change first', true); return; }
    const out = E.buildBulkRows(S.result, sel);
    const wb = E.bulkWorkbook(XLSX, out);
    const name = `PrimeAMZ_Bulk_${fileSafe(S.client.name)}_${(S.result.period.end || new Date().toISOString().slice(0, 10)).replace(/-/g, '')}.xlsx`;
    XLSX.writeFile(wb, name);
    toast(`Downloaded ${out.rows.length} bulk rows. Upload in Amazon Ads → Bulk operations.`);
    try { await api('PATCH', `/api/clients/${S.client.id}/periods/${S.period.id}`, { applied: { at: new Date().toISOString(), rows: out.rows.length, changes: sel.length } }); } catch { /* non-critical */ }
  }
  function previewBulk() {
    const sel = selectedForBulk(); const out = E.buildBulkRows(S.result, sel);
    const show = ['Entity', 'Operation', 'Campaign ID', 'Ad Group ID', 'Keyword ID', 'Product Targeting ID', 'Campaign Name', 'Ad Group Name', 'State', 'Daily Budget', 'SKU', 'Ad Group Default Bid', 'Bid', 'Keyword Text', 'Match Type', 'Bidding Strategy', 'Placement', 'Percentage', 'Product Targeting Expression'].filter((h) => out.headers.includes(h));
    const byE = {}; out.rows.forEach((o) => { const k = `${o.Operation} ${o.Entity}`; byE[k] = (byE[k] || 0) + 1; });
    modal(`Bulk file preview · ${out.rows.length} rows`, `<div class="toolbar">${Object.entries(byE).map(([k, v]) => `<span class="tag brand">${esc(k)}: ${v}</span>`).join('')}</div>
      <div class="table-wrap" style="max-height:56vh;border:1px solid var(--border)"><table class="t"><thead><tr>${show.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${out.rows.map((o) => `<tr>${show.map((h) => `<td class="${['Bid', 'Percentage', 'Daily Budget', 'Ad Group Default Bid'].includes(h) ? 'n' : ''}"><span class="trunc" style="max-width:200px">${esc(o[h])}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="small muted">Sheet "Sponsored Products Campaigns" · all ${out.headers.length} columns of Amazon's bulk template · IDs saved as text. New campaigns use temporary IDs (PAMZ-…), which Amazon replaces on upload.</p>`,
    `<button class="btn" data-close>Close</button><button class="btn primary" data-act="download">${icon('download')} Download .xlsx</button>`);
  }
  function exportPlan() {
    const r = S.result; const wb = XLSX.utils.book_new();
    const m = r.total;
    const summary = [['PrimeAMZ · Sponsored Products review'], ['Client', S.client.name], ['Period', periodLabel(S.period)], ['Target ACOS', r.settings.targetAcos + '%'], [],
      ['Metric', 'Value'], ['Spend', +m.spend.toFixed(2)], ['Sales', +m.sales.toFixed(2)], ['ACOS', m.sales ? +(m.acos * 100).toFixed(2) + '%' : '—'], ['ROAS', +m.roas.toFixed(2)], ['Orders', m.orders], ['Clicks', m.clicks], ['Impressions', m.impressions], ['CPC', +m.cpc.toFixed(2)], ['CTR', +(m.ctr * 100).toFixed(2) + '%'], ['CVR', +(m.cvr * 100).toFixed(2) + '%'], ['Health score', r.health], [],
      ['Insights'], ...r.insights.map((i) => [i.title, i.text])];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summary), 'Summary');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(r.recs.map((x) => ({ Apply: x.selected && !x.infoOnly ? 'Yes' : 'No', Priority: x.priority, Type: CATS[x.category].label, Action: x.action, Campaign: x.campaignName, 'Ad Group': x.adGroupName, Target: x.target, 'Target Type': x.targetType, Current: x.current, Proposed: x.proposed, Unit: x.unit, Reason: x.reason, Impressions: x.m.impressions, Clicks: x.m.clicks, Spend: x.m.spend, Sales: x.m.sales, Orders: x.m.orders, ACOS: x.m.sales ? +(x.m.acos * 100).toFixed(1) : '' }))), 'Action Plan');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(r.campaigns.map((c) => ({ Campaign: c.name, State: c.state, Type: c.targetingType, Strategy: c.strategy, Budget: c.budget, 'Avg Daily Spend': +c.avgDaily.toFixed(2), 'Budget Util %': +(c.util * 100).toFixed(0), Impressions: c.m.impressions, Clicks: c.m.clicks, Spend: c.m.spend, Sales: c.m.sales, Orders: c.m.orders, 'ACOS %': c.m.sales ? +(c.m.acos * 100).toFixed(1) : '', ROAS: +c.m.roas.toFixed(2), 'CTR %': +(c.m.ctr * 100).toFixed(2), 'CVR %': +(c.m.cvr * 100).toFixed(1), CPC: +c.m.cpc.toFixed(2) }))), 'Campaigns');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(termRows(r.terms)), 'Search Terms');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([1, 2, 3].flatMap((n) => r.ngrams[n].slice(0, 300).map((g) => ({ 'N': n, 'N-gram': g.gram, Terms: g.terms, Impressions: g.m.impressions, Clicks: g.m.clicks, Spend: g.m.spend, Sales: g.m.sales, Orders: g.m.orders, 'ACOS %': g.m.sales ? +(g.m.acos * 100).toFixed(1) : '' })))), 'N-grams');
    XLSX.writeFile(wb, `PrimeAMZ_ActionPlan_${fileSafe(S.client.name)}_${(r.period.end || '').replace(/-/g, '')}.xlsx`);
  }
  const termRows = (ts) => ts.map((t) => ({ 'Search Term': t.term, Campaign: t.campaignName, 'Ad Group': t.adGroupName, Targeting: t.targetings.join(', '), Status: t.tag, Impressions: t.m.impressions, Clicks: t.m.clicks, 'CTR %': +(t.m.ctr * 100).toFixed(2), Spend: t.m.spend, Sales: t.m.sales, Orders: t.m.orders, 'ACOS %': t.m.sales ? +(t.m.acos * 100).toFixed(1) : '', 'CVR %': +(t.m.cvr * 100).toFixed(1), CPC: +t.m.cpc.toFixed(2) }));

  // ------------------------------------------------------------ CAMPAIGNS
  function vCampaigns() {
    const r = S.result; S.ui.openCamp = S.ui.openCamp || null;
    const cols = [
      { k: 'name', label: 'Campaign', sv: (c) => c.name },
      { k: 'budget', label: 'Budget', n: true, sv: (c) => c.budget }, { k: 'util', label: 'Budget use', sv: (c) => c.util },
      { k: 'spend', label: 'Spend', n: true, sv: (c) => c.m.spend }, { k: 'sales', label: 'Sales', n: true, sv: (c) => c.m.sales },
      { k: 'acos', label: 'ACOS', n: true, sv: (c) => (c.m.sales ? c.m.acos : 1e9) }, { k: 'roas', label: 'ROAS', n: true, sv: (c) => c.m.roas },
      { k: 'orders', label: 'Orders', n: true, sv: (c) => c.m.orders }, { k: 'ctr', label: 'CTR', n: true, sv: (c) => c.m.ctr },
      { k: 'cvr', label: 'CVR', n: true, sv: (c) => c.m.cvr }, { k: 'cpc', label: 'CPC', n: true, sv: (c) => c.m.cpc }, { k: 'recs', label: 'Actions', n: true, sv: (c) => c.recCount },
    ];
    const rowHtml = (c) => `<tr style="cursor:pointer" data-camp="${c.id}">
      <td class="name"><span class="trunc" style="max-width:250px" title="${esc(c.name)}">${S.ui.openCamp === c.id ? '▾' : '▸'} ${esc(c.name)}</span><small>${c.state !== 'enabled' ? `<span class="tag neutral">${esc(c.state)}</span> ` : ''}${esc(c.targetingType)} · ${esc(c.strategy)}${c.portfolio ? ' · ' + esc(c.portfolio) : ''}</small></td>
      <td class="n">${money(c.budget, 0)}</td>
      <td><div class="util"><div class="meter"><span style="width:${Math.min(100, c.util * 100)}%;background:${c.util >= r.settings.budgetCapUtil / 100 ? 'var(--serious)' : 'var(--series-1)'}"></span></div><small class="num">${pct(c.util, 0)}</small></div>${c.cappedDays ? `<div class="small muted">${c.cappedDays}/${r.period.days} days capped</div>` : ''}</td>
      <td class="n">${money(c.m.spend)}</td><td class="n">${money(c.m.sales)}</td><td class="n">${acosHtml(c.m)}</td><td class="n">${c.m.roas.toFixed(2)}</td>
      <td class="n">${int(c.m.orders)}</td><td class="n">${pct(c.m.ctr, 2)}</td><td class="n">${pct(c.m.cvr)}</td><td class="n">${money(c.m.cpc)}</td>
      <td class="n">${c.recCount ? `<span class="tag brand">${c.recCount}</span>` : '<span class="muted">—</span>'}</td></tr>
      ${S.ui.openCamp === c.id ? `<tr class="expand"><td colspan="12">${campDetail(c)}</td></tr>` : ''}`;
    const m = r.total;
    const foot = `<td>Total · ${r.campaigns.length} campaigns</td><td class="n">${money(r.campaigns.reduce((s, c) => s + (c.state === 'enabled' ? c.budget : 0), 0), 0)}</td><td></td><td class="n">${money(m.spend)}</td><td class="n">${money(m.sales)}</td><td class="n">${acosHtml(m)}</td><td class="n">${m.roas.toFixed(2)}</td><td class="n">${int(m.orders)}</td><td class="n">${pct(m.ctr, 2)}</td><td class="n">${pct(m.cvr)}</td><td class="n">${money(m.cpc)}</td><td class="n">${r.recs.length}</td>`;
    return `<div class="card"><div class="card-h"><h3>Sponsored Products campaigns</h3><span class="sub">Click a campaign to see its targets and placements</span></div><div class="card-b" style="padding:12px 0 0">${table('camps', cols, r.campaigns, { rowHtml, foot, sortKey: 'spend' })}</div></div>
      ${r.other.length ? `<div class="card mt"><div class="card-h"><h3>Other ad types in this bulk file</h3></div><div class="card-b">${table('other', [{ k: 't', label: 'Ad type', v: (o) => o.type }, { k: 'c', label: 'Campaigns', n: true, v: (o) => o.campaigns }, { k: 'e', label: 'Enabled', n: true, v: (o) => o.enabled }, { k: 'i', label: 'Impressions', n: true, f: (o) => int(o.m.impressions) }, { k: 's', label: 'Spend', n: true, f: (o) => money(o.m.spend) }, { k: 'sa', label: 'Sales', n: true, f: (o) => money(o.m.sales) }], r.other)}<p class="small muted">The optimisation rules cover Sponsored Products. Other ad types are shown for reference.</p></div></div>` : ''}`;
  }
  function campDetail(c) {
    const model = S.result._model; const targets = model.targets.filter((t) => t.campaignId === c.id);
    const recByKey = new Map(S.result.recs.filter((x) => x.category === 'bid').map((x) => [x.entityRef, x]));
    return `<div class="grid" style="gap:18px"><div><div class="small" style="font-weight:700;margin-bottom:8px">Targets & keywords</div><table class="t"><thead><tr><th>Target</th><th class="n">Bid</th><th class="n">Clicks</th><th class="n">Spend</th><th class="n">Sales</th><th class="n">ACOS</th><th>Suggested</th></tr></thead><tbody>${targets.map((t) => { const rec = recByKey.get(t); return `<tr><td><b>${esc(t.text)}</b><div class="small muted">${t.kind === 'keyword' ? esc(t.matchType) : 'auto'} · ${esc(t.state)}</div></td><td class="n">${money(t.effBid)}</td><td class="n">${int(t.m.clicks)}</td><td class="n">${money(t.m.spend)}</td><td class="n">${money(t.m.sales)}</td><td class="n">${acosHtml(t.m)}</td><td>${rec ? (rec.unit === '$' ? `<b>${money(rec.proposed)}</b>` : `<b>${esc(rec.proposed)}</b>`) : '<span class="muted">keep</span>'}</td></tr>`; }).join('') || '<tr><td colspan="7" class="muted">No targets</td></tr>'}</tbody></table></div>
      <div><div class="small" style="font-weight:700;margin-bottom:8px">Placements</div><table class="t"><thead><tr><th>Placement</th><th class="n">Adj.</th><th class="n">Clicks</th><th class="n">Spend</th><th class="n">Sales</th><th class="n">ACOS</th></tr></thead><tbody>${c.placements.map((p) => `<tr><td>${esc(p.placement)}</td><td class="n">+${p.percentage}%</td><td class="n">${int(p.m.clicks)}</td><td class="n">${money(p.m.spend)}</td><td class="n">${money(p.m.sales)}</td><td class="n">${acosHtml(p.m)}</td></tr>`).join('')}</tbody></table>
      <div class="small muted" style="margin-top:10px">SKUs: ${c.skus.map(esc).join(', ') || '—'} · ${c.negatives} negatives</div></div></div>`;
  }
  function pCampaigns() { $$('[data-camp]').forEach((tr) => tr.addEventListener('click', () => { S.ui.openCamp = S.ui.openCamp === tr.dataset.camp ? null : tr.dataset.camp; rerenderView(); })); }

  // ------------------------------------------------------------ SEARCH TERMS
  const TERM_TAGS = { Winner: 'good', 'Profitable-ish': 'info', Unprofitable: 'serious', Wasted: 'crit', Watch: 'warn', Learning: 'neutral' };
  function termsFiltered() {
    const u = S.ui; const q = u.termQ.toLowerCase();
    return S.result.terms.filter((t) => {
      if (u.termCamp && t.campaignName !== u.termCamp) return false;
      if (q && !t.term.includes(q)) return false;
      switch (u.termTab) {
        case 'winners': return t.m.orders > 0;
        case 'wasted': return t.m.orders === 0 && t.m.clicks > 0;
        case 'watch': return t.tag === 'Watch' || t.tag === 'Wasted';
        case 'asin': return t.isAsin;
        default: return true;
      }
    });
  }
  function vTerms() {
    const r = S.result; const list = termsFiltered();
    const recMap = new Map(); r.recs.forEach((x) => { if (['harvest', 'negative'].includes(x.category)) recMap.set(`${x.campaignName}|${x.target}|${x.category}`, x); });
    const tabs = [['all', 'All', r.terms.length], ['winners', 'Converting', r.terms.filter((t) => t.m.orders).length], ['wasted', 'Clicks, no orders', r.terms.filter((t) => !t.m.orders && t.m.clicks).length], ['watch', 'Watch list', r.terms.filter((t) => t.tag === 'Watch' || t.tag === 'Wasted').length], ['asin', 'ASINs', r.terms.filter((t) => t.isAsin).length]];
    const cols = [
      { k: 'term', label: 'Search term', sv: (t) => t.term, f: (t) => `<b>${esc(t.term)}</b>${t.isAsin ? ' <span class="tag info">ASIN</span>' : ''}` },
      { k: 'camp', label: 'Campaign', sv: (t) => t.campaignName, f: (t) => `<span class="trunc" style="max-width:220px" title="${esc(t.campaignName)}">${esc(t.campaignName)}</span><small class="muted">${esc(t.targetings.join(', '))}</small>` },
      { k: 'imp', label: 'Impr.', n: true, sv: (t) => t.m.impressions, f: (t) => int(t.m.impressions) },
      { k: 'clk', label: 'Clicks', n: true, sv: (t) => t.m.clicks, f: (t) => int(t.m.clicks) },
      { k: 'ctr', label: 'CTR', n: true, sv: (t) => t.m.ctr, f: (t) => pct(t.m.ctr, 1) },
      { k: 'spend', label: 'Spend', n: true, sv: (t) => t.m.spend, f: (t) => money(t.m.spend) },
      { k: 'sales', label: 'Sales', n: true, sv: (t) => t.m.sales, f: (t) => money(t.m.sales) },
      { k: 'ord', label: 'Orders', n: true, sv: (t) => t.m.orders, f: (t) => int(t.m.orders) },
      { k: 'acos', label: 'ACOS', n: true, sv: (t) => (t.m.sales ? t.m.acos : 1e9), f: (t) => acosHtml(t.m) },
      { k: 'cvr', label: 'CVR', n: true, sv: (t) => t.m.cvr, f: (t) => pct(t.m.cvr, 0) },
      { k: 'tag', label: 'Status', sv: (t) => t.tag, f: (t) => `<span class="tag ${TERM_TAGS[t.tag]}">${t.tag}</span>` },
      { k: 'act', label: 'Planned action', f: (t) => { const h = recMap.get(`${t.campaignName}|${t.term}|harvest`); const n = recMap.get(`${t.campaignName}|${t.term}|negative`); return [h ? `<span class="tag good">${icon('harvest')}Harvest ${money(+h.proposed)}</span>` : '', n && !h ? `<span class="tag crit">${icon('negative')}Negate</span>` : ''].join(' ') || '<span class="muted">—</span>'; } },
    ];
    const tot = E.derive(list.reduce((a, t) => E.addM(a, t.m), E.emptyM()));
    return `<div class="toolbar"><div class="seg">${tabs.map(([k, l, c]) => `<button class="${S.ui.termTab === k ? 'on' : ''}" data-ttab="${k}">${l}<span class="c">${c}</span></button>`).join('')}</div>
      <select class="select" id="termCamp"><option value="">All campaigns</option>${r.campaigns.map((c) => `<option ${S.ui.termCamp === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
      <div class="search">${icon('terms')}<input class="input" id="termQ" placeholder="Filter search terms…" value="${esc(S.ui.termQ)}"></div><span class="spacer"></span>
      <button class="btn sm" data-act="export-terms">${icon('download')} Export CSV</button></div>
      <div class="grid g-4" style="margin-bottom:14px">${[['Terms shown', int(list.length)], ['Spend', money(tot.spend)], ['Sales', money(tot.sales)], ['ACOS', tot.sales ? pct(tot.acos) : '—']].map(([l, v]) => `<div class="card kpi"><div class="lbl">${l}</div><div class="val num" style="font-size:21px">${v}</div></div>`).join('')}</div>
      <div class="card">${table('terms', cols, list, { pageSize: 50, sortKey: 'spend' })}</div>
      ${r.stSource === 'bulk' ? '<p class="small muted">Search terms come from the bulk file\'s "SP Search Term Report" sheet. Upload the separate Search Term report to get daily trends.</p>' : ''}`;
  }
  function pTerms() {
    $$('[data-ttab]').forEach((b) => b.addEventListener('click', () => { S.ui.termTab = b.dataset.ttab; S.tables.terms && (S.tables.terms.page = 0); rerenderView(); }));
    $('#termCamp').addEventListener('change', (e) => { S.ui.termCamp = e.target.value; S.tables.terms && (S.tables.terms.page = 0); rerenderView(); });
    $('#termQ').addEventListener('input', debounce((e) => { S.ui.termQ = e.target.value; S.tables.terms && (S.tables.terms.page = 0); rerenderView(); const el = $('#termQ'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }, 250));
  }

  // ------------------------------------------------------------ N-GRAMS
  function vNgrams() {
    const r = S.result; const n = S.ui.ngramN; const q = S.ui.ngramQ.toLowerCase();
    const cpa = r.total.aov * T();
    const list = r.ngrams[n].filter((g) => !q || g.gram.includes(q));
    const cols = [
      { k: 'g', label: `${n}-word phrase`, sv: (g) => g.gram, f: (g) => `<b>${esc(g.gram)}</b>` },
      { k: 't', label: 'Search terms', n: true, sv: (g) => g.terms, f: (g) => int(g.terms) },
      { k: 'i', label: 'Impr.', n: true, sv: (g) => g.m.impressions, f: (g) => int(g.m.impressions) },
      { k: 'c', label: 'Clicks', n: true, sv: (g) => g.m.clicks, f: (g) => int(g.m.clicks) },
      { k: 's', label: 'Spend', n: true, sv: (g) => g.m.spend, f: (g) => money(g.m.spend) },
      { k: 'sa', label: 'Sales', n: true, sv: (g) => g.m.sales, f: (g) => money(g.m.sales) },
      { k: 'o', label: 'Orders', n: true, sv: (g) => g.m.orders, f: (g) => int(g.m.orders) },
      { k: 'a', label: 'ACOS', n: true, sv: (g) => (g.m.sales ? g.m.acos : 1e9), f: (g) => acosHtml(g.m) },
      { k: 'cv', label: 'CVR', n: true, sv: (g) => g.m.cvr, f: (g) => pct(g.m.cvr, 1) },
      { k: 'f', label: 'Signal', f: (g) => (g.m.orders === 0 && g.m.spend >= cpa ? '<span class="tag crit">Negative candidate</span>' : g.m.orders >= 2 && g.m.acos <= T() ? '<span class="tag good">Strong theme</span>' : '<span class="muted">—</span>') },
    ];
    const waste = r.ngrams[n].filter((g) => g.m.orders === 0).slice(0, 6); const win = r.ngrams[n].filter((g) => g.m.orders > 0).sort((a, b) => a.m.acos - b.m.acos).filter((g) => g.m.orders >= 2).slice(0, 6);
    return `<div class="toolbar"><div class="seg">${[1, 2, 3].map((k) => `<button class="${n === k ? 'on' : ''}" data-ng="${k}">${k}-word</button>`).join('')}</div>
      <div class="search">${icon('terms')}<input class="input" id="ngQ" placeholder="Filter phrases…" value="${esc(S.ui.ngramQ)}"></div></div>
      <div class="grid g-2" style="margin-bottom:16px">
        <div class="card"><div class="card-h"><h3>Top spend with no orders</h3></div><div class="card-b">${waste.map((g) => `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border)"><span><b>${esc(g.gram)}</b> <span class="muted small">${g.terms} terms · ${g.m.clicks} clicks</span></span><span class="num" style="color:var(--crit-ink);font-weight:700">${money(g.m.spend)}</span></div>`).join('') || '<span class="muted">None</span>'}</div></div>
        <div class="card"><div class="card-h"><h3>Best converting themes</h3></div><div class="card-b">${win.map((g) => `<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border)"><span><b>${esc(g.gram)}</b> <span class="muted small">${g.m.orders} orders</span></span><span>${acosHtml(g.m)}</span></div>`).join('') || '<span class="muted">Not enough data yet (needs phrases with 2+ orders)</span>'}</div></div>
      </div>
      <div class="card">${table('ng' + n, cols, list, { pageSize: 50, sortKey: 's' })}</div>
      <p class="small muted">N-grams break every search term into 1, 2 and 3-word phrases and add up their performance. A phrase that spends across many terms without converting is a good negative phrase candidate. These appear as low-priority, unticked items in the Action Plan.</p>`;
  }
  function pNgrams() {
    $$('[data-ng]').forEach((b) => b.addEventListener('click', () => { S.ui.ngramN = +b.dataset.ng; rerenderView(); }));
    $('#ngQ').addEventListener('input', debounce((e) => { S.ui.ngramQ = e.target.value; rerenderView(); const el = $('#ngQ'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }, 250));
  }

  // ------------------------------------------------------------ PLACEMENTS
  function vPlacements() {
    const r = S.result; const agg = {};
    r.campaigns.forEach((c) => c.placements.forEach((p) => { const k = p.placement; if (!agg[k]) agg[k] = E.emptyM(); E.addM(agg[k], p.m); }));
    const rows = Object.entries(agg).map(([k, m]) => ({ k, m: E.derive(m) })).sort((a, b) => b.m.spend - a.m.spend);
    const totSpend = rows.reduce((s, x) => s + x.m.spend, 0) || 1;
    const recMap = new Map(r.recs.filter((x) => x.category === 'placement').map((x) => [`${x.campaignId}|${x.target}`, x]));
    return `<div class="grid g-4">${rows.map((x) => `<div class="card kpi"><div class="lbl">${esc(x.k)}</div><div class="val num" style="font-size:22px">${x.m.sales ? pct(x.m.acos) : '—'} <span class="small muted" style="font-weight:600">ACOS</span></div><div class="foot">${money(x.m.spend)} spend · ${pct(x.m.spend / totSpend, 0)} of total</div><div class="meter" style="margin-top:8px"><span style="width:${x.m.spend / totSpend * 100}%"></span></div><div class="small muted" style="margin-top:8px">CVR ${pct(x.m.cvr)} · CPC ${money(x.m.cpc)} · ${int(x.m.orders)} orders</div></div>`).join('')}</div>
      <div class="card mt"><div class="card-h"><h3>Placement performance by campaign</h3><span class="sub">Bid adjustments raise bids for Top of Search, Rest of Search and Product Pages</span></div><div class="card-b" style="padding:12px 0 0"><div class="table-wrap"><table class="t"><thead><tr><th>Campaign</th><th>Placement</th><th class="n">Current adj.</th><th class="n">Impr.</th><th class="n">Clicks</th><th class="n">Spend</th><th class="n">Sales</th><th class="n">Orders</th><th class="n">ACOS</th><th class="n">CPC</th><th>Suggested</th></tr></thead><tbody>
      ${r.campaigns.map((c) => c.placements.map((p, i) => { const rec = recMap.get(`${c.id}|${p.placement}`); return `<tr>${i === 0 ? `<td class="name" rowspan="${c.placements.length}" style="vertical-align:top"><span class="trunc">${esc(c.name)}</span><small>${esc(c.strategy)}</small></td>` : ''}<td>${esc(p.placement)}</td><td class="n">+${p.percentage}%</td><td class="n">${int(p.m.impressions)}</td><td class="n">${int(p.m.clicks)}</td><td class="n">${money(p.m.spend)}</td><td class="n">${money(p.m.sales)}</td><td class="n">${int(p.m.orders)}</td><td class="n">${acosHtml(p.m)}</td><td class="n">${money(p.m.cpc)}</td><td>${rec ? `<span class="tag ${rec.proposed > rec.current ? 'good' : 'crit'}">${rec.proposed > rec.current ? icon('up') : icon('down')}+${rec.proposed}%</span>` : '<span class="muted">keep</span>'}</td></tr>`; }).join('')).join('')}
      </tbody></table></div></div></div>`;
  }
  function pPlacements() {}

  // ------------------------------------------------------------ PRODUCTS
  function vProducts() {
    const r = S.result;
    const cols = [
      { k: 'sku', label: 'Product', sv: (p) => p.sku, f: (p) => `<b>${esc(p.sku)}</b><div class="small muted">${esc(p.asin)}</div>` },
      { k: 'c', label: 'Campaigns', n: true, sv: (p) => p.campaigns.length, f: (p) => `<span title="${esc(p.campaigns.join('\n'))}">${p.campaigns.length}</span>` },
      { k: 's', label: 'Spend', n: true, sv: (p) => p.m.spend, f: (p) => money(p.m.spend) },
      { k: 'sa', label: 'Sales', n: true, sv: (p) => p.m.sales, f: (p) => money(p.m.sales) },
      { k: 'o', label: 'Orders', n: true, sv: (p) => p.m.orders, f: (p) => int(p.m.orders) },
      { k: 'a', label: 'ACOS', n: true, sv: (p) => (p.m.sales ? p.m.acos : 1e9), f: (p) => acosHtml(p.m) },
      { k: 'cv', label: 'CVR', n: true, sv: (p) => p.m.cvr, f: (p) => pct(p.m.cvr) },
      { k: 'aov', label: 'AOV', n: true, sv: (p) => p.m.aov, f: (p) => (p.m.orders ? money(p.m.aov) : '—') },
      { k: 'cpc', label: 'Avg. CPC', n: true, sv: (p) => p.m.cpc, f: (p) => money(p.m.cpc) },
      { k: 'be', label: 'Max CPC at target', n: true, sv: (p) => p.breakEvenCpc, f: (p) => (p.m.orders ? `<b>${money(p.breakEvenCpc)}</b>` : '—') },
      { k: 'st', label: 'Economics', f: (p) => (!p.m.orders ? (p.m.spend > 0 ? '<span class="tag warn">No orders yet</span>' : '<span class="muted">—</span>') : p.m.cpc > p.breakEvenCpc * 1.2 ? `<span class="tag crit">${icon('alert')}CPC ${money(p.m.cpc - p.breakEvenCpc)} too high</span>` : p.m.cpc < p.breakEvenCpc * 0.8 ? '<span class="tag good">Room to scale</span>' : '<span class="tag info">On target</span>') },
    ];
    return `<div class="card"><div class="card-h"><h3>Advertised products</h3><span class="sub">"Max CPC at target" = AOV × target ACOS × conversion rate: the most a click can cost while staying at ${r.settings.targetAcos}% ACOS.</span></div><div class="card-b" style="padding:12px 0 0">${table('prods', cols, r.products, { sortKey: 's' })}</div></div>
      <div class="card mt"><div class="card-h"><h3>Spend vs sales by product</h3><span class="spacer"></span>${legend([['Sales', cssVar('--series-1')], ['Spend', cssVar('--series-2')]])}</div><div class="card-b"><div class="chart-wrap"><canvas id="chProd"></canvas></div></div></div>`;
  }
  function pProducts() {
    const ps = S.result.products; const b = chartBase();
    mkChart('chProd', { type: 'bar', data: { labels: ps.map((p) => p.sku), datasets: [barDs('Sales', ps.map((p) => p.m.sales), cssVar('--series-1'), { borderWidth: { top: 2 } }), barDs('Spend', ps.map((p) => p.m.spend), cssVar('--series-2'), { borderWidth: { top: 2 } })] },
      options: Object.assign(b, { plugins: Object.assign(b.plugins, { tooltip: Object.assign(b.plugins.tooltip, { callbacks: { label: (c) => ` ${c.dataset.label}: ${money(c.parsed.y)}` } }) }), scales: Object.assign(b.scales, { y: Object.assign(b.scales.y, { ticks: { callback: (v) => moneyTick(v) } }) }) }) });
  }

  // ------------------------------------------------------------ TRENDS
  function vTrends() {
    const ps = S.periods.filter((p) => p.summary).slice().reverse();
    const cols = [
      { k: 'p', label: 'Period', f: (p) => `<b>${esc(periodLabel(p))}</b>${p.id === S.period.id ? ' <span class="tag brand">viewing</span>' : ''}` },
      { k: 's', label: 'Spend', n: true, f: (p) => money(p.summary.spend) }, { k: 'sa', label: 'Sales', n: true, f: (p) => money(p.summary.sales) },
      { k: 'a', label: 'ACOS', n: true, f: (p) => acosHtml(p.summary) }, { k: 'r', label: 'ROAS', n: true, f: (p) => (+p.summary.roas).toFixed(2) },
      { k: 'o', label: 'Orders', n: true, f: (p) => int(p.summary.orders) }, { k: 'c', label: 'CPC', n: true, f: (p) => money(p.summary.cpc) },
      { k: 'cv', label: 'CVR', n: true, f: (p) => pct(p.summary.cvr) }, { k: 'h', label: 'Health', n: true, f: (p) => (p.summary.health !== undefined ? p.summary.health : '—') },
      { k: 'x', label: '', f: (p) => (p.id === S.period.id ? '' : `<button class="btn sm" data-open-period="${p.id}">Open</button>`) },
    ];
    if (ps.length < 2) return `<div class="card"><div class="empty"><div class="ic">${icon('trends')}</div><h3>Trends start with your second upload</h3><p>Upload every 14 days. From the second period on, this page compares spend, sales, ACOS and account health across periods, and the KPI tiles show change against the prior period.</p>${isAdmin() ? `<button class="btn primary" data-view-go="upload">${icon('upload')} Upload next period</button>` : ''}</div></div>
      <div class="card mt">${table('periods', cols, ps.slice().reverse())}</div>`;
    return `<div class="grid g-2"><div class="card"><div class="card-h"><h3>Spend & sales by period</h3><span class="spacer"></span>${legend([['Sales', cssVar('--series-1')], ['Spend', cssVar('--series-2')]])}</div><div class="card-b"><div class="chart-wrap"><canvas id="chTrend1"></canvas></div></div></div>
      <div class="card"><div class="card-h"><h3>ACOS by period</h3><span class="spacer"></span>${legend([['ACOS', cssVar('--series-7')], ['Target', cssVar('--text-3')]])}</div><div class="card-b"><div class="chart-wrap"><canvas id="chTrend2"></canvas></div></div></div></div>
      <div class="grid g-2 mt"><div class="card"><div class="card-h"><h3>Orders by period</h3></div><div class="card-b"><div class="chart-wrap sm"><canvas id="chTrend3"></canvas></div></div></div>
      <div class="card"><div class="card-h"><h3>Account health by period</h3></div><div class="card-b"><div class="chart-wrap sm"><canvas id="chTrend4"></canvas></div></div></div></div>
      <div class="card mt"><div class="card-h"><h3>All periods</h3></div><div class="card-b" style="padding:12px 0 0">${table('periods', cols, ps.slice().reverse())}</div></div>`;
  }
  function pTrends() {
    const ps = S.periods.filter((p) => p.summary).slice().reverse(); if (ps.length < 2) return;
    const labels = ps.map((p) => (p.start ? fmtDate(p.start) + '–' + fmtDate(p.end) : periodLabel(p)));
    const money$ = { callbacks: { label: (c) => ` ${c.dataset.label}: ${money(c.parsed.y)}` } };
    let b = chartBase();
    mkChart('chTrend1', { type: 'bar', data: { labels, datasets: [barDs('Sales', ps.map((p) => p.summary.sales), cssVar('--series-1'), { borderWidth: { top: 2 } }), barDs('Spend', ps.map((p) => p.summary.spend), cssVar('--series-2'), { borderWidth: { top: 2 } })] }, options: Object.assign(b, { plugins: Object.assign(b.plugins, { tooltip: Object.assign(b.plugins.tooltip, money$) }), scales: Object.assign(b.scales, { y: Object.assign(b.scales.y, { ticks: { callback: (v) => moneyTick(v) } }) }) }) });
    b = chartBase(); const t = (S.client.settings && S.client.settings.targetAcos) || E.DEFAULT_SETTINGS.targetAcos;
    mkChart('chTrend2', { type: 'line', data: { labels, datasets: [lineDs('ACOS', ps.map((p) => +(p.summary.acos * 100).toFixed(1)), cssVar('--series-7'), { pointRadius: 4 }), lineDs('Target', ps.map(() => t), cssVar('--text-3'), { borderWidth: 1.5, pointHoverRadius: 0 })] }, options: Object.assign(b, { plugins: Object.assign(b.plugins, { tooltip: Object.assign(b.plugins.tooltip, { callbacks: { label: (c) => ` ${c.dataset.label}: ${c.parsed.y}%` } }) }), scales: Object.assign(b.scales, { y: Object.assign(b.scales.y, { ticks: { callback: (v) => v + '%' } }) }) }) });
    b = chartBase();
    mkChart('chTrend3', { type: 'bar', data: { labels, datasets: [barDs('Orders', ps.map((p) => p.summary.orders), cssVar('--series-1'), { borderWidth: { top: 2 } })] }, options: b });
    b = chartBase();
    mkChart('chTrend4', { type: 'line', data: { labels, datasets: [lineDs('Health', ps.map((p) => p.summary.health), cssVar('--series-3'), { pointRadius: 4 })] }, options: Object.assign(b, { scales: Object.assign(b.scales, { y: Object.assign(b.scales.y, { max: 100 }) }) }) });
  }

  // ------------------------------------------------------------ CLIENT REPORT
  function vReport() {
    const r = S.result; const sel = r.recs.filter((x) => x.selected && !x.infoOnly);
    const cnt = (c) => sel.filter((x) => x.category === c).length;
    const ai = (S.period.ai && S.period.ai.client) || '';
    const top = r.terms.filter((t) => t.m.orders).sort((a, b) => b.m.sales - a.m.sales).slice(0, 8);
    const changes = [
      ['bid', 'Bid optimisations', 'Raised bids on profitable targets and lowered them where ACOS ran above target.'],
      ['harvest', 'New exact-match keywords', 'Converting customer searches moved into dedicated manual campaigns.'],
      ['negative', 'Negative keywords', 'Blocked searches that spent without converting, and isolated the harvested terms.'],
      ['placement', 'Placement adjustments', 'Shifted bid boosts toward the placements that convert.'],
      ['budget', 'Budget changes', 'Funded profitable campaigns that were running out of budget.'],
      ['productAd', 'Product ad changes', 'Paused products losing money in shared ad groups.'],
    ].filter(([k]) => cnt(k));
    return `<div class="toolbar no-print"><span class="muted small">A client-ready summary of this period. Use Print to save it as a PDF.</span><span class="spacer"></span><button class="btn" data-act="export-plan">${icon('file')} Export plan (.xlsx)</button><button class="btn primary" data-act="print">${icon('print')} Print / Save PDF</button></div>
    <div class="report">
      <div class="report-head"><div class="brand-mark" style="width:48px;height:48px;border-radius:13px"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="width:26px;height:26px"><path d="M7 20V5h6.5a4.5 4.5 0 0 1 0 9H7"/><circle cx="17.5" cy="19" r="1.6" fill="#fff" stroke="none"/></svg></div>
        <div style="position:relative;z-index:1"><h2>${esc(S.client.name)}: Advertising Performance Review</h2><p>Sponsored Products · ${esc(periodLabel(S.period))} · Prepared by PrimeAMZ</p></div></div>
      <div class="report-body">
        <h3>Performance at a glance</h3>
        ${kpiTiles(r, S.prev)}
        ${r.daily.length ? `<h3>Daily sales and spend</h3><div style="display:flex;justify-content:flex-end;margin-bottom:6px">${legend([['Sales', cssVar('--series-1')], ['Spend', cssVar('--series-2')]])}</div><div class="chart-wrap sm"><canvas id="chRep"></canvas></div>` : ''}
        <h3>Summary</h3>
        <div class="ai-box">${esc(ai || ruleSummary())}</div>
        <h3>Highlights</h3>
        <div class="insights">${r.insights.slice(0, 5).map(insightHtml).join('')}</div>
        ${changes.length ? `<h3>Optimisations this cycle</h3><div class="change-list">${changes.map(([k, t, d]) => `<div class="change-item"><b class="num" style="color:var(--brand)">${cnt(k)}</b><div><strong>${t}</strong>${d}</div></div>`).join('')}</div>` : ''}
        <h3>Campaign performance</h3>
        <div class="table-wrap" style="border:1px solid var(--border)"><table class="t"><thead><tr><th>Campaign</th><th class="n">Spend</th><th class="n">Sales</th><th class="n">ACOS</th><th class="n">ROAS</th><th class="n">Orders</th></tr></thead><tbody>${r.campaigns.map((c) => `<tr><td class="name">${esc(c.name)}</td><td class="n">${money(c.m.spend)}</td><td class="n">${money(c.m.sales)}</td><td class="n">${acosHtml(c.m)}</td><td class="n">${c.m.roas.toFixed(2)}</td><td class="n">${int(c.m.orders)}</td></tr>`).join('')}</tbody></table></div>
        ${top.length ? `<h3>Top converting customer searches</h3><div class="table-wrap" style="border:1px solid var(--border)"><table class="t"><thead><tr><th>Search term</th><th class="n">Clicks</th><th class="n">Spend</th><th class="n">Sales</th><th class="n">ACOS</th></tr></thead><tbody>${top.map((t) => `<tr><td><b>${esc(t.term)}</b></td><td class="n">${int(t.m.clicks)}</td><td class="n">${money(t.m.spend)}</td><td class="n">${money(t.m.sales)}</td><td class="n">${acosHtml(t.m)}</td></tr>`).join('')}</tbody></table></div>` : ''}
        <p class="small muted" style="margin-top:26px">Report generated ${new Date().toLocaleDateString('en-US', { dateStyle: 'medium' })} · Target ACOS ${r.settings.targetAcos}% · Source: Amazon Ads bulk file and Sponsored Products search term report.</p>
      </div>
    </div>`;
  }
  function pReport() {
    const r = S.result; if (!r.daily.length) return; const b = chartBase(); b.animation = false;
    mkChart('chRep', { type: 'line', data: { labels: r.daily.map((d) => fmtDate(d.date)), datasets: [lineDs('Sales', r.daily.map((d) => +d.sales.toFixed(2)), cssVar('--series-1')), lineDs('Spend', r.daily.map((d) => +d.spend.toFixed(2)), cssVar('--series-2'))] }, options: Object.assign(b, { plugins: Object.assign(b.plugins, { tooltip: Object.assign(b.plugins.tooltip, { callbacks: { label: (c) => ` ${c.dataset.label}: ${money(c.parsed.y)}` } }) }), scales: Object.assign(b.scales, { y: Object.assign(b.scales.y, { ticks: { callback: (v) => moneyTick(v) } }) }) }) });
  }

  // ------------------------------------------------------------ UPLOAD
  function vUpload() {
    if (!S.client) return emptyState('Create a client first', 'Each client account keeps its own upload history and settings.', '<button class="btn primary" data-act="new-client">+ Create client</button>');
    const u = S.upload;
    const zone = (k, title, hint) => { const f = u[k]; return `<label class="drop ${f ? 'done' : ''}" data-drop="${k}"><input type="file" accept=".xlsx,.xls,.csv" data-file="${k}"><div class="ic">${f ? icon('check') : icon('upload')}</div><h4>${f ? esc(f.fileName) : title}</h4><p>${f ? (f.kind === 'bulk' ? `${f.entities.length} rows · ${new Set(f.entities.filter((e) => e.entity === 'Campaign').map((e) => e.campaignId)).size} SP campaigns${f.embeddedST ? ` · ${f.embeddedST.length} search-term rows` : ''}` : `${f.rows.length} rows · ${fmtDateY(f.startDate)} – ${fmtDateY(f.endDate)}`) : hint}</p></label>`; };
    const st = u.st; const lbl = u.label !== undefined ? u.label : (st && st.startDate ? `${fmtDate(st.startDate)} – ${fmtDateY(st.endDate)}` : '');
    return `<div class="grid g-main">
      <div class="card"><div class="card-h"><h3>Upload period data for ${esc(S.client.name)}</h3></div><div class="card-b">
        <div class="grid g-2">${zone('bulk', 'Bulk operations file', 'Amazon Ads → Bulk operations → download (.xlsx). Required.')}${zone('st', 'Search term report', 'Sponsored Products → Search term report (.xlsx or .csv). Recommended.')}</div>
        <div class="form-grid" style="margin-top:18px">
          <div class="field"><label>Period label</label><input class="input" id="upLabel" value="${esc(lbl)}" placeholder="e.g. Dec 1 – Dec 14, 2026"></div>
          <div class="field"><label>Start date</label><input class="input" type="date" id="upStart" value="${esc((st && st.startDate) || u.start || '')}"></div>
          <div class="field"><label>End date</label><input class="input" type="date" id="upEnd" value="${esc((st && st.endDate) || u.end || '')}"></div>
        </div>
        <div style="display:flex;gap:10px;margin-top:18px;align-items:center"><button class="btn primary" id="upGo" ${u.bulk ? '' : 'disabled'}>${icon('sparkle')} Analyze & save period</button>${u.bulk || u.st ? '<button class="btn ghost" id="upReset">Clear</button>' : ''}<span class="small muted" id="upMsg"></span></div>
      </div></div>
      <div class="card"><div class="card-h"><h3>Every 14 days</h3></div><div class="card-b"><ol class="steps">
        <li>In Amazon Ads, go to Bulk operations. Choose the last 14 days, tick "Sponsored Products" and "Search term data", and download.</li>
        <li>Download the Sponsored Products Search term report for the same 14 days (Daily or Summary).</li>
        <li>Drop both files here and press Analyze. Files are read in your browser. Only the parsed data is stored, per client.</li>
        <li>Review the Action Plan, adjust any values, then download the bulk file.</li>
        <li>Upload it in Amazon Ads → Bulk operations → Upload. Check the processing report for errors.</li>
      </ol><p class="small muted" style="margin-top:14px">Files are detected automatically: drop them in either box.</p></div></div>
    </div>`;
  }
  function pUpload() {
    $$('[data-file]').forEach((inp) => inp.addEventListener('change', () => { if (inp.files[0]) readFile(inp.files[0]); }));
    $$('[data-drop]').forEach((z) => {
      z.addEventListener('dragover', (e) => { e.preventDefault(); z.classList.add('over'); });
      z.addEventListener('dragleave', () => z.classList.remove('over'));
      z.addEventListener('drop', (e) => { e.preventDefault(); z.classList.remove('over'); [...e.dataTransfer.files].forEach(readFile); });
    });
    const lab = $('#upLabel'); if (lab) lab.addEventListener('input', () => { S.upload.label = lab.value; });
    ['upStart', 'upEnd'].forEach((id) => { const el = $('#' + id); if (el) el.addEventListener('change', () => { S.upload[id === 'upStart' ? 'start' : 'end'] = el.value; }); });
    const go = $('#upGo'); if (go) go.addEventListener('click', savePeriod);
    const rs = $('#upReset'); if (rs) rs.addEventListener('click', () => { S.upload = {}; rerenderView(); });
  }
  async function readFile(file) {
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array', cellDates: true });
      const parsed = E.parseWorkbook(XLSX, wb, file.name);
      S.upload[parsed.kind] = parsed; delete S.upload.label;
      toast(`${parsed.kind === 'bulk' ? 'Bulk file' : 'Search term report'} detected: ${file.name}`);
      rerenderView();
    } catch (e) { toast(e.message, true); }
  }
  async function savePeriod() {
    const u = S.upload; const btn = $('#upGo'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Analyzing…';
    try {
      const settings = Object.assign({}, E.DEFAULT_SETTINGS, S.client.settings || {});
      const res = E.analyze({ bulk: u.bulk, st: u.st || null, settings });
      const m = res.total;
      const start = $('#upStart').value || (u.st && u.st.startDate) || ''; const end = $('#upEnd').value || (u.st && u.st.endDate) || '';
      const summary = { spend: m.spend, sales: m.sales, orders: m.orders, clicks: m.clicks, impressions: m.impressions, units: m.units, acos: m.acos === Infinity ? 0 : m.acos, roas: m.roas, cpc: m.cpc, ctr: m.ctr, cvr: m.cvr, aov: m.aov, health: res.health, recs: res.recs.length, wasted: res.wastedSpend };
      const p = await api('POST', `/api/clients/${S.client.id}/periods`, { label: $('#upLabel').value.trim(), start, end, files: { bulk: u.bulk.fileName, st: u.st ? u.st.fileName : null }, bulk: u.bulk, st: u.st || null, summary });
      S.upload = {};
      S.periods = await api('GET', `/api/clients/${S.client.id}/periods`);
      await selectPeriod(p.id);
      S.view = 'overview'; toast('Period saved and analysed'); render();
    } catch (e) { toast(e.message, true); btn.disabled = false; btn.innerHTML = `${icon('sparkle')} Analyze & save period`; }
  }

  // ------------------------------------------------------------ SETTINGS
  const SETTING_FIELDS = [
    ['targetAcos', 'Target ACOS', '%', 'The ACOS every rule optimises toward.'],
    ['minBid', 'Minimum bid', '$', 'Bids never go below this.'], ['maxBid', 'Maximum bid', '$', 'Bids never go above this.'],
    ['maxBidUp', 'Max bid increase per cycle', '%', 'Caps each raise, so changes stay gradual.'], ['maxBidDown', 'Max bid decrease per cycle', '%', 'Caps each cut.'],
    ['negMinClicks', 'Negative: minimum clicks', '', 'A search term needs at least this many clicks with no order before it is negated.'],
    ['negCpaMultiple', 'Negative: spend threshold', '× CPA', 'Also needs spend ≥ this × target cost per order (AOV × target ACOS).'],
    ['harvestMinOrders', 'Harvest: minimum orders', '', 'Orders a search term needs before it moves into a manual Exact campaign.'],
    ['harvestMaxAcosMultiple', 'Harvest: max ACOS', '× target', 'Only harvest terms with ACOS at or below this multiple of target.'],
    ['harvestBudget', 'New campaign daily budget', '$', 'Budget for each new harvest campaign.'],
    ['lowImpressions', 'Low-visibility threshold', 'impr.', 'Targets under this many impressions per period get a small bid raise.'],
    ['budgetCapUtil', 'Budget-capped at', '%', 'Average daily spend ÷ budget at or above this counts as budget-capped.'],
    ['placementMaxPct', 'Max placement adjustment', '%', 'Upper limit for placement bid boosts.'],
    ['lookbackPeriods', 'Search-term lookback', 'periods', 'Pool this many 14-day uploads when deciding negatives and harvests (1 = this period only).'],
  ];
  function vSettings() {
    if (!S.client) return emptyState('No client selected', 'Create a client first.', '<button class="btn primary" data-act="new-client">+ Create client</button>');
    const s = Object.assign({}, E.DEFAULT_SETTINGS, S.client.settings || {});
    return `<div class="card"><div class="card-h"><h3>Client</h3></div><div class="card-b"><div class="form-grid">
        <div class="field"><label>Client name</label><input class="input" id="setName" value="${esc(S.client.name)}"></div>
        <div class="field"><label>Brand terms (never negated)</label><input class="input" id="setBrand" value="${esc(s.brandTerms)}" placeholder="flowshot, pickleball flow"><small>Comma-separated. Search terms containing these are never negated.</small></div>
      </div></div></div>
      <div class="card mt"><div class="card-h"><h3>Optimisation rules</h3><span class="sub">Saved per client · applied to every period</span><span class="spacer"></span><button class="btn sm ghost" id="setDefaults">Reset to defaults</button></div><div class="card-b"><div class="form-grid">
        ${SETTING_FIELDS.map(([k, l, unit, help]) => `<div class="field"><label for="set_${k}">${l}</label><div class="with-unit"><input class="input num" type="number" step="any" min="0" id="set_${k}" value="${s[k]}">${unit ? `<span>${unit}</span>` : ''}</div><small>${help}</small></div>`).join('')}
      </div><div style="margin-top:18px;display:flex;gap:10px"><button class="btn primary" id="setSave">Save & re-analyze</button></div></div></div>
      <div class="card mt"><div class="card-h"><h3>Uploaded periods</h3></div><div class="card-b" style="padding:12px 0 0">${table('setPeriods', [
        { k: 'l', label: 'Period', f: (p) => `<b>${esc(periodLabel(p))}</b>` }, { k: 'f', label: 'Files', f: (p) => `<span class="small muted">${esc((p.files && p.files.bulk) || '')}${p.files && p.files.st ? '<br>' + esc(p.files.st) : ''}</span>` },
        { k: 'u', label: 'Uploaded', f: (p) => new Date(p.uploadedAt).toLocaleString() }, { k: 'x', label: '', f: (p) => `<button class="btn sm danger" data-del-period="${p.id}">${icon('trash')} Delete</button>` }], S.periods, { empty: 'No uploads yet' })}</div></div>
      <div class="card mt" style="border-color:var(--crit-soft)"><div class="card-h"><h3>Danger zone</h3></div><div class="card-b"><button class="btn danger" id="delClient">${icon('trash')} Delete client and all its data</button></div></div>`;
  }
  function pSettings() {
    if (!S.client) return;
    $('#setSave').addEventListener('click', async () => {
      const s = Object.assign({}, S.client.settings || {});
      SETTING_FIELDS.forEach(([k]) => { const v = parseFloat($('#set_' + k).value); if (isFinite(v)) s[k] = v; });
      s.lookbackPeriods = Math.max(1, Math.round(s.lookbackPeriods || 1));
      s.brandTerms = $('#setBrand').value;
      try {
        const c = await api('PUT', `/api/clients/${S.client.id}`, { name: $('#setName').value, settings: s });
        Object.assign(S.client, c); renderClientSelect(); await analyzeCurrent(); toast('Settings saved. Analysis updated.'); render();
      } catch (e) { toast(e.message, true); }
    });
    $('#setDefaults').addEventListener('click', () => { SETTING_FIELDS.forEach(([k]) => { $('#set_' + k).value = E.DEFAULT_SETTINGS[k]; }); });
    $$('[data-del-period]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Delete this period and its saved selections? This cannot be undone.')) return;
      await api('DELETE', `/api/clients/${S.client.id}/periods/${b.dataset.delPeriod}`);
      await selectClient(S.client.id); toast('Period deleted'); render();
    }));
    $('#delClient').addEventListener('click', async () => {
      const name = prompt(`Type the client name to confirm deletion: ${S.client.name}`); if (name !== S.client.name) return;
      await api('DELETE', `/api/clients/${S.client.id}`);
      S.clients = S.clients.filter((c) => c.id !== S.client.id); await selectClient(S.clients[0] && S.clients[0].id); S.view = 'overview'; toast('Client deleted'); render();
    });
  }

  // ------------------------------------------------------------ modals
  function modal(title, body, foot, narrow) {
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal ${narrow ? 'narrow' : ''}" role="dialog" aria-modal="true"><div class="modal-h"><h3>${title}</h3><button class="btn ghost sm" data-close aria-label="Close">✕</button></div><div class="modal-b">${body}</div>${foot ? `<div class="modal-f">${foot}</div>` : ''}</div>`;
    bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-close]')) bg.remove(); });
    document.body.appendChild(bg); return bg;
  }
  function newClientModal() {
    const m = modal('New client account', `<div class="field" style="margin-bottom:14px"><label>Client / brand name</label><input class="input" id="ncName" style="width:100%" placeholder="e.g. FlowShot Pickleball" autofocus></div>
      <div class="field"><label>Target ACOS</label><div class="with-unit"><input class="input" id="ncAcos" type="number" value="30" style="width:100%"><span>%</span></div><small>You can change this and every other rule in Settings later.</small></div>`,
    '<button class="btn" data-close>Cancel</button><button class="btn primary" id="ncGo">Create client</button>', true);
    setTimeout(() => $('#ncName').focus(), 30);
    const go = async () => {
      const name = $('#ncName').value.trim(); if (!name) return;
      try {
        const c = await api('POST', '/api/clients', { name, settings: { targetAcos: parseFloat($('#ncAcos').value) || 30 } });
        S.clients.push(c); m.remove(); await selectClient(c.id); S.view = 'upload'; render(); toast(`Client "${name}" created`);
      } catch (e) { toast(e.message, true); }
    };
    $('#ncGo').addEventListener('click', go); $('#ncName').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  }

  // ------------------------------------------------------------ global events
  document.addEventListener('click', (e) => {
    const nav = e.target.closest('[data-view]'); if (nav) { S.view = nav.dataset.view; $('#side').classList.remove('open'); render(); window.scrollTo(0, 0); return; }
    const go = e.target.closest('[data-view-go]'); if (go) { S.view = go.dataset.viewGo; render(); window.scrollTo(0, 0); return; }
    const gc = e.target.closest('[data-go-cat]'); if (gc) { S.ui.cat = gc.dataset.goCat; S.view = 'actions'; render(); window.scrollTo(0, 0); return; }
    const op = e.target.closest('[data-open-period]'); if (op) { selectPeriod(op.dataset.openPeriod).then(() => { S.view = 'overview'; render(); }); return; }
    const a = e.target.closest('[data-act]'); if (!a) return;
    const act = a.dataset.act;
    if (act === 'download') { downloadBulk(); }
    else if (act === 'preview') previewBulk();
    else if (act === 'export-plan') exportPlan();
    else if (act === 'export-terms') { const ws = XLSX.utils.json_to_sheet(termRows(termsFiltered())); const blob = new Blob([XLSX.utils.sheet_to_csv(ws)], { type: 'text/csv' }); const url = URL.createObjectURL(blob); const l = document.createElement('a'); l.href = url; l.download = `search_terms_${fileSafe(S.client.name)}.csv`; l.click(); URL.revokeObjectURL(url); }
    else if (act === 'print') window.print();
    else if (act === 'new-client') newClientModal();
    else if (act === 'sel-prio') { S.result.recs.forEach((r) => { r.selected = r.defaultSelected; }); saveDecisions(); rerenderView(); }
    else if (act === 'sel-none') { S.result.recs.forEach((r) => { r.selected = false; }); saveDecisions(); rerenderView(); }
  });
  $('#clientSel').addEventListener('change', async (e) => { $('#content').innerHTML = '<div class="loading-screen"><span class="spin"></span></div>'; await selectClient(e.target.value); render(); });
  $('#periodSel').addEventListener('change', async (e) => { $('#content').innerHTML = '<div class="loading-screen"><span class="spin"></span></div>'; await selectPeriod(e.target.value); render(); });
  $('#newClientBtn').addEventListener('click', newClientModal);
  $('#uploadSideBtn').addEventListener('click', () => { S.view = 'upload'; render(); });
  $('#dlTopBtn').addEventListener('click', downloadBulk);
  $('#menuBtn').addEventListener('click', () => $('#side').classList.toggle('open'));
  $('#themeBtn').addEventListener('click', () => { const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('pamz-theme', d.dataset.theme); rerenderView(); });
  window.addEventListener('beforeprint', () => S.charts.forEach((c) => c.resize()));

  boot();
})();
