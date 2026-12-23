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
    plus: '<path d="M12 5v14M5 12h14"/>',
    brands: '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    trash: '<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  };
  const icon = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

  const CATS = {
    bid: { label: 'Bid changes', icon: 'bid' }, harvest: { label: 'Keyword harvest', icon: 'harvest' }, negative: { label: 'Negatives', icon: 'negative' },
    placement: { label: 'Placements', icon: 'placements' }, budget: { label: 'Budgets', icon: 'budget' }, productAd: { label: 'Product ads', icon: 'products' },
    strategy: { label: 'Bid strategy', icon: 'strategy' }, ngram: { label: 'N-gram negatives', icon: 'ngrams' },
    create: { label: 'New campaigns', icon: 'plus' },
    sbBid: { label: 'Bid changes', icon: 'bid', of: 'bid' }, sbPause: { label: 'Bid changes', icon: 'bid', of: 'bid' }, sbNegative: { label: 'Negatives', icon: 'negative', of: 'negative' }, sbKeyword: { label: 'Keyword harvest', icon: 'harvest', of: 'harvest' },
  };
  const WINDOWS = [[0, 'Upload period'], [7, 'Last 7 days'], [14, 'Last 14 days'], [30, 'Last 30 days'], [60, 'Last 60 days'], [90, 'Last 90 days'], [-2, 'Custom dates…']];
  const REPORT_LABEL = { sp: 'SP search terms', sb: 'Sponsored Brands', tg: 'Targeting' };
  const typeOf = (kind) => (kind === 'st' ? 'sp' : kind); // parsed file kind → report history type
  const VIEWS = [
    { sec: 'Analyze' },
    { id: 'overview', label: 'Overview', icon: 'overview' },
    { id: 'actions', label: 'Action Plan', icon: 'actions', badge: true },
    { id: 'campaigns', label: 'Campaigns', icon: 'campaigns' },
    { id: 'terms', label: 'Search Terms', icon: 'terms' },
    { id: 'ngrams', label: 'N-Gram Analysis', icon: 'ngrams' },
    { id: 'placements', label: 'Placements', icon: 'placements' },
    { id: 'products', label: 'Products', icon: 'products' },
    { id: 'trends', label: 'Trends & History', icon: 'trends' },
    { sec: 'Share' },
    { id: 'report', label: 'Report', icon: 'report' },
    { sec: 'Manage', admin: true },
    { id: 'upload', label: 'Upload Data', icon: 'upload', admin: true },
    { id: 'settings', label: 'Settings', icon: 'settings', admin: true },
  ];

  // ------------------------------------------------------------ state
  const S = { me: null, clients: [], client: null, periods: [], period: null, result: null, prev: null, prevWin: null, reports: [], repCache: {}, winDays: 0, winNote: '', view: 'overview', charts: [], tables: {}, ui: { cat: 'all', prio: 'all', q: '', selOnly: false, done: 'open', termTab: 'all', termCamp: '', termQ: '', ngramN: 2, ngramQ: '', ad: 'all', planAd: 'all', campTab: 'camps', specs: new Set() }, upload: { mode: 'full', staged: [] } };
  const isAdmin = () => S.me && S.me.role === 'admin';

  // ------------------------------------------------------------ api
  async function api(method, url, body) {
    const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
    if (r.status === 401) { location.href = '/login'; throw new Error('Signed out'); }
    checkBuild(r.headers.get('X-App-Build'));
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || `Request failed (${r.status})`), { status: r.status });
    return j;
  }
  // The dashboard was updated while this page was open: its plan still follows the old rules until it is refreshed.
  const BUILD = (document.querySelector('meta[name="pamz-build"]') || {}).content || '';
  let outdated = false;
  function checkBuild(now) {
    if (outdated || !S.me || !now || !BUILD || now === BUILD) return;
    outdated = true; if (!isAdmin()) return;
    const b = document.createElement('div'); b.className = 'update-bar'; b.setAttribute('role', 'status');
    b.innerHTML = `${icon('info')}<span><b>The dashboard was updated.</b> Refresh to see the new plan.</span><button class="btn sm primary" data-act="refresh">Refresh</button>`;
    const main = $('.main'); main.prepend(b); const fit = () => main.style.setProperty('--bar', `${b.offsetHeight}px`); fit(); window.addEventListener('resize', fit); // the header sticks below it
  }
  async function refreshPage() { await flushDecisions(); if (!unsaved.size) location.reload(); }
  function toast(msg, err) {
    const t = document.createElement('div'); t.className = 'toast' + (err ? ' err' : ''); t.innerHTML = (err ? icon('alert') : icon('check')).replace('<svg', '<svg width="16" height="16"') + `<span>${esc(msg)}</span>`;
    $('#toasts').appendChild(t); setTimeout(() => t.remove(), err ? 6000 : 3200);
  }

  // ------------------------------------------------------------ format
  let CUR = 'USD';
  const nf = (o) => new Intl.NumberFormat('en-US', o);
  const money = (n, dp = 2) => (isFinite(n) ? nf({ style: 'currency', currency: CUR, minimumFractionDigits: dp, maximumFractionDigits: dp }).format(n) : '—');
  const curSymbol = () => nf({ style: 'currency', currency: CUR }).formatToParts(0).find((x) => x.type === 'currency').value;
  /** Currency of the client's account: named by the period's report, else by the latest report in the history. */
  function setCurrency() {
    const latest = S.reports.filter((r) => r.currency).sort((a, b) => b.end.localeCompare(a.end))[0];
    CUR = (S.period && S.period.st && S.period.st.currency) || (latest && latest.currency) || (S.client && S.client.currency) || 'USD';
    try { nf({ style: 'currency', currency: CUR }); } catch { CUR = 'USD'; }
  }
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

  const dataEnd = (p) => String(p.end || p.uploadedAt).slice(0, 10);
  const byData = (list) => list.slice().sort((a, b) => dataEnd(a).localeCompare(dataEnd(b)) || String(a.uploadedAt).localeCompare(String(b.uploadedAt))); // oldest data first

  // ------------------------------------------------------------ boot
  async function boot() {
    try {
      S.me = await api('GET', '/api/me');
      document.body.classList.toggle('viewer', !isAdmin());
      $$('.admin-only').forEach((el) => el.classList.toggle('hidden', !isAdmin()));
      $('#whoName').textContent = S.me.user; $('#whoRole').textContent = isAdmin() ? 'Administrator' : 'View only';
      $('#avatar').textContent = (S.me.user || 'P')[0].toUpperCase();
      S.clients = await api('GET', '/api/clients');
      const want = localStorage.getItem('pamz-client');
      await selectClient((S.clients.find((c) => c.id === want) || S.clients[0] || {}).id);
      let hv = location.hash.slice(1); if (hv === 'brands') { hv = 'campaigns'; S.ui.ad = 'sb'; } if (VIEWS.some((v) => v.id === hv)) S.view = hv;
      if (!S.clients.length && isAdmin()) S.view = 'upload';
      render();
    } catch (e) { $('#content').innerHTML = `<div class="empty"><h3>Couldn't load the dashboard</h3><p>${esc(e.message)}</p></div>`; }
  }

  function renderClientSelect() {
    $('#clientSel').innerHTML = S.clients.length ? S.clients.map((c) => `<option value="${c.id}" ${S.client && c.id === S.client.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('') : '<option value="">No accounts yet</option>';
  }
  const loadChanges = () => api('GET', `/api/clients/${S.client.id}/changes`).catch(() => ({ batches: [], outcomes: {} }));
  async function selectClient(id) {
    await flushDecisions();
    S.client = S.clients.find((c) => c.id === id) || null;
    S.periods = []; S.period = null; S.result = null; S.plan = null; S.prev = null; S.prevWin = null; S.reports = []; S.repCache = {}; S.changes = { batches: [], outcomes: {} };
    if (!S.client || S.upload.clientId !== S.client.id) S.upload = { mode: 'full', staged: [], clientId: S.client && S.client.id };
    renderClientSelect();
    if (!S.client) { renderPeriodSelect(); return; }
    localStorage.setItem('pamz-client', S.client.id);
    S.winDays = +((S.client.settings || {}).analysisDays) || 0;
    S.winRange = (S.client.settings || {}).analysisRange || null;
    if (S.winDays === -1 && !(S.winRange && S.winRange.start && S.winRange.end)) S.winDays = 0;
    [S.periods, S.reports, S.changes] = await Promise.all([api('GET', `/api/clients/${S.client.id}/periods`), api('GET', `/api/clients/${S.client.id}/reports`).catch(() => []), loadChanges()]);
    renderPeriodSelect();
    if (S.periods.length) await selectPeriod(S.periods[0].id);
  }
  function renderPeriodSelect() {
    const sel = $('#periodSel');
    // which upload the plan is written against: named by the day it was uploaded (its data dates are under the page title)
    const day = (p) => new Date(p.uploadedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const name = (p, i) => day(p) + (S.periods.filter((x) => day(x) === day(p)).length > 1 ? ', ' + new Date(p.uploadedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '') + (i ? '' : ' · latest');
    sel.innerHTML = (S.periods.length ? S.periods.map((p, i) => `<option value="${p.id}" ${S.period && p.id === S.period.id ? 'selected' : ''}>${esc(name(p, i))}</option>`).join('') : '<option>No data yet</option>')
      + (isAdmin() && S.client ? '<option value="__new">+ Upload a new bulk file…</option>' : '');
    sel.disabled = !S.periods.length && !isAdmin();
    const w = $('#winSel');
    const opts = S.winDays === -1 && S.winRange ? WINDOWS.slice(0, -1).concat([[-1, `${fmtDate(S.winRange.start)} – ${fmtDateY(S.winRange.end)}`], WINDOWS[WINDOWS.length - 1]]) : WINDOWS;
    w.innerHTML = opts.map(([d, l]) => `<option value="${d}" ${S.winDays === d ? 'selected' : ''}>${l}</option>`).join('');
    w.disabled = !S.periods.length;
  }
  async function selectPeriod(id) {
    await flushDecisions();
    S.period = await api('GET', `/api/clients/${S.client.id}/periods/${id}`);
    // compared with the upload whose data ends before this one's, not simply the one uploaded before it
    const me = S.periods.find((p) => p.id === id); const older = byData(S.periods.filter((p) => p.id !== id && dataEnd(p) < dataEnd(me)));
    S.prev = older[older.length - 1] || null;
    await analyzeCurrent();
    renderPeriodSelect();
  }
  // ------------------------------------------------------------ report history
  const overlaps = (r, a, b) => r.start <= b && r.end >= a;
  /**
   * The reports needed for a date range: those that touch it, plus every report sharing days with a summary
   * report among them. A summary has one total, so the days other reports cover must be taken out of it
   * first, also when those days lie outside the range.
   */
  function reportsFor(types, from, to) {
    const all = S.reports.filter((r) => types.includes(r.type)); const l = all.filter((r) => overlaps(r, from, to));
    for (let i = 0; i < l.length; i++) if (l[i].granularity !== 'daily') all.forEach((r) => { if (!l.includes(r) && overlaps(r, l[i].start, l[i].end)) l.push(r); });
    return l;
  }
  async function loadReports(list) {
    for (const r of list) if (!S.repCache[r.id]) S.repCache[r.id] = (await api('GET', `/api/clients/${S.client.id}/reports/${r.id}`)).rows;
    return list.map((r) => Object.assign({}, r, { rows: S.repCache[r.id] }));
  }
  // Totals for any date range from the stored daily summaries (no row download needed)
  function historyDaily(type, from, to) {
    const metas = reportsFor([type], from, to);
    const mm = (d) => ({ impressions: d.impressions, clicks: d.clicks, spend: d.spend, sales: d.sales, orders: d.orders, units: 0 });
    // summary reports stay one row so that overlapping reports can be subtracted from them (no double counting)
    const pseudo = metas.map((r) => Object.assign({}, r, { rows: r.granularity === 'summary' && r.total ? [{ date: r.start, endDate: r.end, m: mm(r.total) }] : (r.daily || []).map((d) => ({ date: d.date, endDate: d.date, m: mm(d) })) }));
    const c = E.combineReports(pseudo, from, to);
    // a summary report has one total for its whole range: spread it per day for totals, but remember the
    // range (src) so the timeline shows it as one block instead of inventing identical weeks
    c.rows = c.rows.flatMap((r) => { const n = E.daysBetween(r.date, r.endDate || r.date); if (n <= 1) return [r]; const o = []; const src = r.date + '|' + r.endDate; for (let i = 0; i < n; i++) { const m = {}; Object.keys(r.m).forEach((k) => { m[k] = r.m[k] / n; }); o.push({ date: E.addDays(r.date, i), endDate: E.addDays(r.date, i), m, src }); } return o; });
    return c;
  }
  function historyTotals(type, from, to) {
    const c = historyDaily(type, from, to);
    return { m: E.derive(c.rows.reduce((a, r) => E.addM(a, r.m), E.emptyM())), coveredDays: c.coveredDays, days: c.days };
  }
  function historyRange(type) {
    const l = S.reports.filter((r) => !type || r.type === type); if (!l.length) return null;
    return { start: l.map((r) => r.start).sort()[0], end: l.map((r) => r.end).sort().pop() };
  }
  const weekStart = (d) => E.addDays(d, -((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7));
  /**
   * Timeline buckets: one per week where reports have daily rows, and one per summary report range
   * (a summary report has no weekly breakdown, so its weeks are not split out).
   * returns [{key, start, end, days, kind: 'week'|'summary', week, m}]
   */
  function weekly(type) {
    const rg = historyRange(type); if (!rg) return [];
    const map = new Map();
    historyDaily(type, rg.start, rg.end).rows.forEach((r) => {
      const key = r.src ? 'S:' + r.src : 'W:' + weekStart(r.date);
      if (!map.has(key)) map.set(key, { key, kind: r.src ? 'summary' : 'week', start: r.date, end: r.date, dates: new Set(), m: E.emptyM() });
      const b = map.get(key); if (r.date < b.start) b.start = r.date; if (r.date > b.end) b.end = r.date; b.dates.add(r.date); E.addM(b.m, r.m);
    });
    return [...map.values()].map((b) => { E.derive(b.m); b.days = b.dates.size; delete b.dates; b.week = b.kind === 'week' ? b.key.slice(2) : b.start; return b; })
      .sort((a, b) => a.start.localeCompare(b.start));
  }
  const bucketLabel = (b, short) => (b.kind === 'week' ? (short ? fmtDate(b.week) : fmtDateY(b.week)) : `${fmtDate(b.start)} – ${short ? fmtDate(b.end) : fmtDateY(b.end)}`);
  const perWeek = (b) => (b.kind === 'summary' && b.days > 7 ? 7 / b.days : 1); // summary blocks are charted as a weekly average

  /** Dates of an upload: its report's, else the ones entered, else those in the bulk file's name, else the latest search term report's (guess). */
  function periodDates(p) {
    if (p.st && p.st.startDate && p.st.endDate) return { start: p.st.startDate, end: p.st.endDate };
    if (p.start && p.end) return { start: p.start, end: p.end };
    const f = E.fileDates(p.files && p.files.bulk); if (f) return { start: f[0], end: f[1] };
    if (p.end) return { start: E.addDays(p.end, -13), end: p.end };
    const last = S.reports.filter((r) => r.type === 'sp').sort((a, b) => b.end.localeCompare(a.end) || String(b.uploadedAt || '').localeCompare(String(a.uploadedAt || '')))[0];
    return last ? { start: last.start, end: last.end, guess: true } : { start: '', end: '' };
  }
  /** The days behind the bulk file's own numbers: the ones in its name. The report uploaded with it can cover other dates. */
  function bulkDates(p) { const f = E.fileDates(p.files && p.files.bulk); return f ? { start: f[0], end: f[1], named: true } : periodDates(p); }
  const spanOf = (d) => (d.start && d.end ? E.daysBetween(d.start, d.end) : 0);
  const anchorEnd = () => S.period.end || periodDates(S.period).end;
  const winLabel = () => { if (!S.result || S.result.window.mode !== 'window') return ''; const w = S.result.window; return w.custom ? `${fmtDate(w.start)} – ${fmtDateY(w.end)} · ${w.days} days` : `Last ${w.days} days · ${fmtDate(w.start)} – ${fmtDateY(w.end)}`; };
  const winWords = (w) => (w.custom ? `the ${w.days} selected days` : `the last ${w.days} days`);

  /** Settings saved with an earlier version of the rules kept its defaults: let those fall back to the new ones. */
  function rulesV2(s) {
    if (s.rulesVersion >= 3) return s;
    const o = Object.assign({}, s);
    if (!(s.rulesVersion >= 2)) {
      if (o.negMinClicks === 6) delete o.negMinClicks;
      if (o.harvestMinOrders === 1) delete o.harvestMinOrders;
      delete o.negCpaMultiple;
    }
    if (o.maxBidDown === 35) delete o.maxBidDown; // before ACOS went down in steps
    return o;
  }
  const isoDay = (x) => { const d = new Date(x); return isNaN(d) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const latestPeriod = () => S.periods[0] && S.period && S.periods[0].id === S.period.id;
  /** Changes applied in Amazon, as the engine needs them; "before" = already in place when this bulk file was made. */
  function planChanges(until) {
    return S.changes.batches.filter((b) => !until || b.at < until).flatMap((b) => {
      const harvested = new Set(b.items.filter((x) => x.y === 'harvest').map((x) => x.t));
      return b.items.map((x) => Object.assign({}, x, { id: `${b.id}|${x.k}`, p: b.periodId, d: isoDay(b.at || b.doneAt), before: b.periodId !== S.period.id && String(b.at || b.doneAt) < S.period.uploadedAt, iso: x.y === 'negative' && harvested.has(x.t) }));
    }).filter((x) => x.d && x.v !== undefined && x.v !== null);
  }
  /** One plan per bulk file: what to change today. It picks its own dates and never depends on the date menu. */
  async function buildPlan(settings) {
    const p = S.period; const pd = bulkDates(p); const i = S.periods.findIndex((x) => x.id === p.id); const next = i > 0 ? S.periods[i - 1].uploadedAt : ''; const until = next ? isoDay(next) : '';
    const metas = S.reports.filter((r) => !until || r.start <= until); const last = metas.map((r) => r.end).concat(pd.end || []).sort().pop() || '';
    const from = last && E.addDays(last, -(settings.planDays + settings.settleDays + 7));
    const reports = await loadReports(metas.filter((r) => r.end >= from));
    const inp = E.planInputs({ bulk: p.bulk, period: Object.assign({ uploadedAt: p.uploadedAt }, pd), reports, settings, until });
    if (!inp.st && p.st && p.st.rows && !p.st.startDate) inp.st = p.st; // a report without dates can't join the history
    inp.plan.changes = planChanges(next); inp.plan.outcomes = S.changes.outcomes || {};
    const inBulk = !!(p.bulk.embeddedST && p.bulk.embeddedST.length);
    const plan = E.analyze(Object.assign({ bulk: p.bulk, period: pd.guess && inBulk ? null : pd, currency: CUR, settings, custom: p.custom || [] }, inp));
    const fresh = {}; plan.plan.outcomes.forEach((o) => { if (o.final && o.r !== 'notapplied' && !S.changes.outcomes[o.id]) fresh[o.id] = { r: o.r, b: o.b, a: o.a, v: o.v, up: o.up }; });
    if (isAdmin() && Object.keys(fresh).length) { Object.assign(S.changes.outcomes, fresh); api('PUT', `/api/clients/${S.client.id}/outcomes`, { outcomes: fresh }).catch(() => { /* measured again next time */ }); }
    return plan;
  }
  async function analyzeCurrent(viewOnly) {
    await flushDecisions();
    setCurrency();
    if (!S.period) { S.result = null; S.plan = null; return; }
    const settings = Object.assign({}, E.DEFAULT_SETTINGS, rulesV2(S.client.settings || {}));
    const p = S.period; const days = S.winDays; const end = anchorEnd();
    let wStart = ''; let wEnd = ''; let n = 0; const custom = days === -1 && !!S.winRange;
    if (custom) { wStart = S.winRange.start; wEnd = S.winRange.end; n = E.daysBetween(wStart, wEnd); } else if (days > 0 && end) { wEnd = end; wStart = E.addDays(end, -(days - 1)); n = days; }
    let st = p.st || null; let sb = null; let sbKw = null; let win = null; S.prevWin = null; S.winNote = '';
    const pd = periodDates(p); S.addedSt = null; const bulkDays = spanOf(bulkDates(p)) || 14;
    // report and bulk file cover other dates: campaigns take their numbers from the report too, so all pages show the same days
    const apart = !days && p.st && pd.start && !pd.guess && Math.abs(spanOf(pd) - bulkDays) > 2;
    if (apart) { wStart = pd.start; wEnd = pd.end; n = spanOf(pd); }
    let range = [pd.start, pd.end];
    if (wStart) {
      const start = wStart; const end = wEnd; const days = n;
      const c = E.combineReports(await loadReports(reportsFor(['sp'], start, end)), start, end);
      if (c.rows.length) {
        st = { source: 'library', rows: c.rows, startDate: start, endDate: end, currency: p.st && p.st.currency };
        win = { days, start, end, custom: custom || apart, coveredDays: c.coveredDays, reports: c.reports, bulkDays, used: c.used };
        range = [start, end];
        const pr = historyTotals('sp', E.addDays(start, -days), E.addDays(start, -1));
        if (pr.coveredDays >= days * 0.8) S.prevWin = pr;
      } else S.winNote = `No Sponsored Products search term reports cover ${fmtDate(start)} – ${fmtDateY(end)}. Showing the upload period instead. Add past reports under Upload Data → Past reports.`;
    } else if (days > 0) S.winNote = 'This period has no end date, so a rolling window cannot be placed. Showing the upload period.';
    // The bulk file was uploaded without a search term report: use the ones added to the history for its dates
    const inBulk = !!(p.bulk.embeddedST && p.bulk.embeddedST.length);
    if (!st && !inBulk && pd.start) {
      const c = E.combineReports(await loadReports(reportsFor(['sp'], pd.start, pd.end)), pd.start, pd.end);
      if (c.rows.length) { st = { rows: c.rows, startDate: pd.start, endDate: pd.end, currency: CUR, coveredDays: c.coveredDays }; S.addedSt = { coveredDays: c.coveredDays, days: c.days, used: c.used }; }
    }
    if (range[0] && range[1]) {
      const metas = reportsFor(['sb'], range[0], range[1]);
      if (metas.length) { const c = E.combineReports(await loadReports(metas), range[0], range[1]); if (c.rows.length) sb = { rows: c.rows, startDate: range[0], endDate: range[1], coveredDays: c.coveredDays, reports: c.reports }; }
    }
    let tg = null; // Targeting reports: each keyword / target's own history for these dates
    if (range[0] && range[1]) {
      const metas = reportsFor(['tg'], range[0], range[1]);
      if (metas.length) { const c = E.combineReports(await loadReports(metas), range[0], range[1]); if (c.rows.length) tg = { rows: c.rows, startDate: range[0], endDate: range[1], coveredDays: c.coveredDays, reports: c.reports }; }
      // Sponsored Brands keywords: old SB reports and Targeting reports together, each day once
      const kws = await loadReports(reportsFor(['sb', 'tg'], range[0], range[1]));
      if (kws.length) sbKw = E.combineSbKeywords(kws.filter((r) => r.type === 'sb'), kws.filter((r) => r.type === 'tg'), range[0], range[1]);
    }
    S.sbMeta = sb ? { coveredDays: sb.coveredDays, reports: sb.reports, days: E.daysBetween(range[0], range[1]) } : null;
    if (!viewOnly || !S.plan) { S.plan = null; S.plan = await buildPlan(settings); viewOnly = false; }
    S.result = E.analyze({ bulk: p.bulk, st, sb, sbKw, tg, window: win, bulkDays, period: pd.guess && inBulk ? null : pd, currency: CUR, settings, planRecs: S.plan.recs });
    // a summary report has one total per search term for its whole range: shorter dates can only be an estimate
    if (win && isAdmin() && (win.used || []).some((u) => { const m = S.reports.find((x) => x.id === u.id); return m && (u.granularity || m.granularity) === 'summary' && u.days < m.days; })) S.winNote = 'Estimated: a summary report covers more days than these dates, so its totals are split evenly by day. Daily reports give exact numbers.';
    else if (win && win.coveredDays < win.days && isAdmin()) S.winNote = `Reports cover ${win.coveredDays} of these ${win.days} days.`;
    if (viewOnly) return;
    renameKeys();
    const dec = S.period.decisions || {};
    S.result.recs.forEach((r) => { const d = dec[r.key]; if (d) {
      if (d.spec && r.spec) { const b = E.createRow(d.spec); Object.assign(r, { spec: d.spec, target: b.target, targetType: b.targetType, action: b.action, proposed: b.proposed, original: b.proposed, edited: true }); }
      if (d.s !== undefined) r.selected = d.s; if (d.v !== undefined && d.v !== null) r.proposed = d.v; } });
    syncLinked();
    applyDoneMarks(); checkCreates();
  }

  /** Choices and done marks saved before each match type had its own key: move them to the keyword they belong to. */
  function renameKeys() {
    const p = S.period; const done = p.done || {}; const dec = p.decisions || {};
    const saved = S.result.recs.filter((r) => r.oldKey); const batchOf = (d) => d && (p.batches || []).find((x) => x.id === d.b);
    // several match types can sit under one old key: as many as that upload held are done, starting with the one
    // whose value was kept, then the ones that were ticked by default
    const doneNow = new Set();
    new Set(saved.map((r) => r.oldKey)).forEach((k) => {
      const d = done[k]; if (!d) return; const b = batchOf(d); const like = saved.filter((r) => r.oldKey === k);
      const rank = (r) => (d.v === r.proposed ? 2 : 0) + (r.defaultSelected ? 1 : 0); const n = b ? b.keys.filter((x) => x === k).length : 0;
      if (like.some((r) => !r.shared)) like.forEach((r) => doneNow.add(r)); else like.sort((x, y) => rank(y) - rank(x)).filter((r, i) => (n ? i < n && rank(r) : d.v === r.proposed)).forEach((r) => doneNow.add(r));
    });
    saved.forEach((r) => {
      const d = done[r.oldKey]; const own = dec[r.oldKey];
      if (d && doneNow.has(r)) {
        const b = batchOf(d); const i = b ? b.keys.indexOf(r.oldKey) : -1;
        done[r.key] = Object.assign({}, d, { v: r.shared && d.v !== r.proposed ? r.proposed : d.v });
        if (i >= 0) { b.keys[i] = r.key; const it = (b.items || []).find((x) => x.k === r.oldKey); if (it) it.k = r.key; }
        if (!b || !b.keys.includes(r.oldKey)) delete done[r.oldKey];
      }
      // an edited value saved for several match types at once can't be told apart: only the tick is kept
      if (own && !dec[r.key]) { if (!r.shared) dec[r.key] = own; else if (own.s !== undefined) dec[r.key] = { s: own.s }; }
      if (!r.shared) delete dec[r.oldKey];
    });
  }

  // ------------------------------------------------------------ changes already applied in Amazon
  /** Changes marked done for this period are greyed out, unticked and never written to a bulk file again. */
  function applyDoneMarks() {
    const done = (S.period && S.period.done) || {};
    const dec = (S.period && S.period.decisions) || {};
    S.result.recs.forEach((r) => {
      const d = done[r.key];
      if (!d && r.done) { const x = dec[r.key]; r.selected = x && x.s !== undefined ? x.s : r.defaultSelected; } // un-marked: back to its own choice
      r.done = d || null; if (d) r.selected = false;
    });
  }
  const openRecs = () => S.result.recs.filter((r) => !r.done);
  async function saveDone(fields, msg) {
    Object.assign(S.period, fields); renameKeys();
    applyDoneMarks(); rerenderView(); renderNav(); setTopbar($('#title').textContent);
    try { await api('PATCH', `/api/clients/${S.client.id}/periods/${S.period.id}`, fields); if (msg) toast(msg); if (fields.batches) { S.changes = await loadChanges(); await analyzeCurrent(); rerenderView(); } } catch (e) { toast('Could not save: ' + e.message, true); }
  }
  function markBatchDone() {
    const pd = S.period.pending; if (!pd) return;
    const done = Object.assign({}, S.period.done || {});
    pd.items.forEach((it) => { done[it.k] = { at: new Date().toISOString(), v: it.v, b: pd.id }; });
    const batches = (S.period.batches || []).concat([{ id: pd.id, at: pd.at, doneAt: new Date().toISOString(), file: pd.file, n: pd.items.length, keys: pd.items.map((x) => x.k), items: pd.items }]);
    saveDone({ done, batches, pending: null }, `${pd.items.length} change${pd.items.length === 1 ? '' : 's'} marked as done in Amazon`);
  }
  function undoBatch(id) {
    const done = Object.assign({}, S.period.done || {});
    Object.keys(done).forEach((k) => { if (done[k].b === id) delete done[k]; });
    saveDone({ done, batches: (S.period.batches || []).filter((b) => b.id !== id) }, 'Upload un-marked: those changes are open again');
  }
  function undoOne(key) {
    const done = Object.assign({}, S.period.done || {}); const b = done[key] && done[key].b; delete done[key];
    const batches = (S.period.batches || []).map((x) => (x.id === b ? Object.assign({}, x, { keys: x.keys.filter((k) => k !== key), n: x.keys.filter((k) => k !== key).length }) : x)).filter((x) => x.n > 0);
    saveDone({ done, batches }, 'Marked as not done');
  }
  /** After a download: ask to confirm once Amazon has processed the file. Later: the list of applied uploads. */
  function doneBar() {
    if (!isAdmin()) return '';
    const pd = S.period.pending; const batches = S.period.batches || [];
    let out = '';
    if (pd) out += `<div class="pending-bar">${icon('upload')}<span><b>${esc(pd.file)}</b> was downloaded ${new Date(pd.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} with ${pd.items.length} change${pd.items.length === 1 ? '' : 's'}. Once Amazon shows the upload as processed with no errors, mark ${pd.items.length === 1 ? 'it' : 'them'} done.</span><button class="btn sm primary" data-act="mark-done">${icon('check')} Mark ${pd.items.length} as done</button><button class="btn sm ghost" data-act="pending-discard" title="Amazon rejected the file, or it was not uploaded">Not uploaded</button></div>`;
    const link = `<button class="linkish" data-act="applied-history">View full history</button>${resultsLine()}`;
    if (!batches.length && S.periods.length > 1) out += `<div class="done-log">${icon('check')}<span>Applied in Amazon: nothing from this bulk file yet</span>${link}</div>`;
    if (batches.length) out += `<div class="done-log">${icon('check')}<span>Applied in Amazon: ${batches.map((b) => `<span class="done-batch">${new Date(b.doneAt || b.at).toLocaleDateString([], { month: 'short', day: 'numeric' })} · ${b.n} change${b.n === 1 ? '' : 's'}<button class="linkish" data-undo-batch="${b.id}" title="Open these changes again (e.g. if Amazon reported errors)">undo</button></span>`).join('')}</span>${link}</div>`;
    return out;
  }

  const RESULT = { worked: ['good', 'Worked'], worse: ['crit', 'Did worse'], flat: ['neutral', 'No clear change'], early: ['info', 'Too early'], split: ['neutral', 'Needs daily reports'], notapplied: ['warn', 'Not in Amazon'], none: ['neutral', 'No data'] };
  const planOutcomes = () => { const m = new Map(Object.entries(S.changes.outcomes || {})); if (S.plan && S.plan.plan) S.plan.plan.outcomes.forEach((o) => m.set(o.id, o)); return m; };
  /** How the changes applied so far did, in one line. */
  function resultsLine() {
    const n = {}; planOutcomes().forEach((o) => { n[o.r] = (n[o.r] || 0) + 1; });
    const parts = ['worked', 'flat', 'worse', 'early', 'notapplied', 'split'].filter((k) => n[k]).map((k) => `<b class="num">${n[k]}</b> ${RESULT[k][1].toLowerCase().replace('amazon', 'Amazon')}`); if (!parts.length) return '';
    const p = S.plan.plan; const st = p.steps; const set = S.plan.settings; const tuned = p.up !== set.maxBidUp || p.down !== set.maxBidDown;
    return `<span class="done-results" title="Before and after each change, with late sales left out. ${esc(st.nUp ? `Raises: ${st.wUp} of ${st.nUp} worked. ` : '')}${esc(st.nDown ? `Cuts: ${st.wDown} of ${st.nDown} worked.` : '')}">Results: ${parts.join(' · ')}${tuned ? ` · bid steps now up to +${p.up}% / −${p.down}%` : ''}</span>`;
  }
  function resultTag(o, unit) {
    if (!o || !RESULT[o.r]) return ''; const [c, l] = RESULT[o.r]; const side = (x) => (x && x.d ? `${money(x.sales / x.d)} sales and ${money(x.spend / x.d)} spend a day (${x.d} days)` : 'no data');
    const why = o.r === 'notapplied' ? 'The next bulk file still shows the old value: the upload did not reach Amazon, or Amazon rejected this row.' : o.r === 'split' ? 'Summary reports have one total for days before and after this change. Download reports with Time unit: Daily.' : o.b || o.a ? `Before: ${side(o.b)}. After: ${side(o.a)}.` : '';
    return `<span class="tag ${c}" title="${esc(why)}">${l}</span>`;
  }

  /** Everything marked as applied in Amazon for this client, over all its bulk files. */
  async function appliedHistory() {
    const m = modal('Applied in Amazon', '<div class="empty small"><span class="spin"></span></div>', '<button class="btn" data-close>Close</button>');
    let list; try { list = await api('GET', `/api/clients/${S.client.id}/applied`); } catch (e) { $('.modal-b', m).innerHTML = `<p>${esc(e.message)}</p>`; return; }
    const val = (x, v) => (v === null || v === undefined || v === '' ? '' : x.u === '$' ? money(+v) : x.u === '%' ? v + '%' : esc(v));
    const res = planOutcomes();
    const row = (b) => (x) => `<tr><td>${esc((CATS[x.y] || { label: x.y }).label)}${/^sb/.test(x.y) ? ` ${sbTag}` : ''}</td><td class="name"><span class="trunc" style="max-width:230px" title="${esc(x.c)}">${esc(x.c)}</span>${x.g && x.g !== x.c ? `<small class="trunc" style="max-width:230px">${esc(x.g)}</small>` : ''}</td><td class="wrap"><b>${esc(x.t)}</b>${x.tt ? ` <span class="small muted">· ${esc(x.tt)}</span>` : ''}</td><td class="n">${val(x, x.f) ? `<span class="muted">${val(x, x.f)}</span> → ` : ''}<b>${val(x, x.v) || 'applied'}</b></td><td>${resultTag(res.get(`${b.id}|${x.k}`)) || '<span class="muted">—</span>'}</td></tr>`;
    $('.modal-b', m).innerHTML = list.length ? list.map((b, i) => `<details class="hist" ${i ? '' : 'open'}><summary><b>${new Date(b.doneAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</b> · ${b.n} change${b.n === 1 ? '' : 's'} <span class="small muted">· from the bulk file uploaded ${new Date(b.uploadedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span></summary>
      <div class="table-wrap"><table class="t"><thead><tr><th>Type</th><th>Campaign / ad group</th><th>Target</th><th class="n">Change</th><th>Result</th></tr></thead><tbody>${b.items.map(row(b)).join('')}</tbody></table></div></details>`).join('')
      : `<div class="empty"><h3>Nothing marked as done yet</h3><p>Download a bulk file, upload it in Amazon Ads, then press "Mark as done" in the Action Plan. Every upload is then listed here, also after your next bulk file.</p></div>`;
  }

  let saveT = null;
  function saveDecisions() {
    if (!isAdmin() || !S.period) return;
    clearTimeout(saveT);
    saveT = setTimeout(flushDecisions, 700);
  }
  /** Save ticks and edited values that are still waiting, before anything else is shown, downloaded or closed. */
  const unsaved = new Map(); // address -> upload: choices that could not be saved yet (server restarting), sent with the next save
  async function flushDecisions(closing) {
    if (saveT && S.period && S.result) {
      clearTimeout(saveT); saveT = null;
      // Choices made in another date window stay: only what was changed in this one is written over them.
      const dec = Object.assign({}, S.period.decisions);
      S.result.recs.forEach((r) => {
        if (r.done) return;
        const old = dec[r.key] || {}; const has = (x) => x !== undefined && x !== null;
        const ticked = has(old.s) ? old.s : r.defaultSelected; const value = has(old.v) ? old.v : r.original;
        if (r.selected === ticked && r.proposed === value || r.problem) return;
        const o = {}; if (has(old.s) || r.selected !== r.defaultSelected) o.s = r.selected; if (r.proposed !== r.original) o.v = r.proposed; if (old.spec) o.spec = old.spec;
        if (Object.keys(o).length) dec[r.key] = o; else delete dec[r.key];
      });
      S.period.decisions = dec;
      unsaved.set(`/api/clients/${S.client.id}/periods/${S.period.id}`, S.period);
    }
    for (const [url, p] of [...unsaved]) {
      unsaved.delete(url);
      if (closing === true) fetch(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ decisions: p.decisions }), keepalive: true }).catch(() => {});
      else try { await api('PATCH', url, { decisions: p.decisions }); } catch (e) { if (!unsaved.has(url) && !(e.status < 500)) unsaved.set(url, p); toast('Could not save selections: ' + e.message, true); }
    }
  }
  window.addEventListener('pagehide', () => { flushDecisions(true); });

  // ------------------------------------------------------------ chrome
  function renderNav() {
    const n = S.result ? S.result.recs.filter((r) => r.selected && !r.infoOnly && !r.done).length : 0;
    $('#nav').innerHTML = VIEWS.filter((v) => !v.admin || isAdmin()).map((v) => v.sec ? `<div class="nav-sec">${v.sec}</div>` :
      `<a data-view="${v.id}" class="${S.view === v.id ? 'active' : ''}">${icon(v.icon)}<span>${v.label}</span>${v.badge && n ? `<span class="badge">${n}</span>` : ''}</a>`).join('');
  }
  function setTopbar(title) {
    $('#title').textContent = title;
    $('#crumb').textContent = S.client ? S.client.name + (S.period ? ' · ' + (S.view === 'actions' ? 'what to change today' : winLabel() || periodLabel(S.period)) : '') : 'PrimeAMZ';
    $('#themeBtn').innerHTML = icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon');
    const n = S.result ? S.result.recs.filter((r) => r.selected && !r.infoOnly && !r.done).length : 0;
    $('#dlTopBtn').innerHTML = `${icon('download')} Bulk file${n ? ` (${n})` : ''}`;
    $('#dlTopBtn').disabled = !S.result || !n;
  }
  function destroyCharts() { S.charts.forEach((c) => c.destroy()); S.charts = []; }

  function render() {
    destroyCharts();
    renderNav();
    const v = VIEWS.find((x) => x.id === S.view) || VIEWS[1];
    setTopbar(v.label);
    $('#winSel').closest('.tsel').hidden = ['actions', 'upload', 'settings'].includes(S.view); // the plan has its own dates
    if (location.hash.slice(1) !== S.view) history.replaceState(null, '', '#' + S.view);
    const c = $('#content');
    const needsData = !['upload', 'settings', 'trends'].includes(S.view) || (S.view === 'trends' && !S.reports.length);
    if (!S.client) { c.innerHTML = emptyState('No accounts yet', isAdmin() ? 'Create your first account, then upload a bulk file and a search term report.' : 'No accounts have been set up yet.', isAdmin() ? '<button class="btn primary" data-act="new-client">+ Create account</button>' : ''); return; }
    if (needsData && !S.result) { c.innerHTML = emptyState(`No data for ${esc(S.client.name)} yet`, 'Upload the bulk file and Sponsored Products search term report for this period to see the analysis.', isAdmin() ? `<button class="btn primary" data-view-go="upload">${icon('upload')} Upload data</button>` : ''); return; }
    const fn = { overview: vOverview, actions: vActions, campaigns: vCampaigns, terms: vTerms, ngrams: vNgrams, placements: vPlacements, products: vProducts, trends: vTrends, report: vReport, upload: vUpload, settings: vSettings }[S.view];
    c.innerHTML = (S.winNote && needsData && S.result && S.view !== 'actions' ? `<div class="notice">${icon('info')}<span>${esc(S.winNote)}</span></div>` : '') + fn();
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

  // ------------------------------------------------------------ Sponsored Products and Sponsored Brands together
  const AD_TYPES = [['all', 'All ads'], ['sp', 'Sponsored Products'], ['sb', 'Sponsored Brands']];
  const adType = () => (S.result && S.result.sb ? S.ui.ad : 'all'); // the filter only shows when there are two types
  const planAd = () => (S.plan && S.plan.recs.some((x) => x.sb) ? S.ui.planAd : 'all');
  const adSeg = (on, cur, plan) => (on ? `<div class="seg" role="group" aria-label="Ad type">${AD_TYPES.map(([k, l]) => `<button class="${cur === k ? 'on' : ''}" data-${plan ? 'plan-ad' : 'ad'}="${k}">${l}</button>`).join('')}</div>` : '');
  const sbTag = '<span class="tag info" title="Sponsored Brands">SB</span>';
  /** Totals, daily line, campaigns and search terms of the chosen ad type, or of both added up. */
  function adView(type = adType()) {
    const r = S.result; const sb = type !== 'sp' && r.sb; if (!sb) return { type: 'sp', m: r.total, daily: r.daily, campaigns: r.campaigns, terms: r.terms };
    const sp = type === 'all'; const days = new Map();
    if (!sp || r.daily.length) (sp ? r.daily : []).concat(sb.daily).forEach((d) => days.set(d.date, E.addM(days.get(d.date) || E.emptyM(), d)));
    const join = (a, b) => (sp ? a.concat(b) : b.slice()).sort((x, y) => y.m.spend - x.m.spend);
    return { type, m: sp ? E.derive(E.addM(E.addM(E.emptyM(), r.total), sb.total)) : sb.total, daily: [...days.keys()].sort().map((date) => Object.assign({ date }, E.derive(days.get(date)))), campaigns: join(r.campaigns, sb.campaigns), terms: join(r.terms, sb.terms) };
  }
  /** What the plan does with a keyword or target: the plan has its own copy of each, so they are matched by ID or name. */
  function planByTarget() {
    const m = new Map(); S.result.recs.forEach((x) => { if (x.sb && x.kw) m.set(sbKey(x.kw), x); else if (x.category === 'bid' && x.entityRef) m.set('#' + (x.entityRef.keywordId || x.entityRef.targetId), x); });
    return m;
  }
  const sbKey = (k) => [k.campaignName, k.adGroupName, k.keyword, k.matchType].join('|').toLowerCase();
  const planCell = (x) => (!x ? '<span class="muted">keep</span>' : x.done ? '<span class="tag good">Done</span>' : x.unit === '$' ? `<span class="tag ${x.proposed > x.current ? 'good' : 'crit'}">${icon(x.proposed > x.current ? 'up' : 'down')}${money(+x.proposed)}</span>` : `<b>${esc(x.proposed)}</b>`);
  /** Spend and results per ad type, side by side. */
  function adTypeCard(r) {
    if (!r.sb) return ''; const all = adView('all').m; const b = r.sb;
    const row = (type, name, m, n, extra) => `<tr ${type ? `data-ad="${type}" style="cursor:pointer"` : ''}><td><b>${esc(name)}</b><small class="muted">${n} campaign${n === 1 ? '' : 's'}</small></td><td class="n">${money(m.spend)}</td><td>${extra === null ? '' : `<div class="util"><div class="meter"><span style="width:${all.spend ? m.spend / all.spend * 100 : 0}%"></span></div><small class="num">${all.spend ? pct(m.spend / all.spend, 0) : '—'}</small></div>`}</td><td class="n">${money(m.sales)}</td><td class="n">${acosHtml(m)}</td><td class="n">${m.roas.toFixed(2)}</td><td class="n">${int(m.orders)}</td><td class="n">${extra && extra[0] ? pct(extra[0], 0) : '—'}</td><td class="n">${extra && extra[1] ? pct(extra[1]) : '—'}</td></tr>`;
    return `<div class="card mt ad-types"><div class="card-h"><h3>By ad type</h3>${b.scaled ? '<span class="sub">Sponsored Brands summary report split evenly over these dates</span>' : ''}</div><div class="card-b" style="padding:12px 0 0"><div class="table-wrap"><table class="t"><thead><tr><th>Ad type</th><th class="n">Spend</th><th>Share of spend</th><th class="n">Sales</th><th class="n">ACOS</th><th class="n">ROAS</th><th class="n">Orders</th><th class="n" title="Orders from people who had not bought from the brand in the last 12 months">New-to-brand</th><th class="n" title="Share of the top spots in search your ads were shown in">Top of search</th></tr></thead><tbody>
      ${row('sp', 'Sponsored Products', r.total, r.campaigns.length, [])}${row('sb', 'Sponsored Brands', b.total, b.campaigns.length, [b.ntbPct, b.tosIS])}</tbody></table></div></div></div>`;
  }
  /** Both types added up only make sense when their reports cover the same days. */
  function daysDiffer() {
    const r = S.result; if (adType() !== 'all' || !r.sb || !r.daily.length || !r.sb.daily.length) return '';
    const a = new Set(r.daily.map((d) => d.date)); const b = new Set(r.sb.daily.map((d) => d.date)); const both = [...a].filter((d) => b.has(d)).length; const any = a.size + b.size - both;
    return both >= any * 0.8 ? '' : `Sponsored Products has data for ${a.size} days and Sponsored Brands for ${b.size}, but only ${both} are the same. The totals of all ads are not complete until both reports cover the same dates.`;
  }
  /** Why Sponsored Brands is not in these numbers, when the account has it. */
  function sbHint() {
    if (S.result.sb) return ''; const rg = historyRange('sb'); const o = S.result.other.find((x) => /brands/i.test(x.type) && x.enabled); if (!rg && !o) return '';
    return `<p class="small muted">${rg ? `Sponsored Brands reports cover ${fmtDate(rg.start)} – ${fmtDateY(rg.end)}. Pick dates in that range to include them.` : 'This account also has Sponsored Brands campaigns. Add a Targeting report to see and optimise them here.'}</p>`;
  }

  // ------------------------------------------------------------ KPI helpers
  function delta(cur, prev, goodUp) {
    if (prev === undefined || prev === null || !isFinite(prev) || !isFinite(cur) || prev === 0) return '';
    const d = (cur - prev) / Math.abs(prev); if (Math.abs(d) < 0.005) return '<span class="delta flat">0%</span>';
    const cls = goodUp === null ? 'flat' : ((d > 0) === goodUp ? 'good' : 'bad');
    return `<span class="delta ${cls}">${d > 0 ? '▲' : '▼'} ${Math.abs(d * 100).toFixed(0)}%</span>`;
  }
  // what the KPI tiles compare against: the prior window of the same length, or the prior upload period
  function compareBase(type = adType()) {
    const r = S.result; const base = type === 'sb' ? null : compareSp(); if (type === 'sp' || !r.sb || (type === 'all' && !base)) return base;
    // Sponsored Brands: the days before, from the report history
    const win = r.window.mode === 'window'; const n = r.period.start && r.period.end ? E.daysBetween(r.period.start, r.period.end) : 0;
    const [a, b] = win ? [E.addDays(r.window.start, -r.window.days), E.addDays(r.window.start, -1)] : S.prev ? [S.prev.start, S.prev.end] : []; if (!a || !b || !n) return null;
    const h = historyTotals('sb', a, b); if (!h.coveredDays || h.coveredDays < h.days * 0.8) return null;
    const m = E.emptyM(); [base && base.m, h.m].filter(Boolean).forEach((x, i, l) => { const k = !win && i === l.length - 1 ? n / h.days : 1; Object.keys(m).forEach((f) => { m[f] += (x[f] || 0) * k; }); });
    return { m: E.derive(m), label: base ? base.label : win ? `vs prior ${r.window.days} days` : 'vs prior period' };
  }
  function compareSp() {
    const r = S.result;
    if (r.window.mode === 'window') return S.prevWin ? { m: S.prevWin.m, label: `vs prior ${r.window.days} days`, noCtr: true } : null;
    if (!S.prev || !S.prev.summary) return null;
    const n = r.period.start && r.period.end ? E.daysBetween(r.period.start, r.period.end) : 0; const o = S.prev.start && S.prev.end ? E.daysBetween(S.prev.start, S.prev.end) : 0;
    if (!n || !o || n === o) return { m: S.prev.summary, label: 'vs prior period' };
    const m = Object.assign({}, S.prev.summary); ['spend', 'sales', 'orders', 'clicks', 'impressions', 'units'].forEach((k) => { m[k] = (m[k] || 0) * n / o; }); // same number of days
    return { m, label: `vs prior period (per ${n} days)` };
  }
  function kpiTiles(r, base, compact, v = adView()) {
    const m = v.m; const p = base ? base.m : null; const t = r.settings.targetAcos / 100; const mb = r.totalBulk || m; const b = r.sb;
    const winMode = r.window.mode === 'window';
    const acosW = m.sales ? Math.min(100, m.acos / (t * 2) * 100) : 100;
    const acosColor = m.acos <= t ? 'var(--good)' : m.acos <= t * 1.3 ? 'var(--warn)' : 'var(--crit)';
    const tiles = [
      ['Ad spend', moneyK(m.spend), delta(m.spend, p && p.spend, null), 'var(--series-2)'],
      ['Ad sales', moneyK(m.sales), delta(m.sales, p && p.sales, true), 'var(--series-1)'],
      ['ACOS', m.sales ? pct(m.acos) : '—', delta(m.acos, p && p.acos, false), null, `<div class="target-bar" title="Target ${r.settings.targetAcos}%"><span style="width:${acosW}%;background:${acosColor}"></span><b style="left:50%"></b></div>`, `target ${r.settings.targetAcos}%`],
      ['ROAS', m.roas.toFixed(2) + 'x', delta(m.roas, p && p.roas, true)],
      ['Orders', int(m.orders), delta(m.orders, p && p.orders, true), null, '', `${int(m.units)} units`],
      ['Avg. CPC', money(m.cpc), delta(m.cpc, p && p.cpc, false), null, '', `${int(m.clicks)} clicks`],
      v.type === 'sb' ? ['New-to-brand', b.ntbPct ? pct(b.ntbPct, 0) : '—', '', null, '', b.ntbPct ? `${int(b.ntbOrders)} orders · ${moneyK(b.ntbSales)}` : 'of orders'] : v.type === 'all' ? ['Sponsored Brands', m.spend ? pct(b.total.spend / m.spend, 0) : '—', '', null, '', 'of ad spend']
        : ['CTR', pct(mb.ctr, 2), winMode ? '' : delta(mb.ctr, p && p.ctr, true), null, '', winMode ? `bulk file · ${int(mb.impressions)} impr.` : `${int(mb.impressions)} impr.`],
      v.type === 'sb' ? ['Top of search', b.tosIS ? pct(b.tosIS) : '—', '', null, '', `share · ${int(m.impressions)} impr.`] : ['Conversion rate', pct(m.cvr), delta(m.cvr, p && p.cvr, true), null, '', `AOV ${money(m.aov)}`],
    ];
    return `<div class="kpis">${tiles.slice(0, compact ? 4 : 8).map(([l, v, d, c, extra, foot]) => `<div class="card kpi"><div class="lbl">${c ? `<i style="background:${c}"></i>` : ''}${l}</div><div class="val num">${v}</div><div class="foot">${d}${d && p ? `<span>${esc(base.label)}</span>` : ''}${!d && foot ? `<span>${foot}</span>` : ''}</div>${extra || ''}</div>`).join('')}</div>`;
  }
  function healthCard(r) {
    const s = r.health; const C = 2 * Math.PI * 54; const col = s >= 75 ? 'var(--good)' : s >= 50 ? 'var(--warn)' : 'var(--crit)';
    const lbl = s >= 75 ? 'Healthy' : s >= 50 ? 'Needs attention' : 'At risk';
    return `<div class="card"><div class="card-h"><h3>Account health</h3>${r.sb ? '<span class="sub" title="Based on Sponsored Products">SP</span>' : ''}<span class="spacer"></span><span class="tag ${s >= 75 ? 'good' : s >= 50 ? 'warn' : 'crit'}">${icon(s >= 75 ? 'check' : 'alert')}${lbl}</span></div><div class="card-b"><div class="health">
      <div class="ring"><svg width="132" height="132" viewBox="0 0 132 132"><circle cx="66" cy="66" r="54" fill="none" stroke="var(--surface-3)" stroke-width="12"/><circle cx="66" cy="66" r="54" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C * s / 100} ${C}"/></svg><div class="lab"><div><b class="num">${s}</b><small>of 100</small></div></div></div>
      <div class="hparts">${r.healthParts.map((h) => `<div class="hpart"><div class="row"><span>${h.label}</span><span class="num">${Math.round(h.score * h.weight)}/${h.weight}</span></div><div class="meter"><span style="width:${h.score * 100}%"></span></div></div>`).join('')}</div>
    </div></div></div>`;
  }
  const INSIGHTS_SHOWN = 4;
  function insightsCard(list) {
    const more = list.length - INSIGHTS_SHOWN; const all = S.ui.allInsights || more < 2; // one extra card is not worth a button
    return `<div class="card"><div class="card-h"><h3>Key insights</h3>${more >= 2 ? `<span class="sub">${list.length}</span>` : ''}</div><div class="card-b"><div class="insights">${(all ? list : list.slice(0, INSIGHTS_SHOWN)).map(insightHtml).join('')}</div>${more >= 2 ? `<button class="btn sm" style="width:100%;justify-content:center;margin-top:12px" data-act="more-insights" aria-expanded="${all}">${all ? 'Show less' : `View ${more} more`}</button>` : ''}</div></div>`;
  }
  /** AI text: safe HTML with the bold words, headings and bullets the models write as markdown. */
  /**
   * A summary as spaced blocks: headings, paragraphs, bullets and numbered points (title, evidence, action).
   * Takes the AI's markdown as well as the rule-based text; everything is escaped.
   */
  function aiHtml(t) {
    const inline = (s) => esc(s).replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>');
    const bare = (s) => s.replace(/\*\*/g, '').replace(/[.:]\s*$/, '');
    const isItem = (l) => /^\s*(?:[-*•]|\*{0,2}\d{1,2}[.)]\*{0,2})\s+\S/.test(l || '');
    const lines = String(t || '').split(/\r?\n/); const out = []; let point = null; let gap = false;
    const para = (to, s) => s.split(/\s+(?=\*\*(?:recommended )?action\b[^*]{0,12}\*\*)/i).forEach((x) => to.push({ t: /^\*\*(?:recommended )?action\b/i.test(x) ? 'act' : 'p', s: x }));
    lines.forEach((raw, i) => {
      let s = raw.trim(); if (!s) { gap = true; return; }
      if (/^([-*_])\1{2,}$/.test(s)) { point = null; gap = true; return; }
      const indent = raw.length - raw.trimStart().length; const h = /^#{1,6}\s+/.test(s); if (h) s = s.replace(/^#{1,6}\s+/, '');
      const num = s.match(/^(?:[-*•]\s+)?(\*\*)?(\d{1,2})[.)](\*\*)?\s+(.*)$/);
      const inside = point && !h && (indent >= 2 || !gap); // belongs to the numbered point above it
      gap = false;
      if (num && !(inside && indent >= 2)) {
        point = { t: 'pt', n: num[2], kids: [] }; out.push(point);
        const text = (num[1] && !num[3] ? '**' : '') + num[4];
        const m = text.match(/^\*\*([^*]+)\*\*\s*([:–—-]?)\s*(.*)$/);
        if (h || (m && (!m[3] || m[2] || /[.:!?]\s*$/.test(m[1])))) { point.kids.push({ t: 'h', s: bare(m && !h ? m[1] : text) }); if (m && !h && m[3]) para(point.kids, m[3]); } else para(point.kids, text);
        return;
      }
      const to = inside ? point.kids : out; if (!inside) point = null;
      const li = s.match(/^[-*•]\s+(.*)$/);
      if (li && !/^\*\*(?:recommended )?action\b/i.test(li[1])) { const last = to[to.length - 1]; if (last && last.t === 'ul') last.items.push(li[1]); else to.push({ t: 'ul', items: [li[1]] }); return; }
      if (li) { para(to, li[1]); return; }
      const next = lines.slice(i + 1).find((x) => x.trim());
      if (h || /^\*\*[^*]+\*\*:?$/.test(s) || (s.length <= 48 && !/[.!?]$/.test(s) && isItem(next))) { to.push({ t: 'h', s: bare(s) }); return; }
      para(to, s);
    });
    const html = (l) => l.map((b) => (b.t === 'pt' ? `<div class="ai-point"><span class="n">${b.n}</span><div>${html(b.kids)}</div></div>`
      : b.t === 'h' ? `<h4>${esc(b.s)}</h4>` : b.t === 'ul' ? `<ul>${b.items.map((x) => `<li>${inline(x)}</li>`).join('')}</ul>` : `<p${b.t === 'act' ? ' class="act"' : ''}>${inline(b.s)}</p>`)).join('');
    return html(out);
  }
  const insightHtml = (i) => `<div class="insight s-${i.kind}"><div class="ic">${icon({ good: 'check', warning: 'alert', critical: 'x', info: 'info' }[i.kind])}</div><div><b>${esc(i.title)}</b><p>${esc(i.text)}</p></div></div>`;
  function savingsOf(recs) { return recs.filter((r) => r.selected && r.impact && r.impact.type === 'savings').reduce((s, r) => s + Math.max(0, r.impact.value || 0), 0); }

  // ------------------------------------------------------------ OVERVIEW
  function vOverview() {
    const r = S.result; const v = adView(); const top = topCampaigns(v); const sel = r.recs.filter((x) => x.selected && !x.infoOnly);
    const catCounts = {}; sel.forEach((x) => { const k = viewCat(x); catCounts[k] = (catCounts[k] || 0) + 1; });
    const sdIdle = r.other.filter((o) => o.enabled && o.m.impressions === 0);
    const extraInsights = sdIdle.map((o) => ({ kind: 'warning', title: `${o.type}: ${o.enabled} enabled campaign${o.enabled > 1 ? 's' : ''} with zero impressions`, text: `${o.names.join(', ')} is live but got no impressions this period. Check its bids, targeting and creative approval.` }));
    return `
    <div class="hero">
      <div><h2>${esc(S.client.name)} · ${esc(winLabel() || periodLabel(S.period))}</h2>
        <p>${r.period.days}-day ${r.sb ? 'Sponsored Products and Sponsored Brands' : 'Sponsored Products'} review. ${int(r.counts.campaigns + (r.sb ? r.sb.campaigns.length : 0))} campaigns, ${int(r.counts.terms + (r.sb ? r.sb.terms.length : 0))} search terms analysed, ${sel.length} recommended changes ready to apply.</p>
        <div class="meta"><span class="pill">Target ACOS ${r.settings.targetAcos}%</span>${sourcePills(r)}${compareBase() ? `<span class="pill">Compared ${esc(compareBase().label.replace(/^vs /, 'with '))}</span>` : ''}</div></div>
      <div class="spacer"></div>
      <button class="btn" data-view-go="actions">${icon('actions')} Review action plan</button>
    </div>
    ${r.sb ? `<div class="toolbar mt" style="margin-bottom:0">${adSeg(true, adType())}</div>` : ''}
    ${daysDiffer() ? `<div class="notice mt" style="margin-bottom:0">${icon('info')}<span>${daysDiffer()}</span></div>` : ''}
    <div class="mt">${kpiTiles(r, compareBase())}</div>
    <div class="grid g-main mt">
      <div class="card"><div class="card-h"><h3>Daily performance</h3><span class="sub">${r.window.mode === 'window' ? `from ${r.window.reports} search term report${r.window.reports > 1 ? 's' : ''}` : 'from search term report'}</span><span class="spacer"></span>${legend([['Sales', cssVar('--series-1')], ['Spend', cssVar('--series-2')]])}</div><div class="card-b">${v.daily.length ? '<div class="chart-wrap"><canvas id="chDaily"></canvas></div>' : '<div class="empty small">Upload a search term report with dates to see the daily trend.</div>'}</div></div>
      ${healthCard(r)}
    </div>
    <div class="grid g-main mt">
      <div class="card"><div class="card-h"><h3>Campaign spend vs sales</h3>${top.length < v.campaigns.length ? `<span class="sub">top ${top.length} of ${v.campaigns.length}</span>` : ''}<span class="spacer"></span>${legend([['Sales', cssVar('--series-1')], ['Spend', cssVar('--series-2')]])}</div><div class="card-b"><div class="chart-wrap" style="height:${Math.max(220, top.length * 46 + 40)}px"><canvas id="chCamp"></canvas></div></div></div>
      <div class="card"><div class="card-h"><h3>Optimisation queue</h3><span class="sub">selected changes</span><span class="spacer"></span><a data-view-go="actions" style="cursor:pointer;font-weight:600;font-size:12.5px">Open →</a></div><div class="card-b">
        <div class="opt-tiles">${['bid', 'harvest', 'negative', 'placement', 'budget', 'create'].map((k) => `<div class="opt-tile" data-go-cat="${k}"><b class="num">${catCounts[k] || 0}</b><span>${CATS[k].label}</span></div>`).join('')}</div>${queueNote(r)}
        <div style="margin-top:14px;padding:14px;border-radius:12px;background:var(--good-soft);color:var(--good-ink)"><div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.05em">Estimated waste cut</div><div style="font-size:24px;font-weight:800" class="num">${money(savingsOf(r.recs), 0)}<span style="font-size:13px;font-weight:600"> / 14 days</span></div><div class="small">Projected from this period's spend on the targets being cut.</div></div>
        ${isAdmin() ? `<button class="btn primary" style="width:100%;justify-content:center;margin-top:12px" data-act="download">${icon('download')} Download bulk file</button>` : ''}
      </div></div>
    </div>
    ${adTypeCard(r)}${sbHint()}
    <div class="grid g-2 mt">
      ${insightsCard(extraInsights.concat(r.insights))}
      ${aiCard()}
    </div>`;
  }
  function sourcePills(r) {
    const w = r.window; const out = [];
    if (w.mode === 'window') {
      out.push(`<span class="pill">${w.reports} SP report${w.reports > 1 ? 's' : ''} · ${w.coveredDays}/${w.days} days covered</span>`);
      if (w.custom && S.winDays === -1) out.push('<span class="pill">Custom dates</span>');
      if (w.coveredDays < w.days) out.push(`<span class="pill warn-pill">${w.days - w.coveredDays} days missing</span>`);
    } else out.push(`<span class="pill">${r.stSource === 'report' ? 'Search term report included' : r.stSource === 'bulk' ? 'Search terms from bulk file' : 'No search term data'}</span>`);
    if (S.sbMeta) out.push(`<span class="pill">Sponsored Brands · ${S.sbMeta.coveredDays}/${S.sbMeta.days} days</span>`);
    return out.join('');
  }
  function aiCard() {
    const ai = (S.period && S.period.ai) || {};
    const has = S.me.ai; if (!isAdmin()) delete ai.internal; // the server already withholds it from clients
    return `<div class="card"><div class="card-h"><h3>${icon('sparkle').replace('<svg', '<svg width="16" height="16" style="color:var(--brand)"')} Executive summary</h3><span class="spacer"></span>${isAdmin() && has ? `<div class="seg"><button data-ai="client">Summary</button><button data-ai="internal">Strategist review</button></div>` : ''}</div>
      <div class="card-b">${ai.client || ai.internal ? `${ai.client ? `<div class="small muted ai-label">AI summary${ai.clientModel ? ' · ' + esc(ai.clientModel) : ''}</div><div class="ai-box">${aiHtml(ai.client)}</div>` : ''}${ai.internal ? `<div class="small muted ai-label">AI strategist review (internal)</div><div class="ai-box">${aiHtml(ai.internal)}</div>` : ''}` :
        `<div class="ai-box">${aiHtml(ruleSummary())}</div>${has ? '' : `<p class="small muted" style="margin-top:12px">${isAdmin() ? 'Add OPENAI_API_KEY in Railway to generate AI-written summaries.' : ''}</p>`}`}</div></div>`;
  }
  function ruleSummary() {
    const r = S.result; const m = adView('all').m; const t = r.settings.targetAcos / 100;
    const sel = r.recs.filter((x) => (x.selected || x.done) && (!x.infoOnly || x.sb));
    const cnt = (c) => sel.filter((x) => viewCat(x) === c).length;
    const best = E.topCampaign(r.campaigns, t);
    const lines = [];
    lines.push(`Over ${r.period.days} days, ${money(m.spend)} in ${r.sb ? 'ad' : 'Sponsored Products'} spend generated ${money(m.sales)} in sales from ${int(m.orders)} orders: a ${pct(m.acos)} ACOS (${m.roas.toFixed(2)}x ROAS) against a ${r.settings.targetAcos}% target.`);
    const cb = compareBase('all'); if (cb) { const p = cb.m; lines.push(`Compared with the ${cb.label.replace(/^vs /, '')}, sales are ${m.sales >= p.sales ? 'up' : 'down'} ${pct(Math.abs(m.sales - p.sales) / (p.sales || 1), 0)} and ACOS moved from ${pct(p.acos)} to ${pct(m.acos)}.`); }
    if (r.sb) { const b = r.sb.total; lines.push(`Sponsored Brands is ${money(b.sales)} of those sales, on ${money(b.spend)} spend (${pct(b.acos)} ACOS)${r.sb.ntbPct ? `, with ${pct(r.sb.ntbPct, 0)} of orders from new-to-brand customers` : ''}.`); }
    if (best) lines.push(`Strongest campaign: ${best.name}, with ${money(best.m.sales)} in sales at ${pct(best.m.acos)} ACOS.`);
    lines.push('');
    lines.push('This cycle:'); const n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
    if (cnt('bid')) lines.push(`• Adjusting ${n(cnt('bid'), 'bid')}: raising them on profitable targets and lowering them where ACOS is above ${r.settings.targetAcos}%.`);
    if (cnt('harvest')) lines.push(`• Moving ${n(cnt('harvest'), 'converting search term')} into manual Exact campaigns, so we control the bids directly.`);
    if (cnt('negative')) lines.push(`• Adding ${n(cnt('negative'), 'negative keyword')} to stop wasted spend and isolate the harvested terms.`);
    if (cnt('placement')) lines.push(`• Rebalancing ${n(cnt('placement'), 'placement bid adjustment')} toward the placements that convert.`);
    if (cnt('budget')) lines.push(`• Updating ${n(cnt('budget'), 'campaign budget')}.`);
    if (cnt('productAd')) lines.push(`• Pausing ${n(cnt('productAd'), 'product ad')} losing money in shared ad groups.`);
    if (cnt('create')) lines.push(`• Creating new campaigns and ads (${cnt('create')}), so more keywords and products get a budget of their own.`);
    lines.push('');
    lines.push(m.acos > t ? `Expected outcome: lower ACOS next period as wasted spend is cut, with sales held steady by the new Exact campaigns.` : `Expected outcome: more sales at a similar ACOS as budget shifts to the winning targets.`);
    return lines.join('\n');
  }
  // the chart's height follows the bars it draws: a canvas for hundreds of campaigns is more than a browser can show
  const topCampaigns = (v) => { const l = v.campaigns.filter((c) => c.m.spend > 0 || c.m.sales > 0); return (l.length ? l : v.campaigns).slice(0, 12); };
  /** Why the queue is empty, in one line. */
  function queueNote(r) {
    if (r.recs.some((x) => x.selected && !x.infoOnly && !x.done)) return '';
    const done = r.recs.filter((x) => x.done).length; const open = r.recs.length - done; const wait = S.plan ? S.plan.plan.waiting.length : 0;
    const t = open ? `${open} suggestion${open === 1 ? '' : 's'}, none ticked` : done ? `All ${done} changes are done` : wait ? `${wait} change${wait === 1 ? '' : 's'} waiting for results` : 'Nothing to change today';
    return `<p class="small muted" style="margin:12px 0 0">${t}. <a data-view-go="actions" style="cursor:pointer;font-weight:600">${open || done || wait ? 'Open the plan' : 'See why'} →</a></p>`;
  }
  function pOverview() {
    const v = adView(); const base = chartBase();
    if (v.daily.length) {
      mkChart('chDaily', { type: 'line', data: { labels: v.daily.map((d) => fmtDate(d.date)), datasets: [lineDs('Sales', v.daily.map((d) => +d.sales.toFixed(2)), cssVar('--series-1')), lineDs('Spend', v.daily.map((d) => +d.spend.toFixed(2)), cssVar('--series-2'))] },
        options: Object.assign(base, { plugins: Object.assign(base.plugins, { tooltip: Object.assign(base.plugins.tooltip, { callbacks: { label: (c) => ` ${c.dataset.label}: ${money(c.parsed.y)}`, afterBody: (items) => { const d = v.daily[items[0].dataIndex]; return [`ACOS: ${d.sales ? pct(d.acos) : '—'}`, `Orders: ${d.orders.toFixed(0)}`]; } } }) }), scales: Object.assign(base.scales, { y: Object.assign(base.scales.y, { ticks: { callback: (v) => moneyTick(v) } }) }) }) });
    }
    const cs = topCampaigns(v); const b2 = chartBase();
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
    const r = S.result; const sm = (m) => ({ spend: +m.spend.toFixed(2), sales: +m.sales.toFixed(2), orders: +m.orders.toFixed(1), clicks: Math.round(m.clicks), impressions: Math.round(m.impressions), acos: m.sales ? +(m.acos * 100).toFixed(1) : null, cpc: +m.cpc.toFixed(2), cvr: +(m.cvr * 100).toFixed(1) });
    const share = (x) => (x ? +(x * 100).toFixed(1) : null); // the pages show "—" for these: the report has no data on it
    const pd = periodDates(S.period);
    return {
      brand: S.client.name, period: { start: r.period.start, end: r.period.end, days: r.period.days }, currency: CUR, targetAcosPct: r.settings.targetAcos,
      planBasis: S.plan.plan ? { resultsUpTo: S.plan.plan.spEnd || S.plan.plan.kwEnd || null, waitingForData: S.plan.plan.waiting.length, acosSteps: S.plan.plan.step && S.plan.plan.step.aim > S.plan.plan.step.goal + 0.001 ? { nowPct: isFinite(S.plan.plan.step.now) ? +(S.plan.plan.step.now * 100).toFixed(1) : null, thisRoundAimsForPct: +(S.plan.plan.step.aim * 100).toFixed(1), targetPct: +(S.plan.plan.step.goal * 100).toFixed(1), note: 'On purpose the plan lowers ACOS in steps so the ads keep selling. Do not advise going straight to the target.' } : null, almostStopped: (S.plan.plan.stops || []).slice(0, 5).map((x) => x.campaign), cutsOnHold: (S.plan.plan.holds || []).slice(0, 5).map((x) => x.campaign), earlierChanges: [...planOutcomes().values()].reduce((a, o) => { a[o.r] = (a[o.r] || 0) + 1; return a; }, {}) } : null,
      analysisWindow: r.window.mode === 'window' ? { start: r.window.start, end: r.window.end, custom: !!r.window.custom, days: r.window.days, coveredDays: r.window.coveredDays, reports: r.window.reports, note: 'Search-term, target and campaign numbers are for these dates.', placementAndProductDates: { start: pd.start || null, end: pd.end || null, note: 'Placement and product numbers come from the bulk file and cover these dates instead: never compare them with the campaign totals above.' } } : 'upload period',
      totals: sm(adView('all').m), byAdType: r.sb ? { sponsoredProducts: sm(r.total), sponsoredBrands: sm(r.sb.total) } : null, comparedWith: compareBase('all') ? { label: compareBase('all').label, ...sm(E.derive(Object.assign(E.emptyM(), compareBase('all').m))) } : null, healthScore: r.health,
      weeklyTimeline: { note: 'Rows with kind "week" are calendar weeks, days = days with data. Rows with kind "summary" are one total for the dates given, not split by week: they continue the timeline.', sponsoredProducts: weekly('sp').slice(-16).map((w) => ({ from: w.start, to: w.end, kind: w.kind, days: w.days, ...sm(w.m) })), sponsoredBrands: weekly('sb').slice(-16).map((w) => ({ from: w.start, to: w.end, kind: w.kind, days: w.days, ...sm(w.m) })) },
      sponsoredBrands: r.sb ? { totals: sm(r.sb.total), newToBrandOrdersPct: share(r.sb.ntbPct), topOfSearchImpressionSharePct: share(r.sb.tosIS),
        campaigns: r.sb.campaigns.slice(0, 15).map((c) => ({ name: c.name, ...sm(c.m), ntbPct: share(c.ntbPct) })),
        keywords: r.sb.keywords.slice(0, 25).map((k) => ({ keyword: k.keyword, match: k.matchType, campaign: k.campaignName, ...sm(k.m), tosPct: share(k.tosIS) })) } : null,
      campaigns: r.campaigns.slice(0, 20).map((c) => ({ name: c.name, type: c.targetingType, budget: c.budget, budgetUtilPct: +(c.util * 100).toFixed(0), strategy: c.strategy, ...sm(c.m), placements: c.placements.map((p) => ({ placement: p.placement, adjPct: p.percentage, ...sm(p.m) })) })),
      products: r.products.slice().sort((a, b) => b.m.spend - a.m.spend).slice(0, 15).map((p) => ({ sku: p.sku, asin: p.asin, ...sm(p.m), aov: +p.m.aov.toFixed(2), breakEvenCpc: +p.breakEvenCpc.toFixed(2) })),
      topConvertingTerms: r.terms.filter((t) => t.m.orders).sort((a, b) => b.m.sales - a.m.sales).slice(0, 15).map((t) => ({ term: t.term, campaign: t.campaignName, ...sm(t.m) })),
      topWastedTerms: r.terms.filter((t) => !t.m.orders).slice(0, 15).map((t) => ({ term: t.term, campaign: t.campaignName, ...sm(t.m) })),
      wastedSpendNoOrders: r.wastedSpend,
      actionPlan: r.recs.filter((x) => ((x.selected || x.done) && !x.infoOnly) || (x.sb && x.infoOnly)).slice(0, 50).map((x) => ({ status: x.done ? 'already applied in Amazon' : 'planned', type: (x.sb ? 'Sponsored Brands ' : '') + CATS[x.category].label + (x.infoOnly ? ' (manual)' : ''), campaign: x.campaignName, target: x.target, contains: x.spec ? E.specText(x.spec) : undefined, from: x.current, to: x.proposed, why: x.reason })),
      insights: r.insights.slice(0, 10).map((i) => i.title + ': ' + i.text),
    };
  }

  // ------------------------------------------------------------ ACTION PLAN
  // a harvest's paired source-campaign negative is shown with the harvests, not with the waste negatives
  const viewCat = (r) => (r.isolation ? 'harvest' : CATS[r.category].of || r.category);
  function filteredRecs() {
    const u = S.ui; const q = u.q.toLowerCase(); const ad = planAd();
    return S.result.recs.filter((r) => (ad === 'all' || (ad === 'sb') === !!r.sb) && (u.done === 'all' || (u.done === 'done') === !!r.done) && (u.cat === 'all' || viewCat(r) === u.cat) && (u.prio === 'all' || r.priority === u.prio) && (!u.selOnly || r.selected) && (!q || (r.target + ' ' + r.campaignName + ' ' + r.adGroupName + ' ' + r.reason + (r.spec ? ' ' + JSON.stringify(r.spec.groups) : '')).toLowerCase().includes(q)));
  }
  function changeCell(r) {
    const editable = isAdmin() && !!r.unit && !r.infoOnly && !r.done;
    if (!r.unit) {
      return `<div style="max-width:190px;font-size:12.5px">${r.current !== null && r.current !== undefined ? `<span class="from muted" style="text-decoration:line-through">${esc(r.current)}</span> → ` : ''}<b>${esc(r.proposed)}</b></div>`;
    }
    const fmtv = (v) => (r.unit === '$' ? money(+v) : v + '%');
    const d = r.current ? (r.proposed - r.current) / r.current : null;
    return `<span class="chg">${r.current !== null && r.current !== undefined ? `<span class="from num">${fmtv(r.current)}</span> →` : '<span class="muted small">new</span>'} ${editable ? `<input class="num ${r.proposed !== r.original ? 'edited' : ''}" type="number" step="${r.unit === '$' ? '0.01' : '1'}" min="0" value="${r.proposed}" data-edit="${r.id}" aria-label="New value">${r.unit === '%' ? '%' : ''}` : `<b class="num">${fmtv(r.proposed)}</b>`}</span>${r.spec ? ' <span class="small muted">a day</span>' : ''}${d !== null && isFinite(d) && r.current ? ` <span class="pct ${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${(r.unit === '%' ? (r.proposed - r.current) + ' pts' : (d * 100).toFixed(0) + '%')}</span>` : ''}`;
  }
  const prioTag = (p, x) => `<span ${x && x.stake > 0 ? `title="Worth about ${money(x.stake, 0)} per 14 days" ` : ''}class="tag ${p === 'high' ? 'crit' : p === 'medium' ? 'warn' : 'neutral'}">${p === 'high' ? icon('up') : ''}${p[0].toUpperCase() + p.slice(1)}</span>`;
  function vActions() {
    const r = S.plan; const all = r.recs; const wait = r.plan.waiting;
    const nDone = all.filter((x) => x.done).length;
    if ((!nDone && S.ui.done === 'done') || (!wait.length && S.ui.done === 'wait')) S.ui.done = 'open';
    const onWait = S.ui.done === 'wait';
    const ad = planAd(); const inState = all.filter((x) => (ad === 'all' || (ad === 'sb') === !!x.sb) && (S.ui.done === 'all' || (S.ui.done === 'done') === !!x.done));
    const counts = {}; inState.forEach((x) => { const k = viewCat(x); counts[k] = (counts[k] || 0) + 1; });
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
    const rowHtml = (x) => `<tr class="${x.done ? 'is-done' : x.selected ? '' : 'sel-off'}">
      ${admin ? `<td>${x.done ? `<span class="done-tick" title="Applied in Amazon">${icon('check')}</span>` : x.infoOnly || x.problem ? '' : `<input type="checkbox" class="cb" data-sel="${x.id}" ${x.selected ? 'checked' : ''} aria-label="Apply">`}</td>` : ''}
      <td>${x.custom ? '<span class="tag neutral">Added</span>' : prioTag(x.priority, x)}</td>
      <td><span class="tag brand">${icon(CATS[x.category].icon)}${x.isolation ? 'Harvest pair' : CATS[x.category].label}</span>${x.sb ? ` ${sbTag}` : ''}<div class="small muted" style="margin-top:4px;max-width:150px">${esc(x.action)}</div></td>
      <td class="name"><span class="trunc" style="max-width:200px" title="${esc(x.campaignName)}">${esc(x.campaignName)}</span>${x.adGroupName && x.adGroupName !== x.campaignName ? `<small class="trunc" style="max-width:200px">${esc(x.adGroupName)}</small>` : ''}</td>
      <td class="wrap"><b style="color:var(--text);font-size:13px">${esc(x.target)}</b> <span class="small muted">· ${esc(x.targetType)}</span>${x.isolation ? ' <span class="tag neutral" title="Applied only together with the harvest of the same term">paired with harvest</span>' : ''}${x.done ? ` <span class="tag good">Done ${new Date(x.done.at).toLocaleDateString([], { month: 'short', day: 'numeric' })}${x.done.v !== undefined && x.done.v !== null && x.unit && x.done.v !== x.proposed ? ` · applied ${x.unit === '$' ? money(+x.done.v) : x.done.v + '%'}` : ''}</span>${admin ? ` <button class="linkish" data-undo-one="${esc(x.key)}">undo</button>` : ''}` : ''}${x.edited && !x.done ? ' <span class="tag neutral">Edited</span>' : ''}<div style="margin-top:3px">${esc(x.reason)}</div>${x.spec ? specDetails(x) : ''}${x.problem ? `<div class="spec-bad">${icon('alert')}${esc(x.problem)}</div>` : ''}${x.spec && admin && !x.done ? `<button class="linkish" data-edit-spec="${x.id}">Edit</button>` : ''}</td>
      <td>${changeCell(x)}</td>
      <td class="n">${x.impact.type === 'savings' && x.impact.value > 0 ? `<span class="tag good">−${money(x.impact.value, 0)}</span>` : x.impact.type === 'growth' ? '<span class="tag info">Growth</span>' : '<span class="muted">—</span>'}</td></tr>`;
    const sel = all.filter((x) => x.selected && !x.infoOnly && !x.done);
    const hasSb = all.some((x) => x.sb); const createBtn = admin && !onWait ? `<button class="btn primary" data-act="create" title="New campaign, ad group, products or keywords">${icon('plus')} Create</button>` : '';
    return `${planBasis()}${planNotices()}${doneBar()}${brandNotice()}
    ${hasSb && !onWait ? `<div class="toolbar">${adSeg(true, ad, true)}<span class="spacer"></span>${createBtn}</div>` : ''}
    <div class="cat-chips" ${onWait ? 'hidden' : ''}>
      <div class="cat-chip ${S.ui.cat === 'all' ? 'on' : ''}" data-cat="all"><div class="ic">${icon('actions')}</div><div><b class="num">${inState.length}</b><span>${S.ui.done === 'done' ? 'Done in Amazon' : S.ui.done === 'open' && nDone ? 'Still open' : 'All recommendations'}</span></div></div>
      ${Object.keys(CATS).filter((k) => counts[k]).map((k) => `<div class="cat-chip ${S.ui.cat === k ? 'on' : ''}" data-cat="${k}"><div class="ic">${icon(CATS[k].icon)}</div><div><b class="num">${counts[k]}</b><span>${CATS[k].label}</span></div></div>`).join('')}
    </div>
    <div class="toolbar">
      ${nDone || wait.length ? `<div class="seg">${[['open', 'Open'], nDone && ['done', 'Done'], wait.length && ['wait', 'Waiting'], nDone && ['all', 'All']].filter(Boolean).map(([k, l]) => `<button class="${S.ui.done === k ? 'on' : ''}" data-done-tab="${k}" ${k === 'wait' ? 'title="Changed recently: the new value needs some results before it is changed again"' : ''}>${l}<span class="c">${k === 'open' ? all.length - nDone : k === 'done' ? nDone : k === 'wait' ? wait.length : all.length}</span></button>`).join('')}</div>` : ''}
      ${onWait ? '' : `<div class="seg">${['all', 'high', 'medium', 'low'].map((p) => `<button class="${S.ui.prio === p ? 'on' : ''}" data-prio="${p}" title="${{ all: '', high: 'The few changes that make up about half of the effect', medium: 'The next 40% of the effect', low: 'Small effect, not sure enough yet, or kept for a later round' }[p]}">${p === 'all' ? 'All priorities' : p[0].toUpperCase() + p.slice(1)}<span class="c">${p === 'all' ? inState.length : inState.filter((x) => x.priority === p).length}</span></button>`).join('')}</div>
      <div class="search">${icon('terms')}<input class="input" id="recQ" placeholder="Search target, campaign…" value="${esc(S.ui.q)}"></div>`}
      ${admin && S.ui.done !== 'done' && !onWait ? `<label class="small" style="display:flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" class="cb" id="selOnly" ${S.ui.selOnly ? 'checked' : ''}> Selected only</label>` : ''}
      <span class="spacer"></span>
      ${admin && S.ui.done !== 'done' && !onWait ? `<button class="btn sm" data-act="sel-prio">Reset to recommended</button><button class="btn sm ghost" data-act="sel-none">Clear all</button>` : ''}${hasSb ? '' : createBtn}
    </div>
    ${all.length || wait.length ? '' : emptyPlanWhy()}
    <div class="card">${onWait ? waitTable(wait) : table('recs', cols, list, { rowHtml, empty: all.length ? 'No recommendations match these filters.' : 'No recommendations for this data. See the check above.' })}</div>
    <div class="sticky-bar">
      <div class="stat"><b class="num">${sel.length}</b><span>changes selected</span></div><div class="sep"></div>
      <div class="stat"><b class="num">${money(savingsOf(all), 0)}</b><span>est. waste cut / 14 days</span></div><div class="sep"></div>
      <div class="stat"><b class="num">${sel.filter((x) => x.spec && !x.spec.campaignId).length}</b><span>new campaigns</span></div>
      <span class="spacer"></span>
      <button class="btn" data-act="export-plan">${icon('file')} Export plan (.xlsx)</button>
      ${admin ? `<button class="btn" data-act="preview">${icon('eye')} Preview bulk rows</button><button class="btn primary" data-act="download">${icon('download')} Download bulk file</button>` : ''}
    </div>
    <p class="small muted" style="margin-top:14px">Harvested keywords go into one manual Exact campaign per source campaign (at least ${money(r.settings.harvestBudget, 0)} a day, same products). New campaigns are only created once you upload the bulk file in Amazon Ads. Check the values before you do.</p>`;
  }
  /** When the plan is empty, say why: the usual causes are paused campaigns or reports that don't match the bulk file. */
  function emptyPlanWhy() {
    const d = S.plan.diag; if (!d) return '';
    const items = []; let cause = '';
    const st = Object.entries(d.campaignStates).map(([k, n]) => `${n} ${k}`).join(', ');
    items.push([d.campaigns > 0, `Bulk file: ${d.campaigns} Sponsored Products campaign${d.campaigns === 1 ? '' : 's'}${st ? ` (${st})` : ''}`]);
    items.push([d.liveTargets > 0, `${d.enabledCampaigns} enabled campaign${d.enabledCampaigns === 1 ? '' : 's'}, ${int(d.liveTargets)} keywords / targets running in them`]);
    items.push([d.bulkClicks > 0 || d.termClicks > 0, `Performance: ${int(d.bulkClicks)} clicks in the bulk file, ${int(d.termClicks)} clicks in the search term reports`]);
    items.push([!d.terms || d.termsMatched / d.terms >= 0.5, `Search terms: ${int(d.terms)}, of which ${int(d.termsMatched)} match a campaign and ad group in the bulk file`]);
    if (d.termsOff) items.push([d.termsOff < d.terms / 2, `${int(d.termsOff)} of them belong to paused or archived campaigns or ad groups, where no changes are suggested`]);
    if (!d.campaigns) cause = 'The bulk file has no Sponsored Products campaigns. Download it again in Amazon Ads → Bulk operations with "Sponsored Products" ticked.';
    else if (!d.enabledCampaigns) cause = 'Every campaign in this bulk file is paused or archived, and changes are only suggested for enabled campaigns. Check that this is a recent bulk file from the right account (marketplace), with enabled campaigns included.';
    else if (d.targetsWithBid && !d.liveTargets) cause = 'The ad groups of the enabled campaigns are paused or archived, and changes are only suggested where ads are running.';
    else if (d.bulkClicks === 0 && d.termClicks === 0) cause = 'The bulk file and reports have no clicks for these dates. In Amazon Ads → Bulk operations, pick a date range (e.g. last 30 days) so performance columns are filled.';
    else if (d.terms && d.termsMatched / d.terms < 0.5) cause = `Most search terms belong to campaigns that are not in this bulk file${d.unmatchedCampaigns.length ? `, e.g. "${esc(d.unmatchedCampaigns[0].name)}"` : ''}. The reports and the bulk file are probably from different accounts or marketplaces (e.g. US reports with a CA bulk file).`;
    else cause = 'The data looks complete, and every campaign is within the rules: nothing needs to change today. Upload a new bulk file and reports once there is new data.';
    return `<div class="card why"><div class="card-h"><h3>${icon('info').replace('<svg', '<svg width="16" height="16" style="color:var(--brand)"')} Why there are no recommendations</h3></div><div class="card-b">
      <ul class="why-list">${items.map(([good, t]) => `<li class="${good ? 'ok' : 'bad'}">${icon(good ? 'check' : 'alert')}<span>${t}</span></li>`).join('')}</ul>
      <p style="margin:12px 0 0"><b>Most likely:</b> ${cause}</p>
      ${d.unmatchedCampaigns.length && d.termsMatched / Math.max(d.terms, 1) < 0.5 ? `<p class="small muted" style="margin:8px 0 0">Report campaigns not found in the bulk file: ${d.unmatchedCampaigns.map((u) => `"${esc(u.name)}"`).join(', ')}. Bulk file campaigns: ${d.bulkCampaignNames.map((n) => `"${esc(n)}"`).join(', ')}${d.campaigns > 5 ? '…' : ''}.</p>` : ''}
    </div></div>`;
  }
  /** One short line on what the plan is based on (detail in the tooltip). */
  const uploadDay = (p) => new Date(p.uploadedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  function planBasis() {
    const r = S.plan; const p = r.plan; const end = p.spEnd || p.kwEnd || r.period.end; const w = r.window; const set = r.settings;
    const detail = `Negatives and new keywords: search terms of the last ${set.planDays} days (${w.coveredDays || r.period.days} days with reports). Bids: results since their last change when there are enough, else the last ${set.planBidDays} or ${set.planDays} days. ${p.left ? `The newest ${p.left} days are left out because Amazon is still adding their sales. ` : ''}Placements, products and current values: the bulk file. The date menu on other pages does not change this plan.${p.step && p.step.aim > p.step.goal + 0.001 ? ` ACOS comes down in steps toward ${pct(p.step.goal, 0)}, so the ads keep selling.` : ''}`;
    return `<div class="basis" title="${esc(detail)}">${icon('calendar')}<span><b>Plan for the bulk file of ${esc(uploadDay(S.period))}</b><span class="basis-note">${end ? `results up to ${fmtDateY(end)}` : ''}${p.left ? ` · newest ${p.left} day${p.left === 1 ? '' : 's'} left out` : ''}${p.step && p.step.aim > p.step.goal + 0.001 && isFinite(p.step.now) ? ` · this round: ACOS ${pct(p.step.now, 0)} → <b>${pct(p.step.aim, 0)}</b>` : ''}</span></span></div>`;
  }
  /** Is this plan still safe to apply? Old bulk file, not the latest one, or reports that stop long before it. */
  function planNotices() {
    if (!isAdmin()) return ''; const out = []; const p = S.period; const box = (t) => `<div class="notice">${icon('alert')}<span>${t}</span></div>`;
    if (!latestPeriod()) return box(`<b>This is an older upload.</b> Bids may have changed since. <button class="linkish" data-open-latest>Open the latest plan</button>`);
    const made = +((String((p.files && p.files.bulk) || '').match(/-(1[5-9]\d{11})(?=\D|$)/) || [])[1] || 0); // Amazon puts the download time in the file name
    const age = Math.floor((Date.now() - Math.min(+new Date(p.uploadedAt), made || Infinity)) / 86400000);
    if (age >= 8) out.push(box(`<b>This bulk file is ${age} days old.</b> Upload a new one first, so changes start from today's bids.`));
    const bd = bulkDates(p); const n = bd.named ? spanOf(bd) : 0;
    if (n && n < 14) out.push(box(`<b>This bulk file covers only ${n} day${n === 1 ? '' : 's'}.</b> Products and placements are judged on these dates. Choose the last 30 days when you download it from Amazon.`));
    const sp = historyRange('sp'); const up = isoDay(p.uploadedAt); const gap = sp ? E.daysBetween(sp.end, up) - 1 : 0;
    if (sp && gap > 14 && !(p.bulk.embeddedST && p.bulk.embeddedST.length)) out.push(box(`<b>The newest search term report ends ${fmtDateY(sp.end)}.</b> Add a newer one for up-to-date negatives and new keywords.`));
    const names = (l) => { const t = l.slice(0, 3).map((x) => `"${esc(x.campaign)}"`).join(', '); return l.length > 3 ? `${t} and ${l.length - 3} more` : t; };
    const pl = S.plan.plan; const back = (pl.stops || []).filter((x) => x.restores); const other = (pl.stops || []).filter((x) => !x.restores);
    if (back.length) out.push(box(`<b>Almost stopped after bid cuts: ${names(back)}.</b> The "Restore bid" changes below bring part of the bids back.`));
    if (other.length) out.push(box(`<b>Almost stopped: ${names(other)}.</b> No low bid explains it. Check stock, the Buy Box and the budget.`));
    if ((pl.holds || []).length) out.push(box(`<b>Bid cuts on hold: ${names(pl.holds)}.</b> Spend and sales fell, but ACOS did not. Look at price, reviews and the product page instead.`));
    return out.join('');
  }
  const waitTable = (list) => table('wait', [
    { k: 'cat', label: 'Type', sv: (x) => x.category, f: (x) => `<span class="tag brand">${icon(CATS[x.category].icon)}${CATS[x.category].label}</span>${/^sb/.test(x.category) ? ' ' + sbTag : ''}` },
    { k: 'camp', label: 'Campaign / ad group', sv: (x) => x.campaignName, f: (x) => `<b class="trunc" style="max-width:240px">${esc(x.campaignName)}</b>${x.adGroupName && x.adGroupName !== x.campaignName ? `<small class="trunc muted" style="max-width:240px">${esc(x.adGroupName)}</small>` : ''}` },
    { k: 't', label: 'Target', sv: (x) => String(x.target), f: (x) => `<b>${esc(x.target)}</b> <span class="small muted">· ${esc(x.targetType)}</span>` },
    { k: 'c', label: 'Last change', n: true, sv: (x) => x.since, f: (x) => { const v = (y) => (x.unit === '%' ? y + '%' : money(+y)); return `${x.from !== null && x.from !== undefined && x.from !== '' ? `<span class="muted">${v(x.from)}</span> → ` : ''}<b>${v(x.value)}</b><small class="muted">${fmtDateY(x.since)}</small>`; } },
    { k: 'w', label: 'Waiting for', sv: (x) => x.days, f: (x) => (x.needClicks ? `${x.clicks} of ${x.needClicks} clicks<small class="muted">day ${x.days} of at most ${x.needDays}</small>` : `day ${x.days} of ${x.needDays}`) },
  ], list, { empty: 'Nothing is waiting.' });
  function brandNotice() {
    if (!isAdmin()) return '';
    const r = S.plan; const s = r.settings; const prot = r.protectedTerms || [];
    const has = String(s.brandTerms || '').trim();
    const chips = (r.brandCandidates || []).map((t) => `<button class="chip-btn" data-act="add-brand" data-term="${esc(t)}">+ ${esc(t)}</button>`).join('');
    if (!has) {
      if (!r.recs.some((x) => x.category === 'negative' || x.category === 'ngram' || x.category === 'sbNegative')) return '';
      return `<div class="notice">${icon('alert')}<span><b>No brand terms set for this account.</b> Searches for your own brand could be suggested as negatives. Add your brand names${isAdmin() && chips ? ': likely ones from your campaign names are below' : ' in Settings'}. Your own advertised ASINs are always protected.${isAdmin() && chips ? `<span class="range-chips" style="margin-top:8px">${chips}</span>` : ''}</span></div>`;
    }
    const broad = r.brandWarnings || [];
    const warn = broad.length ? `<div class="notice">${icon('alert')}<span><b>${broad.map((x) => `"${esc(x.term)}"`).join(', ')} ${broad.length === 1 ? 'matches' : 'match'} ${broad.map((x) => pct(x.share, 0)).join(' / ')} of all search terms.</b> ${broad.length === 1 ? 'That looks like a product category word' : 'Those look like product category words'}, not a brand, so almost no search can be negated and wasted spend on unrelated searches stays. Brand terms should be your own brand names (and close spellings), e.g. pickleballflow, flowshot. Change them in <a data-view-go="settings" style="cursor:pointer;color:var(--brand);font-weight:600">Settings</a>.</span></div>` : '';
    if (!prot.length) return warn;
    return warn + `<div class="notice ok" title="${esc(prot.map((x) => x.term).join(', '))}">${icon('check')}<span><b>${prot.length} brand search${prot.length === 1 ? '' : 'es'} protected</b> from negatives (${esc(has)}).</span></div>`;
  }
  /** An isolation negative only goes out with its harvest: keep the two ticked together. */
  function syncLinked(changed) {
    const recs = S.result.recs; const byKey = new Map(recs.map((x) => [x.key, x]));
    if (changed && changed.category === 'harvest') recs.forEach((x) => { if (x.linked === changed.key) x.selected = changed.selected; });
    if (changed && changed.linked && changed.selected) { const h = byKey.get(changed.linked); if (h && !h.selected) { h.selected = true; toast('Its harvest was ticked too: the negative only makes sense next to the new Exact keyword'); } }
    recs.forEach((x) => { if (x.linked && x.selected) { const h = byKey.get(x.linked); if (h && !h.selected) x.selected = false; } });
  }
  function pActions() {
    $$('[data-cat]').forEach((el) => el.addEventListener('click', () => { S.ui.cat = el.dataset.cat; S.tables.recs && (S.tables.recs.page = 0); rerenderView(); }));
    $$('[data-plan-ad]').forEach((el) => el.addEventListener('click', () => { S.ui.planAd = el.dataset.planAd; S.ui.cat = 'all'; S.tables.recs && (S.tables.recs.page = 0); rerenderView(); }));
    $$('[data-edit-spec]').forEach((el) => el.addEventListener('click', () => createModal(S.result.recs.find((y) => y.id === el.dataset.editSpec))));
    $$('details[data-spec]').forEach((el) => el.addEventListener('toggle', () => S.ui.specs[el.open ? 'add' : 'delete'](el.dataset.spec)));
    $$('[data-prio]').forEach((el) => el.addEventListener('click', () => { S.ui.prio = el.dataset.prio; rerenderView(); }));
    $$('[data-done-tab]').forEach((el) => el.addEventListener('click', () => { S.ui.done = el.dataset.doneTab; S.ui.cat = 'all'; rerenderView(); }));
    $$('[data-undo-batch]').forEach((el) => el.addEventListener('click', () => { if (confirm('Open these changes again? Use this if Amazon reported errors and the upload did not go through.')) undoBatch(el.dataset.undoBatch); }));
    const ol = $('[data-open-latest]'); if (ol) ol.addEventListener('click', async () => { await selectPeriod(S.periods[0].id); render(); });
    $$('[data-undo-one]').forEach((el) => el.addEventListener('click', () => undoOne(el.dataset.undoOne)));
    const q = $('#recQ'); if (q) q.addEventListener('input', debounce(() => { S.ui.q = q.value; rerenderView(); $('#recQ').focus(); const v = $('#recQ').value; $('#recQ').setSelectionRange(v.length, v.length); }, 250));
    const so = $('#selOnly'); if (so) so.addEventListener('change', () => { S.ui.selOnly = so.checked; rerenderView(); });
    $$('[data-sel]').forEach((el) => el.addEventListener('change', () => { const x = S.result.recs.find((y) => y.id === el.dataset.sel); x.selected = el.checked; syncLinked(x); saveDecisions(); rerenderView(); }));
    const sa = $('#selAllVis'); if (sa) sa.addEventListener('change', () => { filteredRecs().forEach((x) => { if (!x.infoOnly && !x.done && !x.problem) x.selected = sa.checked; }); syncLinked(); saveDecisions(); rerenderView(); });
    $$('[data-edit]').forEach((el) => el.addEventListener('change', () => {
      const x = S.result.recs.find((y) => y.id === el.dataset.edit); let v = parseFloat(el.value);
      if (!isFinite(v) || v < 0) { el.value = x.proposed; return; }
      if (x.unit === '$') v = Math.round(v * 100) / 100; else v = Math.round(v);
      if (x.field === 'Bid' && (v < 0.02)) { toast(`Amazon's minimum bid is ${money(0.02)}`, true); el.value = x.proposed; return; }
      if (x.field === 'Daily Budget' && v < 1) { toast(`The daily budget must be at least ${money(1)}`, true); el.value = x.proposed; return; }
      x.proposed = v; x.selected = true; checkCreates(); saveDecisions(); rerenderView();
    }));
  }
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  // ------------------------------------------------------------ bulk download / preview / exports
  function selectedForBulk() { return S.result.recs.filter((r) => r.selected && !r.infoOnly && !r.done && !r.problem); }
  function fileSafe(s) { return String(s).replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, ''); }
  async function downloadBulk() {
    const sel = selectedForBulk(); if (!sel.length) { toast('Select at least one change first', true); return; }
    try { await api('GET', '/api/version'); } catch { toast('Could not check for updates. Try again in a minute.', true); return; }
    if (outdated) {
      document.querySelectorAll('.modal-bg').forEach((m) => m.remove());
      modal('Refresh first', '<p>The dashboard was updated after you opened this page, so this plan may be out of date.</p><p>Refresh, look at the plan again, then download the bulk file. Your ticks and edits are kept.</p>', '<button class="btn" data-close>Close</button><button class="btn primary" data-act="refresh">Refresh</button>', true);
      return;
    }
    if (!latestPeriod() && !confirm(`This plan is for an older bulk file (${uploadDay(S.period)}). Bids may have changed since, and this file would set them back.\n\nDownload it anyway?`)) return;
    const out = E.buildBulkRows(S.plan, sel);
    if (!out.total) { toast('The selected changes have no bulk rows to write', true); return; }
    const wb = E.bulkWorkbook(XLSX, out);
    const chk = E.checkBulkFile(XLSX, wb, 'bulk');
    if (!chk.ok) { toast('The bulk file did not pass the pre-upload check: ' + (chk.errors[0] || 'no changes'), true); return; }
    const name = `PrimeAMZ_Bulk_${fileSafe(S.client.name)}_${isoDay(new Date()).replace(/-/g, '')}.xlsx`;
    XLSX.writeFile(wb, name);
    toast(`Saved ${name} (${out.total} rows, checked). Upload this file, not a report, in Amazon Ads → Bulk operations.`);
    // remember what went into this file, so it can be marked done once Amazon has processed it
    const pending = { id: 'b' + Date.now().toString(36), at: new Date().toISOString(), file: name, rows: out.total, items: sel.map((r) => ({ k: r.key, v: r.proposed, f: r.current, u: r.unit, y: r.category, c: r.campaignName, g: r.adGroupName || '', t: r.target, tt: r.targetType })) };
    S.period.pending = pending; if (S.view === 'actions') rerenderView();
    await flushDecisions();
    try { await api('PATCH', `/api/clients/${S.client.id}/periods/${S.period.id}`, { pending }); } catch { /* non-critical */ }
    try { await api('PATCH', `/api/clients/${S.client.id}/periods/${S.period.id}`, { applied: { at: new Date().toISOString(), rows: out.total, changes: sel.length } }); } catch { /* non-critical */ }
  }
  const specLine = (s) => (s.groups || []).map((g) => [g.name + ':', (g.products || []).map((x) => x.sku || x.asin).join(', '), (g.items || []).map((x) => `${itemText(x)} (${E.isTarget(x) ? 'ASIN' : x.match} ${+x.bid || +g.bid})`).join(', ')].filter(Boolean).join(' ')).join(' | ');
  function previewBulk() {
    const sel = selectedForBulk(); const out = E.buildBulkRows(S.plan, sel);
    const allRows = out.sheets.flatMap((sh) => sh.rows.map((o) => Object.assign({ _sheet: sh.name }, o)));
    const multi = out.sheets.filter((sh) => sh.rows.length).length > 1;
    const show = (multi ? ['Product'] : []).concat(['Entity', 'Operation', 'Campaign ID', 'Ad Group ID', 'Keyword ID', 'Product Targeting ID', 'Campaign Name', 'Ad Group Name', 'Portfolio ID', 'Start Date', 'Targeting Type', 'State', 'Daily Budget', 'SKU', 'Ad Group Default Bid', 'Bid', 'Keyword Text', 'Match Type', 'Bidding Strategy', 'Placement', 'Percentage', 'Product Targeting Expression']).filter((h) => out.sheets.some((sh) => sh.headers.some((x) => x.toLowerCase() === h.toLowerCase())));
    const cell = (o, h) => { const k = Object.keys(o).find((x) => x.toLowerCase() === h.toLowerCase()); return k === undefined ? '' : o[k]; };
    const byE = {}; allRows.forEach((o) => { const k = `${multi && o._sheet !== 'Sponsored Products Campaigns' ? 'SB ' : ''}${o.Operation} ${o.Entity}`; byE[k] = (byE[k] || 0) + 1; });
    modal(`Bulk file preview · ${out.total} rows`, `<div class="toolbar">${Object.entries(byE).map(([k, v]) => `<span class="tag brand">${esc(k)}: ${v}</span>`).join('')}</div>
      <div class="table-wrap" style="max-height:56vh;border:1px solid var(--border)"><table class="t"><thead><tr>${show.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${allRows.map((o) => `<tr>${show.map((h) => `<td class="${['Bid', 'Percentage', 'Daily Budget', 'Ad Group Default Bid'].includes(h) ? 'n' : ''}"><span class="trunc" style="max-width:200px">${esc(cell(o, h))}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="small muted">${out.sheets.filter((sh) => sh.rows.length).map((sh) => `Sheet "${esc(sh.name)}" (${sh.rows.length} rows, ${sh.headers.length} columns)`).join(' · ')} · Amazon's own bulk template columns · IDs saved as text. New campaigns use temporary IDs (PAMZ-…), which Amazon replaces on upload.</p>`,
    `<button class="btn" data-close>Close</button><button class="btn primary" data-act="download">${icon('download')} Download .xlsx</button>`);
  }
  function exportPlan() {
    const r = S.result; const wb = XLSX.utils.book_new();
    const m = adView('all').m;
    const summary = [['PrimeAMZ · Amazon Ads review'], ['Account', S.client.name], ['Period', winLabel() || periodLabel(S.period)], ['Target ACOS', r.settings.targetAcos + '%'], [],
      ['Metric', 'Value'], ['Spend', +m.spend.toFixed(2)], ['Sales', +m.sales.toFixed(2)], ['ACOS', m.sales ? +(m.acos * 100).toFixed(2) + '%' : '—'], ['ROAS', +m.roas.toFixed(2)], ['Orders', m.orders], ['Clicks', m.clicks], ['Impressions', m.impressions], ['CPC', +m.cpc.toFixed(2)], ['CTR', +(m.ctr * 100).toFixed(2) + '%'], ['CVR', +(m.cvr * 100).toFixed(2) + '%'], ['Health score', r.health], [],
      ['Insights'], ...r.insights.map((i) => [i.title, i.text])];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summary), 'Summary');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(r.recs.map((x) => ({ Status: x.done ? `Done ${x.done.at.slice(0, 10)}` : 'Open', Apply: x.selected && !x.infoOnly && !x.done ? 'Yes' : 'No', Priority: x.priority, 'Ad type': x.sb ? 'Sponsored Brands' : 'Sponsored Products', Type: CATS[x.category].label, Action: x.action, Campaign: x.campaignName, 'Ad Group': x.adGroupName, Target: x.target, 'Target Type': x.targetType, Contents: x.spec ? specLine(x.spec) : '', Current: x.current, Proposed: x.proposed, Unit: x.unit, Reason: x.reason, Impressions: x.m.impressions, Clicks: x.m.clicks, Spend: x.m.spend, Sales: x.m.sales, Orders: x.m.orders, ACOS: x.m.sales ? +(x.m.acos * 100).toFixed(1) : '' }))), 'Action Plan');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(r.campaigns.map((c) => ({ Campaign: c.name, State: c.state, Type: c.targetingType, Strategy: c.strategy, Budget: c.budget, 'Avg Daily Spend': +c.avgDaily.toFixed(2), 'Budget Util %': +(c.util * 100).toFixed(0), Impressions: c.m.impressions, Clicks: c.m.clicks, Spend: c.m.spend, Sales: c.m.sales, Orders: c.m.orders, 'ACOS %': c.m.sales ? +(c.m.acos * 100).toFixed(1) : '', ROAS: +c.m.roas.toFixed(2), 'CTR %': +(c.m.ctr * 100).toFixed(2), 'CVR %': +(c.m.cvr * 100).toFixed(1), CPC: +c.m.cpc.toFixed(2) }))), 'Campaigns');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(termRows(adView('all').terms)), 'Search Terms');
    if (r.sb) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(r.sb.keywords.map((k) => ({ Campaign: k.campaignName, 'Ad Group': k.adGroupName, Keyword: k.keyword, 'Match Type': k.matchType, Impressions: Math.round(k.m.impressions), 'Top-of-search share %': +(k.tosIS * 100).toFixed(1), Clicks: +k.m.clicks.toFixed(1), Spend: k.m.spend, Sales: k.m.sales, Orders: +k.m.orders.toFixed(1), 'ACOS %': k.m.sales ? +(k.m.acos * 100).toFixed(1) : '', 'NTB orders %': +(k.ntbPct * 100).toFixed(1), CPC: +k.m.cpc.toFixed(2) }))), 'Sponsored Brands');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet([1, 2, 3].flatMap((n) => r.ngrams[n].slice(0, 300).map((g) => ({ 'N': n, 'N-gram': g.gram, Terms: g.terms, Impressions: g.m.impressions, Clicks: g.m.clicks, Spend: g.m.spend, Sales: g.m.sales, Orders: g.m.orders, 'ACOS %': g.m.sales ? +(g.m.acos * 100).toFixed(1) : '' })))), 'N-grams');
    // a long report split over shorter dates gives fractions: two decimals are enough
    Object.values(wb.Sheets).forEach((ws) => Object.values(ws).forEach((c) => { if (c && c.t === 'n') c.v = Math.round(c.v * 100) / 100; }));
    XLSX.writeFile(wb, `PrimeAMZ_ActionPlan_${fileSafe(S.client.name)}_${(r.period.end || '').replace(/-/g, '')}.xlsx`);
  }
  const termRows = (ts) => ts.map((t) => ({ 'Search Term': t.term, 'Ad type': t.sb ? 'Sponsored Brands' : 'Sponsored Products', Campaign: t.campaignName, 'Ad Group': t.adGroupName, Targeting: t.targetings.join(', '), Status: t.tag, Impressions: t.m.impressions, Clicks: t.m.clicks, 'CTR %': +(t.m.ctr * 100).toFixed(2), Spend: t.m.spend, Sales: t.m.sales, Orders: t.m.orders, 'ACOS %': t.m.sales ? +(t.m.acos * 100).toFixed(1) : '', 'CVR %': +(t.m.cvr * 100).toFixed(1), CPC: +t.m.cpc.toFixed(2) }));

  // ------------------------------------------------------------ create campaigns, ad groups, product ads and keywords
  const STRATEGIES = { down: 'Dynamic bids - down only', updown: 'Dynamic bids - up and down', fixed: 'Fixed bids' };
  const round2 = (x) => Math.round(x * 100) / 100;
  const itemText = (x) => (E.isTarget(x) ? E.asinOf(x) || x.text || x.expression : x.text);
  /** What a "create" row of the plan holds. */
  function specDetails(x) {
    const s = x.spec; const auto = /auto/i.test(s.targeting); const list = (l) => l.map((t) => `<span class="mini-chip">${t}</span>`).join('');
    const groups = (s.groups || []).map((g) => `<div class="spec-g"><b>${esc(g.name)}</b> <span class="muted">${g.adGroupId ? 'existing ad group' : `ad group${+g.bid ? ' · bid ' + money(+g.bid) : ''}`}</span>
      ${(g.products || []).length ? `<div>${list(g.products.map((p) => esc(p.sku || p.asin)))}</div>` : ''}${(g.items || []).length ? `<div>${list(g.items.map((i) => `${esc(itemText(i))} <i>${E.isTarget(i) ? 'ASIN' : esc(i.match)} · ${money(+i.bid || +g.bid)}</i>`))}</div>` : ''}${(g.negatives || []).length ? `<div class="muted">Negative exact: ${g.negatives.map(esc).join(', ')}</div>` : ''}</div>`).join('');
    return `<details class="spec" data-spec="${esc(x.key)}" ${S.ui.specs.has(x.key) ? 'open' : ''}><summary>${esc(E.specText(s))}</summary>
      ${s.campaignId ? '' : `<div class="muted">${auto ? 'Auto' : 'Manual'} · ${STRATEGIES[s.strategy] || STRATEGIES.down}</div>`}${groups}
      ${(s.pause || []).length ? `<div class="muted">Paused in "${esc(x.campaignName)}": ${s.pause.map((p) => esc(p.text)).join(', ')}</div>` : ''}</details>`;
  }
  /** Each "create" row must be something Amazon accepts, also after a newer bulk file came in. */
  function checkCreates() {
    const l = S.plan.recs.filter((x) => x.spec); const model = S.plan._model;
    l.forEach((x) => { x.problem = x.done ? '' : E.checkSpec(Object.assign({}, x.spec, x.unit === '$' ? { budget: +x.proposed } : {}), model, l.filter((y) => y !== x && !y.spec.campaignId && !y.done).map((y) => y.spec.name))[0] || ''; if (x.problem) x.selected = false; });
  }
  const skuList = () => { const m = new Map(); S.plan._model.ads.forEach((a) => { if (a.state !== 'archived' && (a.sku || a.asin)) m.set(a.sku || a.asin, { sku: a.sku, asin: a.asin }); }); return [...m.values()].sort((a, b) => String(a.sku || a.asin).localeCompare(String(b.sku || b.asin))); };
  /** One form for everything new: from scratch, or to change what the plan suggests. */
  function createModal(rec) {
    const r = S.plan; const model = r._model; const set = r.settings; const t = r.total; const T1 = set.targetAcos / 100; const suggestion = rec && !rec.custom;
    const camps = model.campaigns.filter((c) => c.state === 'enabled').sort((a, b) => a.name.localeCompare(b.name)); const skus = skuList();
    const bidFor = (m) => round2(Math.min(set.maxBid, Math.max(set.minBid, 0.02, Math.min(m.cpc || t.cpc || 1, m.orders && m.clicks ? m.sales / m.clicks * T1 : t.sales && t.clicks ? t.sales / t.clicks * T1 : Infinity)))); const bid0 = bidFor({});
    const group = () => ({ adGroupId: '', name: '', bid: bid0, products: [], items: [], negatives: [] });
    const d = rec ? JSON.parse(JSON.stringify(rec.spec)) : { id: 'c' + Date.now().toString(36), name: '', campaignId: '', targeting: 'manual', budget: set.harvestBudget, strategy: 'down', portfolioId: '', groups: [group()], pause: [] };
    if (rec && rec.unit === '$') d.budget = +rec.proposed;
    d.groups.forEach((g) => { const l = (g.items || []).map((x) => +x.bid).filter((x) => x > 0); if (!+g.bid && l.length) g.bid = round2(l.reduce((a, x) => a + x, 0) / l.length); });
    const portfolios = [...new Map(model.campaigns.filter((c) => c.row && c.row.portfolioId).map((c) => [c.row.portfolioId, c.portfolio || c.row.portfolioId])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
    const auto = () => /auto/i.test(d.targeting); const camp = () => model.campaigns.find((c) => c.id === d.campaignId); const opt = (v, l, cur) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`;
    // searches that sold and are not an Exact keyword yet
    const exact = new Set(model.targets.filter((x) => x.kind === 'keyword' && x.state === 'enabled' && /exact/i.test(x.matchType)).map((x) => x.keywordText.toLowerCase())); const ideas = [];
    r.terms.filter((x) => x.m.orders > 0 && x.m.acos <= T1 * 1.5 && !exact.has(x.term)).sort((a, b) => b.m.sales - a.m.sales).forEach((x) => { if (ideas.length < 60 && !ideas.some((y) => y.term === x.term)) ideas.push(x); });
    const m = modal(rec ? (d.campaignId ? 'Edit new ads' : 'Edit new campaign') : 'Create campaign or ads', '<div id="crForm"></div><div id="crErr"></div>', `${rec && rec.custom ? '<button class="btn ghost" id="crDel">Delete</button>' : suggestion && rec.edited ? '<button class="btn ghost" id="crBack">Back to the suggestion</button>' : ''}<span class="spacer"></span><button class="btn" data-close>Cancel</button><button class="btn primary" id="crGo">${rec ? 'Save' : 'Add to plan'}</button>`, false, true);
    const form = $('#crForm', m);
    const groupHtml = (g, i) => {
      const c = camp(); const ag = g.adGroupId && model.adGroups.get(g.adGroupId); const shown = ideas.filter((x) => !g.items.some((y) => y.text.toLowerCase() === x.term)).slice(0, 8);
      return `<div class="cr-group"><div class="cr-h"><b>Ad group${d.groups.length > 1 ? ` ${i + 1}` : ''}</b><span class="spacer"></span>${d.groups.length > 1 ? `<button class="linkish" data-gdel="${i}">Remove</button>` : ''}</div>
        <div class="form-grid cr-grid">${c && !suggestion ? `<div class="field"><label>Ad group</label><select class="select" data-g="${i}" data-f="adGroupId">${opt('', '+ New ad group', g.adGroupId)}${c.adGroups.filter((x) => x.state === 'enabled').map((x) => opt(x.id, x.name, g.adGroupId)).join('')}</select></div>` : ''}
          ${g.adGroupId ? (suggestion ? `<div class="field"><label>Ad group</label><div>${esc(g.name)}</div></div>` : '') : `<div class="field"><label>Ad group name</label><input class="input" data-g="${i}" data-f="name" maxlength="255" value="${esc(g.name)}"></div><div class="field"><label>${auto() ? 'Bid' : 'Default bid'}</label><input class="input" type="number" step="0.01" min="0.02" data-g="${i}" data-f="bid" value="${+g.bid || ''}"></div>`}</div>
        <div class="field"><label>Products</label><div class="chips">${g.products.map((p, j) => `<span class="mini-chip">${esc(p.sku || p.asin)}<button data-pdel="${i}|${j}" aria-label="Remove">✕</button></span>`).join('')}</div>
          <div class="cr-add"><input class="input" list="crSkus" data-padd="${i}" placeholder="${ag ? 'Add a SKU to this ad group (optional)' : 'Pick or type a SKU'}"><button class="btn sm" data-pgo="${i}">Add</button></div></div>
        ${auto() ? '' : `<div class="field"><label>Keywords or ASINs</label>
          ${g.items.length ? `<table class="t cr-items"><tbody>${g.items.map((x, j) => `<tr><td><b>${esc(itemText(x))}</b></td><td>${E.isTarget(x) ? '<span class="small muted">product target</span>' : `<select class="select" data-i="${i}|${j}" data-f="match">${['exact', 'phrase', 'broad'].map((k) => opt(k, k[0].toUpperCase() + k.slice(1), String(x.match || 'exact').toLowerCase())).join('')}</select>`}</td><td><input class="input" type="number" step="0.01" min="0.02" data-i="${i}|${j}" data-f="bid" value="${+x.bid || ''}" aria-label="Bid"></td><td><button class="linkish" data-idel="${i}|${j}" aria-label="Remove">✕</button></td></tr>`).join('')}</tbody></table>` : ''}
          <div class="cr-add"><textarea class="input" rows="2" data-kadd="${i}" placeholder="One per line"></textarea><select class="select" data-kmatch="${i}" aria-label="Match type">${['exact', 'phrase', 'broad'].map((k) => opt(k, k[0].toUpperCase() + k.slice(1), 'exact')).join('')}</select><input class="input" type="number" step="0.01" min="0.02" data-kbid="${i}" value="${+g.bid || bid0}" aria-label="Bid"><button class="btn sm" data-kgo="${i}">Add</button></div>
          ${shown.length ? `<div class="small muted" style="margin:10px 0 6px">Searches that sold and are not an Exact keyword yet:</div><div class="chips">${shown.map((x) => `<button class="chip-btn" data-idea="${i}|${esc(x.term)}" title="${int(x.m.orders)} orders, ${pct(x.m.acos, 0)} ACOS">+ ${esc(x.term)}</button>`).join('')}</div>` : ''}</div>`}
        <details class="cr-neg" ${g.negatives.length ? 'open' : ''}><summary>Negative keywords (optional)</summary><textarea class="input" rows="2" data-g="${i}" data-f="negatives" placeholder="Negative exact, one per line">${esc(g.negatives.join('\n'))}</textarea></details></div>`;
    };
    const draw = () => {
      form.innerHTML = `<datalist id="crSkus">${skus.map((x) => `<option value="${esc(x.sku || x.asin)}">${esc(x.sku ? x.asin : '')}</option>`).join('')}</datalist>
        ${suggestion && rec.reason ? `<p class="small muted" style="margin:0 0 14px">${esc(rec.reason)}</p>` : ''}
        ${suggestion ? (d.campaignId ? `<p style="margin:0 0 14px"><b>${esc(d.name)}</b> <span class="muted">existing campaign</span></p>` : '') : `<div class="field"><label>Campaign</label><select class="select" id="crCamp">${opt('', '+ New campaign', d.campaignId)}${camps.map((c) => opt(c.id, `${c.name} (${/auto/i.test(c.targetingType) ? 'Auto' : 'Manual'})`, d.campaignId)).join('')}</select><small>Sponsored Products. A new Sponsored Brands campaign needs a logo, headline and landing page: create it in Amazon Ads.</small></div>`}
        ${d.campaignId ? '' : `<div class="form-grid cr-grid"><div class="field cr-wide"><label>Campaign name</label><input class="input" data-c="name" maxlength="128" value="${esc(d.name)}"></div>
          <div class="field"><label>Targeting</label><select class="select" data-c="targeting">${opt('manual', 'Manual (keywords or ASINs)', d.targeting)}${opt('auto', 'Auto (Amazon finds searches)', d.targeting)}</select></div>
          <div class="field"><label>Daily budget</label><input class="input" type="number" min="1" step="1" data-c="budget" value="${+d.budget || ''}"></div>
          <div class="field"><label>Bid strategy</label><select class="select" data-c="strategy">${Object.entries(STRATEGIES).map(([k, l]) => opt(k, l, d.strategy)).join('')}</select></div>
          ${portfolios.length ? `<div class="field"><label>Portfolio</label><select class="select" data-c="portfolioId">${opt('', 'None', d.portfolioId)}${portfolios.map(([k, l]) => opt(k, l, d.portfolioId)).join('')}</select></div>` : ''}</div>`}
        ${d.groups.map(groupHtml).join('')}<button class="btn sm" id="crMore">+ Another ad group</button>
        ${d.pause && d.pause.length ? `<div class="field" style="margin-top:16px"><label>Pause at the same time in "${esc(rec.campaignName)}"</label>${d.pause.map((x, j) => `<label class="cr-check"><input type="checkbox" class="cb" data-pause="${j}" ${x.off ? '' : 'checked'}> ${esc(x.text)}</label>`).join('')}</div>` : ''}`;
    };
    const addProduct = (i) => { const el = $(`[data-padd="${i}"]`, form); const v = el.value.trim(); if (!v) return true; const p = skus.find((x) => (x.sku || '').toLowerCase() === v.toLowerCase()) || skus.find((x) => (x.asin || '').toLowerCase() === v.toLowerCase()) || (E.isAsin(v.toLowerCase()) && skus.some((x) => x.sku) ? null : { sku: v, asin: '' }); if (!p) { toast('This ASIN is not in the bulk file. Type its SKU instead.', true); return false; } if (!d.groups[i].products.some((x) => (x.sku || x.asin) === (p.sku || p.asin))) d.groups[i].products.push({ sku: p.sku, asin: p.asin }); el.value = ''; return true; };
    const addItems = (i) => { const el = $(`[data-kadd="${i}"]`, form); if (!el) return; const match = $(`[data-kmatch="${i}"]`, form).value; const bid = +$(`[data-kbid="${i}"]`, form).value; el.value.split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean).forEach((text) => addItem(i, text, match, bid)); el.value = ''; };
    const addItem = (i, text, match, bid) => { const g = d.groups[i]; const x = E.isAsin(text.toLowerCase()) ? { text: text.toUpperCase(), expression: `asin="${text.toUpperCase()}"`, bid } : { text: E.kwText(text) || text, match, bid }; if (!g.items.some((y) => y.text.toLowerCase() === x.text.toLowerCase() && y.match === x.match)) g.items.push(x); };
    form.addEventListener('input', (e) => { const el = e.target; const f = el.dataset.f; const num = el.type === 'number'; const v = num ? parseFloat(el.value) || 0 : el.value; if (el.dataset.c) d[el.dataset.c] = v; else if (el.dataset.i) { const [i, j] = el.dataset.i.split('|'); d.groups[i].items[j][f] = v; } else if (el.dataset.g && f !== 'adGroupId') d.groups[el.dataset.g][f] = f === 'negatives' ? v.split(/\n/).map((x) => x.trim()).filter(Boolean) : v; });
    form.addEventListener('change', (e) => {
      const el = e.target; $('#crErr', m).innerHTML = '';
      if (el.id === 'crCamp') { d.campaignId = el.value; const c = camp(); if (c) { d.targeting = /auto/i.test(c.targetingType) ? 'auto' : 'manual'; } d.groups.forEach((g) => { g.adGroupId = ''; }); draw(); } else if (el.dataset.c === 'targeting') draw();
      else if (el.dataset.f === 'adGroupId') { const g = d.groups[el.dataset.g]; g.adGroupId = el.value; g.name = el.value ? model.adGroups.get(el.value).name : ''; draw(); } else if (el.dataset.pause) d.pause[el.dataset.pause].off = !el.checked;
    });
    form.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.dataset.padd !== undefined) { e.preventDefault(); if (addProduct(+e.target.dataset.padd)) draw(); } });
    form.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
      if (b.id === 'crMore') d.groups.push(group()); else if (x.gdel) d.groups.splice(+x.gdel, 1); else if (x.pdel) { const [i, j] = x.pdel.split('|'); d.groups[i].products.splice(+j, 1); } else if (x.pgo) { if (!addProduct(+x.pgo)) return; } else if (x.kgo) addItems(+x.kgo); else if (x.idel) { const [i, j] = x.idel.split('|'); d.groups[i].items.splice(+j, 1); }
      else if (x.idea) { const i = +x.idea.split('|')[0]; const term = x.idea.slice(x.idea.indexOf('|') + 1); addItem(i, term, 'exact', bidFor(ideas.find((y) => y.term === term).m)); } else return; // what is still in the text boxes stays there
      const keep = [...form.querySelectorAll('[data-kadd],[data-padd]')].map((el) => [el.dataset.kadd !== undefined ? `[data-kadd="${el.dataset.kadd}"]` : `[data-padd="${el.dataset.padd}"]`, el.value]); draw(); if (!x.gdel) keep.forEach(([q, v]) => { const el = $(q, form); if (el) el.value = v; });
    });
    const store = async (fields, msg) => {
      Object.assign(S.period, fields); $$('button', m).forEach((b) => { b.disabled = true; });
      try { await api('PATCH', `/api/clients/${S.client.id}/periods/${S.period.id}`, fields); m.remove(); await analyzeCurrent(); render(); toast(msg); } catch (e) { $$('button', m).forEach((b) => { b.disabled = false; }); toast('Could not save: ' + e.message, true); }
    };
    $('#crGo', m).addEventListener('click', async () => {
      for (let i = 0; i < d.groups.length; i++) { if (!addProduct(i)) return; addItems(i); } draw();
      const spec = JSON.parse(JSON.stringify(d)); const c = camp(); if (c) spec.name = c.name; else spec.name = String(spec.name).trim();
      spec.groups.forEach((g) => { g.name = String(g.name || '').trim() || (g.adGroupId ? '' : g.products.length === 1 ? g.products[0].sku || g.products[0].asin : 'Ad group 1'); if (auto()) g.items = []; });
      // what was taken out of the new campaign keeps running where it was
      const has = (x) => spec.groups.some((g) => (x.kind === 'ad' ? g.products.some((p) => (p.sku || p.asin) === x.text) : g.items.some((y) => itemText(y).toLowerCase() === itemText(x).toLowerCase() || y.text === x.text))); spec.pause = (spec.pause || []).filter((x) => !x.off && has(x));
      const errs = E.checkSpec(spec, model, r.recs.filter((x) => x.spec && x !== rec && !x.spec.campaignId && !x.done).map((x) => x.spec.name));
      if (errs.length) { $('#crErr', m).innerHTML = `<div class="notice" style="margin:16px 0 0">${icon('alert')}<span>${errs.map(esc).join('<br>')}</span></div>`; $('#crErr', m).scrollIntoView({ block: 'nearest' }); return; }
      await flushDecisions();
      if (suggestion) store({ decisions: Object.assign({}, S.period.decisions, { [rec.key]: { s: true, spec } }) }, 'Suggestion changed');
      else { const l = (S.period.custom || []).filter((x) => x.id !== spec.id); store({ custom: l.concat([spec]) }, rec ? 'Saved' : 'Added to the plan. Download the bulk file to create it in Amazon.'); }
    });
    const del = $('#crDel', m); if (del) del.addEventListener('click', async () => { await flushDecisions(); store({ custom: (S.period.custom || []).filter((x) => x.id !== d.id) }, 'Removed from the plan'); });
    const back = $('#crBack', m); if (back) back.addEventListener('click', async () => { await flushDecisions(); const dec = Object.assign({}, S.period.decisions); delete dec[rec.key]; store({ decisions: dec }, 'Back to the suggestion'); });
    draw(); const first = $('[data-c="name"]', form); if (first && !rec) setTimeout(() => first.focus(), 30);
  }

  // ------------------------------------------------------------ CAMPAIGNS
  function vCampaigns() {
    const r = S.result; S.ui.openCamp = S.ui.openCamp || null; const type = adType(); const v = adView(); const sbOnly = type === 'sb'; const onT = S.ui.campTab === 'targets';
    const list = onT ? targetRows(type) : v.campaigns; const id = (c) => (c.sb ? 'sb:' + c.name : c.id);
    const recsOf = new Map(); r.recs.forEach((x) => { const k = x.sb ? 'sb:' + x.campaignName : x.campaignId; recsOf.set(k, (recsOf.get(k) || 0) + 1); }); const nRec = (c) => recsOf.get(id(c)) || 0;
    const bar = `<div class="toolbar"><div class="seg">${[['camps', 'Campaigns'], ['targets', 'Keywords & targets']].map(([k, l]) => `<button class="${onT === (k === 'targets') ? 'on' : ''}" data-ctab="${k}">${l}</button>`).join('')}</div>${adSeg(!!r.sb, type)}</div>`;
    if (onT) return bar + targetTable(list, sbOnly) + sbHint();
    const ctr = (c) => (c.sb ? c.m.ctr : c.mBulk.ctr);
    const cols = [
      { k: 'name', label: 'Campaign', sv: (c) => c.name },
      { k: 'budget', label: 'Budget', n: true, sv: (c) => c.budget }, { k: 'util', label: 'Budget use', sv: (c) => c.util },
      { k: 'spend', label: 'Spend', n: true, sv: (c) => c.m.spend }, { k: 'sales', label: 'Sales', n: true, sv: (c) => c.m.sales },
      { k: 'acos', label: 'ACOS', n: true, sv: (c) => (c.m.sales ? c.m.acos : 1e9) }, { k: 'roas', label: 'ROAS', n: true, sv: (c) => c.m.roas },
      { k: 'orders', label: 'Orders', n: true, sv: (c) => c.m.orders },
      ...(sbOnly ? [{ k: 'ntb', label: 'New-to-brand', n: true, sv: (c) => c.ntbPct }, { k: 'tos', label: 'Top of search', n: true, sv: (c) => c.tosIS }] : [{ k: 'ctr', label: 'CTR', n: true, sv: ctr }, { k: 'cvr', label: 'CVR', n: true, sv: (c) => c.m.cvr }]),
      { k: 'cpc', label: 'CPC', n: true, sv: (c) => c.m.cpc }, { k: 'recs', label: 'Actions', n: true, sv: nRec },
    ];
    const rowHtml = (c) => { const open = S.ui.openCamp === id(c); return `<tr style="cursor:pointer" data-camp="${esc(id(c))}">
      <td class="name"><span class="trunc" style="max-width:250px" title="${esc(c.name)}">${open ? '▾' : '▸'} ${esc(c.name)}</span><small>${c.sb && !sbOnly ? sbTag + ' ' : ''}${c.state && c.state !== 'enabled' ? `<span class="tag neutral">${esc(c.state)}</span> ` : ''}${c.sb ? `${c.adGroups.length} ad group${c.adGroups.length === 1 ? '' : 's'}` : `${esc(c.targetingType)} · ${esc(c.strategy)}${c.portfolio ? ' · ' + esc(c.portfolio) : ''}`}</small></td>
      <td class="n">${c.budget ? money(c.budget, 0) : '—'}</td>
      <td>${c.budget ? `<div class="util"><div class="meter"><span style="width:${Math.min(100, c.util * 100)}%;background:${c.util >= r.settings.budgetCapUtil / 100 ? 'var(--serious)' : 'var(--series-1)'}"></span></div><small class="num">${pct(c.util, 0)}</small></div>${c.cappedDays ? `<div class="small muted">${c.cappedDays}/${r.period.coveredDays} days capped</div>` : ''}` : '<span class="muted">—</span>'}</td>
      <td class="n">${money(c.m.spend)}</td><td class="n">${money(c.m.sales)}</td><td class="n">${acosHtml(c.m)}${Math.abs(c.target * 100 - r.settings.targetAcos) > 0.05 ? `<div class="small muted">target ${+(c.target * 100).toFixed(1)}%</div>` : ''}</td><td class="n">${c.m.roas.toFixed(2)}</td>
      <td class="n">${int(c.m.orders)}</td>${sbOnly ? `<td class="n">${c.ntbPct ? pct(c.ntbPct, 0) : '—'}</td><td class="n">${c.tosIS ? pct(c.tosIS) : '—'}</td>` : `<td class="n">${pct(ctr(c), 2)}</td><td class="n">${pct(c.m.cvr)}</td>`}<td class="n">${money(c.m.cpc)}</td>
      <td class="n">${nRec(c) ? `<span class="tag brand">${nRec(c)}</span>` : '<span class="muted">—</span>'}</td></tr>
      ${open ? `<tr class="expand"><td colspan="12">${c.sb ? sbCampDetail(c) : campDetail(c)}</td></tr>` : ''}`; };
    const m = v.m; const b = r.sb;
    const foot = `<td>Total · ${list.length} campaigns</td><td class="n">${money(list.reduce((s, c) => s + (c.state === 'enabled' ? c.budget : 0), 0), 0)}</td><td></td><td class="n">${money(m.spend)}</td><td class="n">${money(m.sales)}</td><td class="n">${acosHtml(m)}</td><td class="n">${m.roas.toFixed(2)}</td><td class="n">${int(m.orders)}</td>${sbOnly ? `<td class="n">${b.ntbPct ? pct(b.ntbPct, 0) : '—'}</td><td class="n">${b.tosIS ? pct(b.tosIS) : '—'}</td>` : `<td class="n">${v.type === 'all' ? '—' : pct(r.totalBulk.ctr, 2)}</td><td class="n">${pct(m.cvr)}</td>`}<td class="n">${money(m.cpc)}</td><td class="n">${list.reduce((s, c) => s + nRec(c), 0)}</td>`;
    const other = r.other.filter((o) => !(r.sb && /brands/i.test(o.type)));
    return `${bar}<div class="card"><div class="card-h"><h3>Campaigns</h3><span class="sub">${r.window.mode === 'window' && !sbOnly ? `Spend, sales and orders: ${winWords(r.window)}. CTR: bulk file. ` : ''}Click a campaign to see its keywords${sbOnly ? '' : ', targets and placements'}</span></div><div class="card-b" style="padding:12px 0 0">${table('camps', cols, list, { rowHtml, foot, sortKey: 'spend' })}</div></div>
      ${other.length ? `<div class="card mt"><div class="card-h"><h3>Other ad types in this bulk file</h3><span class="sub">bulk file totals, shown for reference</span></div><div class="card-b">${table('other', [{ k: 't', label: 'Ad type', v: (o) => o.type }, { k: 'c', label: 'Campaigns', n: true, v: (o) => o.campaigns }, { k: 'e', label: 'Enabled', n: true, v: (o) => o.enabled }, { k: 'i', label: 'Impressions', n: true, f: (o) => int(o.m.impressions) }, { k: 's', label: 'Spend', n: true, f: (o) => money(o.m.spend) }, { k: 'sa', label: 'Sales', n: true, f: (o) => money(o.m.sales) }], other)}</div></div>` : ''}${sbHint()}`;
  }
  /** Every keyword and target, Sponsored Products and Sponsored Brands in one list. */
  function targetRows(type) {
    const r = S.result; const plan = planByTarget();
    const sp = type === 'sb' ? [] : r._model.targets.filter((t) => t.state !== 'archived').map((t) => ({ name: t.text, match: t.kind === 'keyword' ? t.matchType : 'target', camp: t.campaignName, state: t.state, bid: t.effBid, m: t.m, plan: plan.get('#' + (t.keywordId || t.targetId)) }));
    return type === 'sp' || !r.sb ? sp : sp.concat(r.sb.keywords.map((k) => ({ sb: true, name: k.keyword, match: k.matchType, camp: k.campaignName, state: k.state, bid: k.bid, m: k.m, ntb: k.ntbPct, tos: k.tosIS, plan: plan.get(sbKey(k)) })));
  }
  function targetTable(list, sbOnly) {
    const cols = [
      { k: 'kw', label: 'Keyword / target', sv: (k) => k.name, f: (k) => `<b>${esc(k.name)}</b> <span class="small muted">${esc(String(k.match || '').toLowerCase())}</span>${k.state && k.state !== 'enabled' ? ` <span class="tag neutral">${esc(k.state)}</span>` : ''}<small class="trunc muted" style="max-width:300px" title="${esc(k.camp)}">${k.sb && !sbOnly ? sbTag + ' ' : ''}${esc(k.camp)}</small>` },
      { k: 'b', label: 'Bid', n: true, sv: (k) => k.bid || 0, f: (k) => (k.bid ? money(k.bid) : '—') },
      { k: 'i', label: 'Impr.', n: true, sv: (k) => k.m.impressions, f: (k) => int(k.m.impressions) }, { k: 'c', label: 'Clicks', n: true, sv: (k) => k.m.clicks, f: (k) => int(k.m.clicks) },
      { k: 's', label: 'Spend', n: true, sv: (k) => k.m.spend, f: (k) => money(k.m.spend) }, { k: 'sa', label: 'Sales', n: true, sv: (k) => k.m.sales, f: (k) => money(k.m.sales) },
      { k: 'o', label: 'Orders', n: true, sv: (k) => k.m.orders, f: (k) => int(k.m.orders) }, { k: 'a', label: 'ACOS', n: true, sv: (k) => (k.m.sales ? k.m.acos : 1e9), f: (k) => acosHtml(k.m) },
      ...(sbOnly ? [{ k: 'ntb', label: 'New-to-brand', n: true, sv: (k) => k.ntb, f: (k) => (k.ntb ? pct(k.ntb, 0) : '—') }, { k: 'tos', label: 'Top of search', n: true, sv: (k) => k.tos, f: (k) => (k.tos ? pct(k.tos, 0) : '—') }] : []),
      { k: 'cpc', label: 'CPC', n: true, sv: (k) => k.m.cpc, f: (k) => money(k.m.cpc) }, { k: 'x', label: 'Suggested', f: (k) => planCell(k.plan) },
    ];
    return `<div class="card"><div class="card-h"><h3>Keywords & targets</h3><span class="sub">${int(list.length)} in all campaigns</span></div><div class="card-b" style="padding:12px 0 0">${table('targets', cols, list, { pageSize: 50, sortKey: 's' })}</div></div>`;
  }
  function sbCampDetail(c) {
    const plan = planByTarget(); const ks = S.result.sb.keywords.filter((k) => k.campaignName === c.name);
    return `<div class="small" style="font-weight:700;margin-bottom:8px">Keywords & targets</div><table class="t"><thead><tr><th>Keyword</th><th class="n">Bid</th><th class="n">Clicks</th><th class="n">Spend</th><th class="n">Sales</th><th class="n">ACOS</th><th class="n">New-to-brand</th><th class="n">Top of search</th><th>Suggested</th></tr></thead><tbody>${ks.map((k) => `<tr><td><b>${esc(k.keyword)}</b><div class="small muted">${esc(k.matchType.toLowerCase())}${k.state ? ' · ' + esc(k.state) : ''}</div></td><td class="n">${k.bid ? money(k.bid) : '—'}</td><td class="n">${int(k.m.clicks)}</td><td class="n">${money(k.m.spend)}</td><td class="n">${money(k.m.sales)}</td><td class="n">${acosHtml(k.m)}</td><td class="n">${k.ntbPct ? pct(k.ntbPct, 0) : '—'}</td><td class="n">${k.tosIS ? pct(k.tosIS, 0) : '—'}</td><td>${planCell(plan.get(sbKey(k)))}</td></tr>`).join('') || '<tr><td colspan="9" class="muted">No keywords in the reports for these dates.</td></tr>'}</tbody></table>`;
  }
  function campDetail(c) {
    const model = S.result._model; const targets = model.targets.filter((t) => t.campaignId === c.id);
    const plan = planByTarget();
    return `<div class="grid" style="gap:18px"><div><div class="small" style="font-weight:700;margin-bottom:8px">Targets & keywords</div><table class="t"><thead><tr><th>Target</th><th class="n">Bid</th><th class="n">Clicks</th><th class="n">Spend</th><th class="n">Sales</th><th class="n">ACOS</th><th>Suggested</th></tr></thead><tbody>${targets.map((t) => `<tr><td><b>${esc(t.text)}</b><div class="small muted">${t.kind === 'keyword' ? esc(t.matchType) : 'auto'} · ${esc(t.state)}</div></td><td class="n">${money(t.effBid)}</td><td class="n">${int(t.m.clicks)}</td><td class="n">${money(t.m.spend)}</td><td class="n">${money(t.m.sales)}</td><td class="n">${acosHtml(t.m)}</td><td>${planCell(plan.get('#' + (t.keywordId || t.targetId)))}</td></tr>`).join('') || '<tr><td colspan="7" class="muted">No targets</td></tr>'}</tbody></table></div>
      <div><div class="small" style="font-weight:700;margin-bottom:8px">Placements</div><table class="t"><thead><tr><th>Placement</th><th class="n">Adj.</th><th class="n">Clicks</th><th class="n">Spend</th><th class="n">Sales</th><th class="n">ACOS</th></tr></thead><tbody>${c.placements.map((p) => `<tr><td>${esc(p.placement)}</td><td class="n">+${p.percentage}%</td><td class="n">${int(p.m.clicks)}</td><td class="n">${money(p.m.spend)}</td><td class="n">${money(p.m.sales)}</td><td class="n">${acosHtml(p.m)}</td></tr>`).join('')}</tbody></table>
      <div class="small muted" style="margin-top:10px">SKUs: ${c.skus.map(esc).join(', ') || '—'} · ${c.negatives} negatives</div></div></div>`;
  }
  function pCampaigns() { $$('[data-ctab]').forEach((b) => b.addEventListener('click', () => { S.ui.campTab = b.dataset.ctab; rerenderView(); })); $$('[data-camp]').forEach((tr) => tr.addEventListener('click', () => { S.ui.openCamp = S.ui.openCamp === tr.dataset.camp ? null : tr.dataset.camp; rerenderView(); })); }

  // ------------------------------------------------------------ SEARCH TERMS
  const TERM_TAGS = { Winner: 'good', 'Profitable-ish': 'info', Unprofitable: 'serious', Wasted: 'crit', Watch: 'warn', Learning: 'neutral' };
  function termsFiltered() {
    const u = S.ui; const q = u.termQ.toLowerCase();
    return adView().terms.filter((t) => {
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
    const r = S.result; const v = adView(); const list = termsFiltered();
    const recMap = new Map(); r.recs.forEach((x) => { const k = CATS[x.category].of || x.category; if (['harvest', 'negative'].includes(k)) recMap.set(`${x.campaignName}|${x.target}|${k}`, x); });
    const tabs = [['all', 'All', v.terms.length], ['winners', 'Converting', v.terms.filter((t) => t.m.orders).length], ['wasted', 'Clicks, no orders', v.terms.filter((t) => !t.m.orders && t.m.clicks).length], ['watch', 'Watch list', v.terms.filter((t) => t.tag === 'Watch' || t.tag === 'Wasted').length], ['asin', 'ASINs', v.terms.filter((t) => t.isAsin).length]];
    const cols = [
      { k: 'term', label: 'Search term', sv: (t) => t.term, f: (t) => `<b>${esc(t.term)}</b>${t.sb && v.type === 'all' ? ' ' + sbTag : ''}${t.isAsin ? ' <span class="tag info">ASIN</span>' : ''}` },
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
      { k: 'act', label: 'Planned action', f: (t) => { const h = recMap.get(`${t.campaignName}|${t.term}|harvest`); const n = recMap.get(`${t.campaignName}|${t.term}|negative`); return [h ? `<span class="tag good">${icon('harvest')}Harvest${isFinite(+h.proposed) ? ' ' + money(+h.proposed) : ''}</span>` : '', n && !h ? `<span class="tag crit">${icon('negative')}Negate</span>` : ''].join(' ') || '<span class="muted">—</span>'; } },
    ];
    const tot = E.derive(list.reduce((a, t) => E.addM(a, t.m), E.emptyM()));
    return `${r.sb && r.sb.hasTerms ? `<div class="toolbar">${adSeg(true, v.type)}</div>` : ''}<div class="toolbar"><div class="seg">${tabs.map(([k, l, c]) => `<button class="${S.ui.termTab === k ? 'on' : ''}" data-ttab="${k}">${l}<span class="c">${c}</span></button>`).join('')}</div>
      <select class="select" id="termCamp"><option value="">All campaigns</option>${v.campaigns.map((c) => `<option ${S.ui.termCamp === c.name ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
      <div class="search">${icon('terms')}<input class="input" id="termQ" placeholder="Filter search terms…" value="${esc(S.ui.termQ)}"></div><span class="spacer"></span>
      <button class="btn sm" data-act="export-terms">${icon('download')} Export CSV</button></div>
      <div class="grid g-4" style="margin-bottom:14px">${[['Terms shown', int(list.length)], ['Spend', money(tot.spend)], ['Sales', money(tot.sales)], ['ACOS', tot.sales ? pct(tot.acos) : '—']].map(([l, v]) => `<div class="card kpi"><div class="lbl">${l}</div><div class="val num" style="font-size:21px">${v}</div></div>`).join('')}</div>
      <div class="card">${table('terms', cols, list, { pageSize: 50, sortKey: 'spend', empty: v.type === 'sb' && !r.sb.hasTerms ? 'This Sponsored Brands report has keywords only. See them under Campaigns → Keywords & targets.' : undefined })}</div>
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
      ...(r.products.some((p) => p.margin) ? [{ k: 'pf', label: 'Profit after ads', n: true, sv: (p) => (p.profit === null ? -1e9 : p.profit), f: (p) => (p.profit === null ? '<span class="muted">—</span>' : `<b style="color:var(--${p.profit >= 0 ? 'good' : 'crit'})">${money(p.profit)}</b><div class="small muted">${pct(p.margin, 0)} margin</div>`) }] : []),
      { k: 'st', label: 'Economics', f: (p) => (!p.m.orders ? (p.m.spend > 0 ? '<span class="tag warn">No orders yet</span>' : '<span class="muted">—</span>') : p.m.cpc > p.breakEvenCpc * 1.2 ? `<span class="tag crit">${icon('alert')}CPC ${money(p.m.cpc - p.breakEvenCpc)} too high</span>` : p.m.cpc < p.breakEvenCpc * 0.8 ? '<span class="tag good">Room to scale</span>' : '<span class="tag info">On target</span>') },
    ];
    return `<div class="card"><div class="card-h"><h3>Advertised products</h3><span class="sub">"Max CPC at target" = AOV x target ACOS x conversion rate: the most a click can cost while staying at target.</span></div><div class="card-b" style="padding:12px 0 0">${table('prods', cols, r.products, { sortKey: 's' })}</div></div>
      <div class="card mt"><div class="card-h"><h3>Spend vs sales by product</h3><span class="spacer"></span>${legend([['Sales', cssVar('--series-1')], ['Spend', cssVar('--series-2')]])}</div><div class="card-b"><div class="chart-wrap"><canvas id="chProd"></canvas></div></div></div>`;
  }
  function pProducts() {
    const ps = S.result.products; const b = chartBase();
    mkChart('chProd', { type: 'bar', data: { labels: ps.map((p) => p.sku), datasets: [barDs('Sales', ps.map((p) => p.m.sales), cssVar('--series-1'), { borderWidth: { top: 2 } }), barDs('Spend', ps.map((p) => p.m.spend), cssVar('--series-2'), { borderWidth: { top: 2 } })] },
      options: Object.assign(b, { plugins: Object.assign(b.plugins, { tooltip: Object.assign(b.plugins.tooltip, { callbacks: { label: (c) => ` ${c.dataset.label}: ${money(c.parsed.y)}` } }) }), scales: Object.assign(b.scales, { y: Object.assign(b.scales.y, { ticks: { callback: (v) => moneyTick(v) } }) }) }) });
  }

  // ------------------------------------------------------------ TRENDS & HISTORY
  function vTrends() {
    const spW = weekly('sp'); const sbW = weekly('sb'); const rg = historyRange();
    const anySum = spW.concat(sbW).some((b) => b.kind === 'summary' && b.days > 7);
    const onlySum = spW.concat(sbW).length && spW.concat(sbW).every((b) => b.kind === 'summary');
    const sumNote = anySum ? `<p class="small muted" style="margin:10px 0 0">${icon('info').replace('<svg', '<svg width="13" height="13" style="vertical-align:-2px"')} Paler bars are summary reports: Amazon gives one total for their whole date range, so they are shown as a weekly average. For a real week-by-week view, download search term reports with <b>Time unit: Daily</b>.</p>` : '';
    const wkTable = (id, list) => table(id, [
      { k: 'w', label: 'Dates', sv: (b) => b.start, f: (b) => `<b>${b.kind === 'week' ? 'Week of ' + fmtDateY(b.week) : bucketLabel(b)}</b>${b.kind === 'summary' ? `<small class="muted">summary report · ${b.days} days</small>` : b.days < 7 ? `<small class="muted">${b.days} day${b.days === 1 ? '' : 's'} so far</small>` : ''}` },
      { k: 's', label: 'Spend', n: true, sv: (b) => b.m.spend, f: (b) => money(b.m.spend) }, { k: 'sa', label: 'Sales', n: true, sv: (b) => b.m.sales, f: (b) => money(b.m.sales) },
      { k: 'a', label: 'ACOS', n: true, sv: (b) => (b.m.sales ? b.m.acos : 1e9), f: (b) => acosHtml(b.m) }, { k: 'o', label: 'Orders', n: true, sv: (b) => b.m.orders, f: (b) => int(b.m.orders) },
    ], list.slice().reverse(), { maxH: 420 });
    const hist = spW.length || sbW.length ? `<div class="card"><div class="card-h"><h3>${onlySum ? 'Timeline' : 'Weekly timeline'}</h3><span class="sub">all uploaded reports · ${fmtDate(rg.start)} – ${fmtDateY(rg.end)}${onlySum ? '' : ' · weeks start Monday'}</span></div><div class="card-b">
        <div class="grid ${sbW.length ? 'g-2' : ''}" style="gap:20px">
          <div><div class="tl-h"><b>Sponsored Products</b>${legend([['Sales', cssVar('--series-1')], ['Spend', cssVar('--series-2')]])}</div><div class="chart-wrap sm"><canvas id="chTlSp"></canvas></div></div>
          ${sbW.length ? `<div><div class="tl-h"><b>Sponsored Brands</b>${legend([['Sales', cssVar('--series-1')], ['Spend', cssVar('--series-2')]])}</div><div class="chart-wrap sm"><canvas id="chTlSb"></canvas></div></div>` : ''}
        </div>
        <div class="tl-h" style="margin-top:18px"><b>ACOS over time</b>${legend([['Sponsored Products', cssVar('--series-7')]].concat(sbW.length ? [['Sponsored Brands', cssVar('--series-3')]] : []).concat([['Target', cssVar('--text-3')]]))}</div><div class="chart-wrap sm"><canvas id="chTlAcos"></canvas></div>
        ${sumNote}
      </div></div>
      <div class="grid ${sbW.length && spW.length ? 'g-2' : ''} mt">
        ${spW.length ? `<div class="card"><div class="card-h"><h3>Sponsored Products ${onlySum ? 'by report' : 'week by week'}</h3></div><div class="card-b" style="padding:12px 0 0">${wkTable('weeksSp', spW)}</div></div>` : ''}
        ${sbW.length ? `<div class="card"><div class="card-h"><h3>Sponsored Brands ${sbW.every((b) => b.kind === 'summary') ? 'by report' : 'week by week'}</h3></div><div class="card-b" style="padding:12px 0 0">${wkTable('weeksSb', sbW)}</div></div>` : ''}
      </div>` : '';
    if (!S.period) return hist;
    const ps = byData(S.periods.filter((p) => p.summary));
    const cols = [
      { k: 'p', label: 'Period', f: (p) => `<b>${esc(periodLabel(p))}</b>${p.id === S.period.id ? ' <span class="tag brand">viewing</span>' : ''}` },
      { k: 's', label: 'Spend', n: true, f: (p) => money(p.summary.spend) }, { k: 'sa', label: 'Sales', n: true, f: (p) => money(p.summary.sales) },
      { k: 'a', label: 'ACOS', n: true, f: (p) => acosHtml(p.summary) }, { k: 'r', label: 'ROAS', n: true, f: (p) => (+p.summary.roas).toFixed(2) },
      { k: 'o', label: 'Orders', n: true, f: (p) => int(p.summary.orders) }, { k: 'c', label: 'CPC', n: true, f: (p) => money(p.summary.cpc) },
      { k: 'cv', label: 'CVR', n: true, f: (p) => pct(p.summary.cvr) }, { k: 'h', label: 'Health', n: true, f: (p) => (p.summary.health !== undefined ? p.summary.health : '—') },
      { k: 'x', label: '', f: (p) => (p.id === S.period.id ? '' : `<button class="btn sm" data-open-period="${p.id}">Open</button>`) },
    ];
    if (ps.length < 2) return hist + (hist ? '<div class="card mt">' : '<div class="card">') + `<div class="empty"><div class="ic">${icon('trends')}</div><h3>Period comparisons start with your second upload</h3><p>${hist ? 'The weekly timeline above uses every report in the history. ' : ''}From the second bulk-file upload on, this page also compares spend, sales, ACOS and account health across upload periods.${hist ? '' : ' Add past search term reports under Upload Data → Past reports to see a weekly timeline here now.'}</p>${isAdmin() ? `<button class="btn primary" data-view-go="upload">${icon('upload')} Upload data</button>` : ''}</div></div>
      <div class="card mt">${table('periods', cols, ps.slice().reverse())}</div>`;
    return hist + `<div class="grid g-2 mt"><div class="card"><div class="card-h"><h3>Spend & sales by upload period</h3><span class="spacer"></span>${legend([['Sales', cssVar('--series-1')], ['Spend', cssVar('--series-2')]])}</div><div class="card-b"><div class="chart-wrap"><canvas id="chTrend1"></canvas></div></div></div>
      <div class="card"><div class="card-h"><h3>ACOS by period</h3><span class="spacer"></span>${legend([['ACOS', cssVar('--series-7')], ['Target', cssVar('--text-3')]])}</div><div class="card-b"><div class="chart-wrap"><canvas id="chTrend2"></canvas></div></div></div></div>
      <div class="grid g-2 mt"><div class="card"><div class="card-h"><h3>Orders by period</h3></div><div class="card-b"><div class="chart-wrap sm"><canvas id="chTrend3"></canvas></div></div></div>
      <div class="card"><div class="card-h"><h3>Account health by period</h3></div><div class="card-b"><div class="chart-wrap sm"><canvas id="chTrend4"></canvas></div></div></div></div>
      <div class="card mt"><div class="card-h"><h3>All periods</h3></div><div class="card-b" style="padding:12px 0 0">${table('periods', cols, ps.slice().reverse())}</div></div>`;
  }
  function pTrends() {
    const money$ = { callbacks: { label: (c) => ` ${c.dataset.label}: ${money(c.parsed.y)}` } };
    const tgt = (S.client.settings && S.client.settings.targetAcos) || E.DEFAULT_SETTINGS.targetAcos;
    const spW = weekly('sp'); const sbW = weekly('sb');
    // canvas cannot read color-mix(): turn the hex series colour into rgba
    const pale = (c) => { const h = String(c).trim().replace('#', ''); if (!/^[0-9a-f]{6}$/i.test(h)) return c; return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},0.38)`; };
    const bars = (id, list) => {
      const b = chartBase(); const k = list.map(perWeek);
      const col = (c) => list.map((x) => (x.kind === 'summary' && x.days > 7 ? pale(c) : c));
      const tip = { callbacks: { title: (it) => { const x = list[it[0].dataIndex]; return x.kind === 'week' ? 'Week of ' + fmtDateY(x.week) : `${bucketLabel(x)} (summary report)`; },
        label: (c) => { const x = list[c.dataIndex]; return ` ${c.dataset.label}: ${money(c.parsed.y)}${x.kind === 'summary' && x.days > 7 ? ` per week (${money(c.dataset.label === 'Sales' ? x.m.sales : x.m.spend)} in ${x.days} days)` : ''}`; } } };
      mkChart(id, { type: 'bar', data: { labels: list.map((x) => bucketLabel(x, true)), datasets: [barDs('Sales', list.map((x, i) => +(x.m.sales * k[i]).toFixed(2)), cssVar('--series-1'), { backgroundColor: col(cssVar('--series-1')), borderWidth: { top: 2 } }), barDs('Spend', list.map((x, i) => +(x.m.spend * k[i]).toFixed(2)), cssVar('--series-2'), { backgroundColor: col(cssVar('--series-2')), borderWidth: { top: 2 } })] },
        options: Object.assign(b, { plugins: Object.assign(b.plugins, { tooltip: Object.assign(b.plugins.tooltip, tip) }), scales: Object.assign(b.scales, { y: Object.assign(b.scales.y, { ticks: { callback: (v) => moneyTick(v) } }) }) }) });
    };
    if (spW.length) bars('chTlSp', spW); if (sbW.length) bars('chTlSb', sbW);
    const pos = (x) => (x.kind === 'week' ? x.week : x.start); // same x position as the bars above
    const starts = [...new Set(spW.concat(sbW).map(pos))].sort();
    if (starts.length) {
      const at = (list) => { const mp = new Map(list.map((x) => [pos(x), x.m])); return starts.map((d) => { const m = mp.get(d); return m && m.sales ? +(m.acos * 100).toFixed(1) : null; }); };
      const b = chartBase();
      const lbl = (d) => { const x = spW.concat(sbW).find((y) => pos(y) === d); return x ? bucketLabel(x, true) : fmtDate(d); };
      mkChart('chTlAcos', { type: 'line', data: { labels: starts.map(lbl), datasets: (spW.length ? [lineDs('Sponsored Products', at(spW), cssVar('--series-7'), { pointRadius: 3, spanGaps: true, tension: 0 })] : []).concat(sbW.length ? [lineDs('Sponsored Brands', at(sbW), cssVar('--series-3'), { pointRadius: 3, spanGaps: true, tension: 0 })] : []).concat([lineDs('Target', starts.map(() => tgt), cssVar('--text-3'), { borderWidth: 1.5, pointHoverRadius: 0, borderDash: [4, 4] })]) },
        options: Object.assign(b, { plugins: Object.assign(b.plugins, { tooltip: Object.assign(b.plugins.tooltip, { callbacks: { label: (c) => ` ${c.dataset.label}: ${c.parsed.y === null ? '—' : c.parsed.y + '%'}` } }) }), scales: Object.assign(b.scales, { y: Object.assign(b.scales.y, { ticks: { callback: (v) => v + '%' } }) }) }) });
    }
    if (!S.period) return;
    const ps = byData(S.periods.filter((p) => p.summary)); if (ps.length < 2) return;
    const labels = ps.map((p) => (p.start ? fmtDate(p.start) + '–' + fmtDate(p.end) : periodLabel(p)));
    let b = chartBase();
    mkChart('chTrend1', { type: 'bar', data: { labels, datasets: [barDs('Sales', ps.map((p) => p.summary.sales), cssVar('--series-1'), { borderWidth: { top: 2 } }), barDs('Spend', ps.map((p) => p.summary.spend), cssVar('--series-2'), { borderWidth: { top: 2 } })] }, options: Object.assign(b, { plugins: Object.assign(b.plugins, { tooltip: Object.assign(b.plugins.tooltip, money$) }), scales: Object.assign(b.scales, { y: Object.assign(b.scales.y, { ticks: { callback: (v) => moneyTick(v) } }) }) }) });
    b = chartBase();
    mkChart('chTrend2', { type: 'line', data: { labels, datasets: [lineDs('ACOS', ps.map((p) => +(p.summary.acos * 100).toFixed(1)), cssVar('--series-7'), { pointRadius: 4 }), lineDs('Target', ps.map(() => tgt), cssVar('--text-3'), { borderWidth: 1.5, pointHoverRadius: 0 })] }, options: Object.assign(b, { plugins: Object.assign(b.plugins, { tooltip: Object.assign(b.plugins.tooltip, { callbacks: { label: (c) => ` ${c.dataset.label}: ${c.parsed.y}%` } }) }), scales: Object.assign(b.scales, { y: Object.assign(b.scales.y, { ticks: { callback: (v) => v + '%' } }) }) }) });
    b = chartBase();
    mkChart('chTrend3', { type: 'bar', data: { labels, datasets: [barDs('Orders', ps.map((p) => p.summary.orders), cssVar('--series-1'), { borderWidth: { top: 2 } })] }, options: b });
    b = chartBase();
    mkChart('chTrend4', { type: 'line', data: { labels, datasets: [lineDs('Health', ps.map((p) => p.summary.health), cssVar('--series-3'), { pointRadius: 4 })] }, options: Object.assign(b, { scales: Object.assign(b.scales, { y: Object.assign(b.scales.y, { max: 100 }) }) }) });
  }

  // ------------------------------------------------------------ CLIENT REPORT
  function vReport() {
    const r = S.result; const sel = r.recs.filter((x) => (x.selected || x.done) && !x.infoOnly); // the client report covers applied and planned changes
    const cnt = (c) => sel.filter((x) => viewCat(x) === c).length; const v = adView('all');
    const ai = (S.period.ai && S.period.ai.client) || '';
    const top = v.terms.filter((t) => t.m.orders).sort((a, b) => b.m.sales - a.m.sales).slice(0, 8);
    const changes = [
      ['bid', 'Bid optimisations', 'Raised bids on profitable targets and lowered them where ACOS ran above target.'],
      ['harvest', 'New exact-match keywords', 'Converting customer searches moved into dedicated manual campaigns.'],
      ['negative', 'Negative keywords', 'Blocked searches that spent without converting, and isolated the harvested terms.'],
      ['placement', 'Placement adjustments', 'Shifted bid boosts toward the placements that convert.'],
      ['budget', 'Budget changes', 'Funded profitable campaigns that were running out of budget.'],
      ['productAd', 'Product ad changes', 'Paused products losing money in shared ad groups.'],
      ['create', 'New campaigns and ads', 'Keywords and products that hardly got clicks now have a budget of their own.'],
    ].filter(([k]) => cnt(k));
    return `<div class="toolbar no-print"><span class="muted small">A ready-to-share summary of this period. Use Print to save it as a PDF.</span><span class="spacer"></span><button class="btn" data-act="export-plan">${icon('file')} Export plan (.xlsx)</button><button class="btn primary" data-act="print">${icon('print')} Print / Save PDF</button></div>
    <div class="report">
      <div class="report-head"><img src="/img/logo-white.png" alt="PRIME AMZ" style="height:58px;width:auto;position:relative;z-index:1"><span style="width:1px;align-self:stretch;background:rgba(255,255,255,.25);position:relative;z-index:1"></span>
        <div style="position:relative;z-index:1"><h2>${esc(S.client.name)}: Advertising Performance Review</h2><p>${r.sb ? 'Sponsored Products & Sponsored Brands' : 'Sponsored Products'} · ${esc(winLabel() || periodLabel(S.period))} · Prepared by PRIME AMZ · Ads Intelligence</p></div></div>
      <div class="report-body">
        <h3>Performance at a glance</h3>
        ${kpiTiles(r, compareBase('all'), false, v)}
        ${v.daily.length ? `<h3>Daily sales and spend</h3><div style="display:flex;justify-content:flex-end;margin-bottom:6px">${legend([['Sales', cssVar('--series-1')], ['Spend', cssVar('--series-2')]])}</div><div class="chart-wrap sm"><canvas id="chRep"></canvas></div>` : ''}
        <h3>Summary</h3>
        <div class="ai-box">${aiHtml(ai || ruleSummary())}</div>
        <h3>Highlights</h3>
        <div class="insights">${r.insights.slice(0, 5).map(insightHtml).join('')}</div>
        ${changes.length ? `<h3>Optimisations this cycle</h3><div class="change-list">${changes.map(([k, t, d]) => `<div class="change-item"><b class="num" style="color:var(--brand)">${cnt(k)}</b><div><strong>${t}</strong>${d}</div></div>`).join('')}</div>` : ''}
        <h3>Campaign performance</h3>
        <div class="table-wrap" style="border:1px solid var(--border)"><table class="t"><thead><tr><th>Campaign</th><th class="n">Spend</th><th class="n">Sales</th><th class="n">ACOS</th><th class="n">ROAS</th><th class="n">Orders</th></tr></thead><tbody>${v.campaigns.map((c) => `<tr><td class="name">${esc(c.name)}${c.sb ? ' ' + sbTag : ''}</td><td class="n">${money(c.m.spend)}</td><td class="n">${money(c.m.sales)}</td><td class="n">${acosHtml(c.m)}</td><td class="n">${c.m.roas.toFixed(2)}</td><td class="n">${int(c.m.orders)}</td></tr>`).join('')}</tbody></table></div>
        ${r.sb ? `<h3>By ad type</h3>${adTypeCard(r).replace('card mt', 'card').replace(/<div class="card-h">[^]*?<\/div>/, '')}
        ${r.sb.keywords.length ? `<h3>Top Sponsored Brands keywords</h3><div class="table-wrap" style="border:1px solid var(--border)"><table class="t"><thead><tr><th>Keyword</th><th class="n">Spend</th><th class="n">Sales</th><th class="n">ACOS</th><th class="n">Orders</th><th class="n">New-to-brand</th></tr></thead><tbody>${r.sb.keywords.slice(0, 8).map((k) => `<tr><td><b>${esc(k.keyword)}</b> <span class="small muted">${esc(k.matchType.toLowerCase())}</span></td><td class="n">${money(k.m.spend)}</td><td class="n">${money(k.m.sales)}</td><td class="n">${acosHtml(k.m)}</td><td class="n">${int(k.m.orders)}</td><td class="n">${k.ntbPct ? pct(k.ntbPct, 0) : '—'}</td></tr>`).join('')}</tbody></table></div>` : ''}` : ''}
        ${top.length ? `<h3>Top converting customer searches</h3><div class="table-wrap" style="border:1px solid var(--border)"><table class="t"><thead><tr><th>Search term</th><th class="n">Clicks</th><th class="n">Spend</th><th class="n">Sales</th><th class="n">ACOS</th></tr></thead><tbody>${top.map((t) => `<tr><td><b>${esc(t.term)}</b></td><td class="n">${int(t.m.clicks)}</td><td class="n">${money(t.m.spend)}</td><td class="n">${money(t.m.sales)}</td><td class="n">${acosHtml(t.m)}</td></tr>`).join('')}</tbody></table></div>` : ''}
        <p class="small muted" style="margin-top:26px">Report generated ${new Date().toLocaleDateString('en-US', { dateStyle: 'medium' })} · Target ACOS ${r.settings.targetAcos}% · Source: Amazon Ads bulk file, Sponsored Products search term ${r.window.mode === 'window' ? `reports (${esc(winLabel())})` : 'report'}${r.sb ? ' and Sponsored Brands report' : ''}.</p>
      </div>
    </div>`;
  }
  function pReport() {
    const r = adView('all'); if (!r.daily.length) return; const b = chartBase(); b.animation = false;
    mkChart('chRep', { type: 'line', data: { labels: r.daily.map((d) => fmtDate(d.date)), datasets: [lineDs('Sales', r.daily.map((d) => +d.sales.toFixed(2)), cssVar('--series-1')), lineDs('Spend', r.daily.map((d) => +d.spend.toFixed(2)), cssVar('--series-2'))] }, options: Object.assign(b, { plugins: Object.assign(b.plugins, { tooltip: Object.assign(b.plugins.tooltip, { callbacks: { label: (c) => ` ${c.dataset.label}: ${money(c.parsed.y)}` } }) }), scales: Object.assign(b.scales, { y: Object.assign(b.scales.y, { ticks: { callback: (v) => moneyTick(v) } }) }) }) });
  }

  // ------------------------------------------------------------ UPLOAD
  const KIND_LABEL = { bulk: 'Bulk file', st: 'SP search term report', sb: 'Sponsored Brands report', tg: 'Targeting report' };
  const sumSpend = (rows) => rows.reduce((a, r) => E.addM(a, r.m), E.emptyM());
  function fileDesc(f) {
    if (f.kind === 'bulk') { const sbN = f.sb ? f.sb.entities.filter((e) => /keyword|targeting/i.test(e.entity)).length : 0; return `${f.entities.length} rows · ${new Set(f.entities.filter((e) => e.entity === 'Campaign').map((e) => e.campaignId)).size} SP campaigns${f.embeddedST ? ` · ${f.embeddedST.length} search-term rows` : ''}${sbN ? ` · ${sbN} SB keywords` : ''}`; }
    if (f.kind === 'tg') return `Targeting · ${int(new Set(f.rows.filter((x) => x.targeting).map((x) => x.targetId || `${x.campaignName}|${x.adGroupName}|${x.targeting}|${x.matchType}`)).size)} keywords / targets${f.rows.some((x) => x.sb) ? ' (SP + SB)' : ''} · ${f.startDate ? `${fmtDateY(f.startDate)} – ${fmtDateY(f.endDate)}` : 'no dates'}`;
    return `${f.format === 'unified' ? 'New combined report · ' : ''}${f.kind === 'sb' ? (f.hasTerms ? 'SB search terms' : 'SB keywords') + ' · ' : ''}${int(f.rows.length)} rows · ${f.startDate ? `${fmtDateY(f.startDate)} – ${fmtDateY(f.endDate)}` : 'no dates'}`;
  }
  function coverageStrip() {
    const rg = historyRange(); if (!rg) return '';
    const n = 91; const end = rg.end; const start = E.addDays(end, -(n - 1));
    const row = (type) => {
      const set = new Set();
      S.reports.filter((r) => r.type === type).forEach((r) => { for (let d = r.start > start ? r.start : start; d <= r.end && d <= end; d = E.addDays(d, 1)) set.add(d); });
      let cells = ''; for (let i = 0; i < n; i++) { const d = E.addDays(start, i); cells += `<i class="${set.has(d) ? 'on ' + type : ''}" title="${fmtDateY(d)}${set.has(d) ? '' : ' · no report'}"></i>`; }
      return `<div class="cov-row"><span>${REPORT_LABEL[type]}</span><div class="cov-cells">${cells}</div><b class="num">${set.size}<small> / ${n} days</small></b></div>`;
    };
    return `<div class="cov">${row('sp')}${row('sb')}${S.reports.some((r) => r.type === 'tg') ? row('tg') : ''}<div class="cov-axis"><span>${fmtDateY(start)}</span><span>${fmtDateY(end)}</span></div></div>`;
  }
  function historyCard() {
    const admin = isAdmin();
    // how many days of each report count once overlaps are resolved
    const usedDays = {}; const combined = {};
    ['sp', 'sb', 'tg'].forEach((t) => { const rg = historyRange(t); if (!rg) return; const c = historyDaily(t, rg.start, rg.end); (c.used || []).forEach((u) => { usedDays[u.id] = u.days; }); combined[t] = { m: E.derive(c.rows.reduce((a, r) => E.addM(a, r.m), E.emptyM())), days: c.coveredDays, rg, sum: S.reports.filter((r) => r.type === t).reduce((a, r) => a + r.total.spend, 0) }; });
    const cols = [
      { k: 't', label: 'Report', sv: (r) => r.type, f: (r) => `<span class="tag ${r.type === 'sb' ? 'info' : r.type === 'tg' ? 'good' : 'brand'}">${REPORT_LABEL[r.type]}</span>${r.format === 'unified' ? ` <span class="tag neutral" title="Amazon's new ${r.type === 'tg' ? 'Targeting' : 'combined Search term'} report${r.account ? ' · ' + esc(r.account) : ''}">new format</span>` : ''}<small class="trunc muted" style="max-width:260px" title="${esc(r.fileName)}${r.account ? ' · ' + esc(r.account) : ''}">${esc(r.fileName || '—')}</small>` },
      { k: 'd', label: 'Dates', sv: (r) => r.start, f: (r) => `${fmtDate(r.start)} – ${fmtDateY(r.end)}<small class="muted">${r.days} day${r.days === 1 ? '' : 's'}</small>` },
      { k: 'n', label: 'Rows', n: true, sv: (r) => r.rows, f: (r) => int(r.rows) },
      { k: 'du', label: 'Days used', n: true, sv: (r) => usedDays[r.id] || 0, f: (r) => { const u = usedDays[r.id] || 0; return u === r.days ? `<span class="muted">all ${u}</span>` : `<span class="tag ${u ? 'warn' : 'neutral'}" title="${u ? `${r.days - u} of its days are taken from a finer or newer report` : 'Every day is covered by a finer or newer report'}">${u} of ${r.days}</span>`; } },
      { k: 's', label: 'Spend', n: true, sv: (r) => r.total.spend, f: (r) => money(r.total.spend) },
      { k: 'sa', label: 'Sales', n: true, sv: (r) => r.total.sales, f: (r) => money(r.total.sales) },
      { k: 'a', label: 'ACOS', n: true, sv: (r) => (r.total.sales ? r.total.spend / r.total.sales : 1e9), f: (r) => acosHtml(E.derive(Object.assign(E.emptyM(), r.total))) },
      { k: 'u', label: 'Added', sv: (r) => r.uploadedAt, f: (r) => `${new Date(r.uploadedAt).toLocaleDateString()}<small class="muted">${r.periodId ? 'with a period' : 'past report'}</small>` },
    ].concat(admin ? [{ k: 'x', label: '', f: (r) => `<button class="btn sm danger" data-del-report="${r.id}" aria-label="Delete report">${icon('trash')}</button>` }] : []);
    return `<div class="card mt"><div class="card-h"><h3>${icon('calendar').replace('<svg', '<svg width="16" height="16" style="color:var(--brand)"')} Report history</h3><span class="sub">${S.reports.length} report${S.reports.length === 1 ? '' : 's'} · used by the 7 / 14 / 30 / 60 / 90-day windows and the weekly timeline</span></div>
      <div class="card-b">${S.reports.length ? coverageStrip() + combinedNote(combined) : '<p class="muted small" style="margin:0">No reports yet. Search term and Sponsored Brands reports uploaded with a period, or on their own as past reports, appear here.</p>'}</div>
      ${S.reports.length ? `<div class="card-b" style="padding:0">${table('history', cols, S.reports, { sortKey: 'd', maxH: 460 })}</div>` : ''}</div>`;
  }
  function combinedNote(combined) {
    const parts = Object.entries(combined).map(([t, c]) => `<b>${REPORT_LABEL[t]}</b>: ${money(c.m.spend)} spend, ${money(c.m.sales)} sales over ${c.days} day${c.days === 1 ? '' : 's'}${Math.abs(c.sum - c.m.spend) > 0.5 ? ` <span class="muted">(the reports add up to ${money(c.sum)}; ${money(c.sum - c.m.spend)} is overlap, counted once)</span>` : ''}`);
    return parts.length ? `<p class="small" style="margin:12px 0 0">${icon('check').replace('<svg', '<svg width="13" height="13" style="color:var(--good);vertical-align:-2px"')} History totals with overlapping days counted once. ${parts.join(' · ')}</p>` : '';
  }
  function vUpload() {
    if (!S.client) return emptyState('Create an account first', 'Each account keeps its own upload history and settings.', '<button class="btn primary" data-act="new-client">+ Create account</button>');
    const u = S.upload; const full = u.mode !== 'reports';
    const zone = (k, title, hint, opt) => { const f = u[k]; return `<label class="drop ${f ? 'done' : ''}" data-drop="${k}"><input type="file" accept=".xlsx,.xls,.csv" data-file="${k}"><div class="ic">${f ? icon('check') : icon(k === 'sb' ? 'brands' : 'upload')}</div><h4>${f ? esc(f.fileName) : title}${!f && opt ? ' <span class="opt">optional</span>' : ''}</h4><p>${f ? fileDesc(f) : hint}</p></label>`; };
    const st = u.st; const bd = E.fileDates(u.bulk && u.bulk.fileName) || ['', ''];
    const upStart = (st && st.startDate) || u.start || bd[0]; const upEnd = (st && st.endDate) || u.end || bd[1];
    const lbl = u.label !== undefined ? u.label : (upStart && upEnd ? `${fmtDate(upStart)} – ${fmtDateY(upEnd)}` : '');
    const seg = `<div class="seg" role="tablist">${[['full', 'Full review · bulk + reports'], ['reports', 'Past reports only']].map(([k, l]) => `<button class="${u.mode === k ? 'on' : ''}" data-upmode="${k}">${l}</button>`).join('')}</div>`;
    let body; let side;
    if (full) {
      body = `<div class="grid g-2">${zone('bulk', 'Bulk operations file', 'Amazon Ads → Bulk operations (.xlsx). Required.')}${zone('st', 'Search term report', 'Sponsored Products search term report, or Amazon\'s new combined "Search term" report (fills both report boxes). Recommended.', true)}${zone('sb', 'Sponsored Brands report', 'Sponsored Brands → Keyword or Search term (.xlsx or .csv). Filled automatically by the new combined report.', true)}${zone('tg', 'Targeting report', 'Amazon\'s new Targeting report (SP + SB keywords and targets). Gives every keyword its own bid history.', true)}</div>
        <div class="form-grid" style="margin-top:18px">
          <div class="field"><label>Period label</label><input class="input" id="upLabel" value="${esc(lbl)}" placeholder="e.g. Dec 1 – Dec 14, 2026"></div>
          <div class="field"><label>Start date</label><input class="input" type="date" id="upStart" value="${esc(upStart)}"></div>
          <div class="field"><label>End date</label><input class="input" type="date" id="upEnd" value="${esc(upEnd)}"></div>
        </div>
        <div style="display:flex;gap:10px;margin-top:18px;align-items:center"><button class="btn primary" id="upGo" ${u.bulk ? '' : 'disabled'}>${icon('sparkle')} Analyze & save period</button>${u.bulk || u.st || u.sb || u.tg ? '<button class="btn ghost" id="upReset">Clear</button>' : ''}<span class="small muted">${u.bulk ? '' : 'Add the bulk file to continue.'}</span></div>`;
      // enough days to join up with the history, with a week of overlap for late sales; the plan uses up to 60
      const last = historyRange('sp'); const days = last && E.daysBetween(last.end, isoDay(new Date())) <= 23 ? 30 : 60;
      side = `<div class="card"><div class="card-h"><h3>How to optimise</h3></div><div class="card-b"><ol class="steps">
        <li>Amazon Ads → <b>Bulk operations</b>: last 14 days, with Sponsored Products, Sponsored Brands and search term data ticked.</li>
        <li>Amazon Ads → <b>Reporting</b>: Search term report and Targeting report, last ${days} days, Time unit <b>Daily</b>. Repeated days are counted once.</li>
        <li>Drop the files here and press <b>Analyze</b>.</li>
        <li>Review the Action Plan, download its bulk file and upload it to Amazon.</li>
        <li>When Amazon has processed it, press <b>Mark as done</b>, so the next plan can wait for results and learn from them.</li>
      </ol><p class="small muted" style="margin-top:14px">Do this whenever you like: daily, weekly or monthly. The plan only changes what has enough new data.</p></div></div>`;
    } else {
      const rows = u.staged.map((f, i) => { const m = sumSpend(f.rows); const ov = S.reports.filter((r) => r.type === typeOf(f.kind) && overlaps(r, f.startDate, f.endDate)).length;
        return `<tr><td><span class="tag ${f.kind === 'sb' ? 'info' : f.kind === 'tg' ? 'good' : 'brand'}">${REPORT_LABEL[typeOf(f.kind)]}</span>${f.format === 'unified' ? ' <span class="tag neutral" title="Amazon\'s new combined Search term report">new format</span>' : ''}<small class="trunc muted" style="max-width:280px">${esc(f.fileName)}</small></td><td>${fmtDate(f.startDate)} – ${fmtDateY(f.endDate)}<small class="muted">${E.daysBetween(f.startDate, f.endDate)} days</small></td><td class="n">${int(f.rows.length)}</td><td class="n">${money(m.spend)}</td><td class="n">${money(m.sales)}</td><td>${ov ? `<span class="tag warn" title="Days covered twice are counted once: a daily report beats a summary, a shorter report beats a longer one, then the newest upload wins">Overlaps ${ov} report${ov > 1 ? 's' : ''}</span>` : '<span class="tag good">New dates</span>'}</td><td><button class="btn sm ghost" data-unstage="${i}" aria-label="Remove">✕</button></td></tr>`; }).join('');
      body = `<label class="drop" data-drop="staged"><input type="file" accept=".xlsx,.xls,.csv" multiple data-file="staged"><div class="ic">${icon('calendar')}</div><h4>Drop past report files</h4><p>Amazon's new Search term and Targeting reports, or the older Sponsored Products search term and Sponsored Brands keyword / search term reports. Any date range (daily, weekly or monthly), several files at once. No bulk file needed.</p></label>
        ${u.staged.length ? `<div class="table-wrap mt" style="border:1px solid var(--border)"><table class="t"><thead><tr><th>Report</th><th>Dates</th><th class="n">Rows</th><th class="n">Spend</th><th class="n">Sales</th><th>History</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
        <div style="display:flex;gap:10px;margin-top:16px;align-items:center"><button class="btn primary" id="repGo">${icon('upload')} Add ${u.staged.length} report${u.staged.length > 1 ? 's' : ''} to history</button><button class="btn ghost" id="repReset">Clear</button></div>` : ''}`;
      side = `<div class="card"><div class="card-h"><h3>How past reports are used</h3></div><div class="card-b"><ol class="steps">
        <li>Upload as many past reports as you have. Each one is stored by date in this account's report history.</li>
        <li>The Action Plan uses the last 60 days of them on its own. For charts and tables, pick the dates in the top bar.</li>
        <li>Overlapping dates are never counted twice. Each day is taken from one report: daily rows first, then the shorter report, then the newest upload. A monthly report that overlaps a 14-day report has that report's numbers subtracted, search term by search term, and keeps only the rest.</li>
        <li>The bulk file still comes from the latest full review: its IDs and current bids are what the changes are written against.</li>
      </ol></div></div>`;
    }
    return `<div class="grid g-main">
      <div class="card"><div class="card-h"><h3>Upload data for ${esc(S.client.name)}</h3><span class="spacer"></span>${seg}</div><div class="card-b">${body}</div></div>
      ${side}
    </div>${historyCard()}`;
  }
  function pUpload() {
    $$('[data-upmode]').forEach((b) => b.addEventListener('click', () => { S.upload.mode = b.dataset.upmode; rerenderView(); }));
    $$('[data-file]').forEach((inp) => inp.addEventListener('change', async () => { for (const f of [...inp.files]) await readFile(f, true); rerenderView(); }));
    $$('[data-drop]').forEach((z) => {
      z.addEventListener('dragover', (e) => { e.preventDefault(); z.classList.add('over'); });
      z.addEventListener('dragleave', () => z.classList.remove('over'));
      z.addEventListener('drop', async (e) => { e.preventDefault(); z.classList.remove('over'); for (const f of [...e.dataTransfer.files]) await readFile(f, true); rerenderView(); });
    });
    const lab = $('#upLabel'); if (lab) lab.addEventListener('input', () => { S.upload.label = lab.value; });
    ['upStart', 'upEnd'].forEach((id) => { const el = $('#' + id); if (el) el.addEventListener('change', () => { S.upload[id === 'upStart' ? 'start' : 'end'] = el.value; }); });
    const go = $('#upGo'); if (go) go.addEventListener('click', savePeriod);
    const rs = $('#upReset'); if (rs) rs.addEventListener('click', () => { S.upload = { mode: 'full', staged: S.upload.staged, clientId: S.upload.clientId }; rerenderView(); });
    const rg = $('#repGo'); if (rg) rg.addEventListener('click', saveReports);
    const rr = $('#repReset'); if (rr) rr.addEventListener('click', () => { S.upload.staged = []; rerenderView(); });
    $$('[data-unstage]').forEach((b) => b.addEventListener('click', () => { S.upload.staged.splice(+b.dataset.unstage, 1); rerenderView(); }));
    $$('[data-del-report]').forEach((b) => b.addEventListener('click', async () => {
      const r = S.reports.find((x) => x.id === b.dataset.delReport); if (!r) return;
      if (!confirm(`Delete ${REPORT_LABEL[r.type]} report ${r.fileName || ''} (${r.start} – ${r.end}) from the history?`)) return;
      try { await api('DELETE', `/api/clients/${S.client.id}/reports/${r.id}`); delete S.repCache[r.id]; await refreshReports(); toast('Report deleted'); render(); } catch (e) { toast(e.message, true); }
    }));
  }
  async function refreshReports() { S.reports = await api('GET', `/api/clients/${S.client.id}/reports`); await analyzeCurrent(); }
  async function readFile(file, quiet) {
    try {
      const buf = await file.arrayBuffer();
      const wb = E.readBook(XLSX, new Uint8Array(buf), file.name);
      const parsed = E.parseWorkbook(XLSX, wb, file.name);
      const u = S.upload;
      if (parsed.format === 'unified' && parsed.kind === 'st') return addUnified(parsed, file.name, quiet);
      if (parsed.kind === 'tg') { const other = S.reports.find((r) => r.account && parsed.account && r.account !== parsed.account); if (other) toast(`Check the account: ${file.name} is from "${parsed.account}", earlier reports here are from "${other.account}".`, true); }
      if (u.mode === 'reports') {
        if (parsed.kind === 'bulk') throw new Error(`${file.name} is a bulk file. Switch to "Full review" to upload it.`);
        if (!parsed.startDate) throw new Error(`${file.name} has no Start/End Date columns. Download the report again with the Daily or Summary time unit.`);
        if (!parsed.rows.length) throw new Error(`${file.name} has no data rows.`);
        if (u.staged.some((x) => x.fileName === parsed.fileName && x.startDate === parsed.startDate && x.endDate === parsed.endDate)) { toast(`${file.name} is already in the list`); return; }
        u.staged.push(parsed);
      } else { u[parsed.kind] = parsed; delete u.label; }
      toast(`${KIND_LABEL[parsed.kind]} detected: ${file.name}`);
      if (!quiet) rerenderView();
    } catch (e) { toast(e.message, true); }
  }
  /** Amazon's new combined Search term report: its SP rows act as the SP report, its SB rows as the SB report. */
  function addUnified(parsed, name, quiet) {
    const u = S.upload; const sb = parsed.sb; const sp = Object.assign({}, parsed); delete sp.sb;
    if (!sp.rows.length && !sb) { toast(`${name} has no data rows.`, true); return; }
    const other = S.reports.find((r) => r.account && parsed.account && r.account !== parsed.account);
    if (other) toast(`Check the account: ${name} is from "${parsed.account}", earlier reports here are from "${other.account}".`, true);
    if (u.mode === 'reports') {
      [sp.rows.length ? sp : null, sb].filter(Boolean).forEach((f) => { if (!u.staged.some((x) => x.fileName === f.fileName && x.kind === f.kind && x.startDate === f.startDate)) u.staged.push(f); });
    } else { if (sp.rows.length) u.st = sp; if (sb) u.sb = sb; delete u.label; }
    if (!other) toast(`New Amazon search term report detected: ${int(sp.rows.length)} Sponsored Products rows${sb ? `, ${int(sb.rows.length)} Sponsored Brands rows` : ''}${parsed.account ? ` · ${parsed.account}` : ''}`);
    if (!quiet) rerenderView();
  }
  /**
   * Is a file from another account? Compares its campaigns with this client's earlier bulk files and with the
   * other clients'. Returns a question to confirm, or '' when it fits.
   */
  async function accountDoubt(what, list) {
    const camps = (k) => [...new Set(list.map((x) => x[k]).filter(Boolean))]; const ids = camps('campaignId'); const names = camps('campaignName'); if (!ids.length && !names.length) return '';
    let m; try { m = await api('POST', `/api/clients/${S.client.id}/match`, { ids, names }); } catch { return ''; }
    const elsewhere = m.other && m.other.shared > m.shared; const none = m.known > 0 && m.shared === 0;
    if (!m.total || !(none || (elsewhere && m.shared < m.total * 0.5))) return '';
    return `This ${what} looks like it is from another account.\n\n${m.known ? `${m.shared || 'None'} of its ${m.total} campaigns ${m.shared === 1 ? 'is' : 'are'} in ${S.client.name}'s earlier bulk files` : `${S.client.name} has no bulk file yet`}${m.other ? `, and ${m.other.shared} ${m.other.shared === 1 ? 'is' : 'are'} in ${m.other.name}` : ''}.\n\nAdd it to ${S.client.name} anyway?`;
  }
  async function savePeriod() {
    const u = S.upload; const btn = $('#upGo'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Analyzing…';
    try {
      const camps = u.bulk.entities.concat((u.bulk.sb && u.bulk.sb.entities) || []).filter((e) => e.entity === 'Campaign');
      let doubt = await accountDoubt('bulk file', camps);
      // the reports against the bulk file they come with
      const nk = (x) => String(x || '').trim().toLowerCase(); const inBulk = new Set(camps.flatMap((e) => ['#' + e.campaignId, nk(e.campaignName)]));
      [['search term report', u.st], ['Sponsored Brands report', u.bulk.sb && u.bulk.sb.entities.length ? u.sb : null], ['Targeting report', u.tg]].forEach(([l, f]) => {
        if (doubt || !f || !f.rows.length) return; const names = [...new Set(f.rows.filter((r) => !r.sb || (u.bulk.sb && u.bulk.sb.entities.length)).map((r) => r.campaignName))];
        if (names.length && !f.rows.some((r) => inBulk.has('#' + r.campaignId) || inBulk.has(nk(r.campaignName)))) doubt = `The ${l} and the bulk file don't belong together: none of its ${names.length} campaigns are in the bulk file. They are probably from different accounts (e.g. US and CA).\n\nSave them anyway?`;
      });
      if (doubt && !confirm(doubt)) { btn.disabled = false; btn.innerHTML = `${icon('sparkle')} Analyze & save period`; return; }
      const settings = Object.assign({}, E.DEFAULT_SETTINGS, S.client.settings || {});
      const res = E.analyze({ bulk: u.bulk, st: u.st || null, settings });
      const m = res.total;
      const start = $('#upStart').value || (u.st && u.st.startDate) || ''; const end = $('#upEnd').value || (u.st && u.st.endDate) || '';
      const summary = { spend: m.spend, sales: m.sales, orders: m.orders, clicks: m.clicks, impressions: m.impressions, units: m.units, acos: m.acos === Infinity ? 0 : m.acos, roas: m.roas, cpc: m.cpc, ctr: m.ctr, cvr: m.cvr, aov: m.aov, health: res.health, recs: res.recs.length, wasted: res.wastedSpend };
      if (u.sb && !u.sb.startDate) throw new Error('The Sponsored Brands report has no Start/End Date columns. Download it again with the Daily or Summary time unit.');
      const p = await api('POST', `/api/clients/${S.client.id}/periods`, { label: $('#upLabel').value.trim(), start, end, files: { bulk: u.bulk.fileName, st: u.st ? u.st.fileName : null, sb: u.sb ? u.sb.fileName : null, tg: u.tg ? u.tg.fileName : null }, bulk: u.bulk, st: u.st || null, sb: u.sb || null, tg: u.tg || null, summary });
      S.upload = { mode: 'full', staged: [], clientId: S.client.id };
      [S.periods, S.reports] = await Promise.all([api('GET', `/api/clients/${S.client.id}/periods`), api('GET', `/api/clients/${S.client.id}/reports`)]);
      await selectPeriod(p.id);
      S.view = 'overview'; toast('Period saved and analysed'); render();
    } catch (e) { toast(e.message, true); btn.disabled = false; btn.innerHTML = `${icon('sparkle')} Analyze & save period`; }
  }
  async function saveReports() {
    const btn = $('#repGo'); btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Saving…';
    let ok = 0;
    try {
      while (S.upload.staged.length) {
        const f = S.upload.staged[0]; const doubt = await accountDoubt(`report (${f.fileName})`, f.rows);
        if (doubt && !confirm(doubt)) { S.upload.staged.shift(); continue; }
        await api('POST', `/api/clients/${S.client.id}/reports`, { type: typeOf(f.kind), fileName: f.fileName, start: f.startDate, end: f.endDate, currency: f.currency, format: f.format, account: f.account, rows: f.rows });
        S.upload.staged.shift(); ok++;
      }
    } catch (e) { toast(e.message, true); }
    try { await refreshReports(); } catch (e) { toast(e.message, true); }
    if (ok) toast(`${ok} report${ok > 1 ? 's' : ''} added to the history. The Action Plan now uses them.`);
    render();
  }

  // ------------------------------------------------------------ SETTINGS
  const SETTING_FIELDS = [
    ['targetAcos', 'Target ACOS', '%', 'The ACOS every rule optimises toward.'],
    ['targetStep', 'Step per round', '%', 'How far ACOS is brought down at a time. At 100% ACOS, 10% aims for 90% first, then lower, until the target. A higher number is faster but costs more sales.'],
    ['roundCut', 'Most spend cut per round', '%', 'While a campaign is above target, at most this part of its spend is cut within 7 days. The rest waits for the next round.'],
    ['minBid', 'Minimum bid', '$', 'Bids are not cut below this. A bid that is lower already stays there, and campaigns with placement boosts may go lower.'], ['maxBid', 'Maximum bid', '$', 'Bids are not raised above this.'],
    ['maxBidUp', 'Max bid increase per cycle', '%', 'Caps each raise. Adjusts by up to 40% as the plan learns whether raises pay off.'], ['maxBidDown', 'Max bid decrease per cycle', '%', 'Caps each cut. Gets smaller when the plan learns that cuts cost sales, never larger.'],
    ['waitDays', 'Wait after a change', 'days', 'A changed bid is left alone until it has 10 clicks, at most this long.'], ['settleDays', 'Newest days left out', 'days', 'Amazon adds sales to the last days for a while, so they look worse than they are. Needs daily reports.'],
    ['negMinClicks', 'Negative: minimum clicks', '', 'Never negate a search term on fewer clicks than this.'],
    ['negConfidence', 'Negative: confidence', '%', 'How sure the data must be that a term converts below break-even (for target ACOS at its own cost per click) before it is negated. 80% ≈ spend of 1.6x one allowed sale with no order; 90% ≈ 2.3x.'],
    ['harvestMinOrders', 'Harvest: minimum orders', '', 'Orders a search term needs before it moves into a manual Exact campaign. One sale is often chance.'],
    ['harvestMaxAcosMultiple', 'Harvest: max ACOS', 'x target', 'Only harvest terms with ACOS at or below this multiple of target.'],
    ['harvestBudget', 'New campaign daily budget', '$', 'Budget for each new campaign. Test campaigns can start lower, Exact campaigns get more when their searches need it.'],
    ['lowImpressions', 'Low-visibility threshold', 'impr.', 'Targets under this many impressions per period get a small bid raise.'],
    ['budgetCapUtil', 'Budget-capped at', '%', 'Average daily spend ÷ budget at or above this counts as budget-capped.'],
    ['placementMaxPct', 'Max placement adjustment', '%', 'Upper limit for placement bid boosts.'],
  ];
  function vSettings() {
    if (!S.client) return emptyState('No account selected', 'Create an account first.', '<button class="btn primary" data-act="new-client">+ Create account</button>');
    const s = Object.assign({}, E.DEFAULT_SETTINGS, rulesV2(S.client.settings || {}));
    return `<div class="card"><div class="card-h"><h3>Account</h3></div><div class="card-b"><div class="form-grid">
        <div class="field"><label>Account name</label><input class="input" id="setName" value="${esc(S.client.name)}"></div>
        <div class="field"><label>Brand terms (never negated)</label><input class="input" id="setBrand" value="${esc(s.brandTerms)}" placeholder="flowshot, pickleball flow"><small>Comma-separated. Searches containing these, joined or split ("flow shot") or misspelled by a letter, are never negated, and brand keyword bids are cut by at most 10% per cycle.</small></div>
      </div></div></div>
      ${clientLoginCard()}
      <div class="card mt"><div class="card-h"><h3>Optimisation rules</h3><span class="sub">Saved per account · applied to every period</span><span class="spacer"></span><button class="btn sm ghost" id="setDefaults">Reset to defaults</button></div><div class="card-b"><div class="form-grid">
        ${SETTING_FIELDS.map(([k, l, unit, help]) => `<div class="field"><label for="set_${k}">${l}</label><div class="with-unit"><input class="input num" type="number" step="any" min="0" id="set_${k}" value="${s[k]}">${unit ? `<span>${unit === '$' ? curSymbol() : unit}</span>` : ''}</div><small>${help}</small></div>`).join('')}
      </div><div style="margin-top:18px;display:flex;gap:10px"><button class="btn primary" id="setSave">Save & re-analyze</button></div></div></div>
      ${targetsCard(s)}
      <div class="card mt"><div class="card-h"><h3>Uploaded periods</h3></div><div class="card-b" style="padding:12px 0 0">${table('setPeriods', [
        { k: 'l', label: 'Period', f: (p) => `<b>${esc(periodLabel(p))}</b>` }, { k: 'f', label: 'Files', f: (p) => `<span class="small muted">${esc((p.files && p.files.bulk) || '')}${p.files && p.files.st ? '<br>' + esc(p.files.st) : ''}</span>` },
        { k: 'u', label: 'Uploaded', f: (p) => new Date(p.uploadedAt).toLocaleString() }, { k: 'x', label: '', f: (p) => `<button class="btn sm danger" data-del-period="${p.id}">${icon('trash')} Delete</button>` }], S.periods, { empty: 'No uploads yet' })}</div></div>
      <div class="card mt"><div class="card-h"><h3>Backup</h3><span class="sub" id="bkInfo"></span></div><div class="card-b"><p class="small muted" style="margin:0 0 12px">One file with every account's uploads, reports, plans, history and logins. Keep it somewhere private, e.g. once a month.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn" href="/api/backup" id="bkGet" download>${icon('download')} Download backup</a><label class="btn ghost" style="cursor:pointer">${icon('upload')} Restore from a backup<input type="file" id="bkPut" accept=".gz" hidden></label></div></div></div>
      <div class="card mt" style="border-color:var(--crit-soft)"><div class="card-h"><h3>Danger zone</h3></div><div class="card-b"><button class="btn danger" id="delClient">${icon('trash')} Delete account and all its data</button></div></div>`;
  }
  /** Own target ACOS per campaign and margin per product: both optional, empty = the client's target. */
  function targetsCard(s) {
    const r = S.result; if (!r) return ''; const sb = new Map(); ((S.period.bulk.sb && S.period.bulk.sb.entities) || []).forEach((e) => { if (e.entity === 'Campaign') sb.set(e.campaignId, e); });
    const camps = r.campaigns.filter((c) => c.state === 'enabled' || (s.campaignTargets || {})[c.id]).map((c) => ({ id: c.id, name: c.name, sub: c.m.sales ? pct(c.m.acos) + ' ACOS' : 'no sales', t: c.ownTarget ? '' : c.target }))
      .concat([...sb.values()].filter((e) => e.state === 'enabled').map((e) => ({ id: e.campaignId, name: e.campaignName, sub: 'Sponsored Brands' })));
    const line = (attr, id, title, sub, v, ph) => `<label class="tgt-row"><span><b class="trunc" title="${esc(title)}">${esc(title)}</b><small class="muted">${esc(sub)}</small></span><span class="with-unit"><input class="input num" type="number" step="any" min="0" max="500" ${attr}="${esc(id)}" value="${v > 0 ? v : ''}" placeholder="${ph}" aria-label="${esc(title)}"><span>%</span></span></label>`;
    return `<div class="card mt"><div class="card-h"><h3>Targets per campaign and product margins</h3><span class="sub">Optional. Empty uses the ${s.targetAcos}% target</span></div><div class="card-b"><div class="grid g-2">
      <div><h4 class="tgt-h">Target ACOS per campaign</h4><div class="tgt-list">${camps.map((c) => line('data-ct', c.id, c.name, c.sub, +(s.campaignTargets || {})[c.id], c.t ? +(c.t * 100).toFixed(1) : s.targetAcos)).join('') || '<p class="small muted">No enabled campaigns.</p>'}</div></div>
      <div><h4 class="tgt-h">Margin before ads, per product</h4><div class="tgt-list">${r.products.filter((p) => p.sku).map((p) => line('data-pm', p.sku, p.sku, p.asin, +(s.productMargins || {})[p.sku], '—')).join('') || '<p class="small muted">No products in this bulk file.</p>'}</div>
        <p class="small muted" style="margin:10px 0 0">Price minus product cost, fees and shipping, as % of the price. When it is below the target, the plan aims for the margin instead, so ads don't lose money on a sale.</p></div>
      </div><div style="margin-top:16px"><button class="btn primary" data-save-settings>Save & re-analyze</button></div></div></div>`;
  }
  /** Each client has its own read-only login that opens only this account. */
  function clientLoginCard() {
    const l = S.client.login;
    return `<div class="card mt"><div class="card-h"><h3>View-only login</h3><span class="sub">${l ? `Active: ${esc(l.username)} · password set ${new Date(l.updatedAt).toLocaleDateString()}` : 'Not set up'}</span></div><div class="card-b">
      <p class="small muted" style="margin:0 0 12px">A read-only login that opens only ${esc(S.client.name)}. Other accounts, the internal AI review, uploads, settings and bulk downloads stay hidden.</p>
      <div class="form-grid"><div class="field"><label for="clUser">Username</label><input class="input" id="clUser" autocomplete="off" value="${esc(l ? l.username : '')}" placeholder="e.g. ${esc(fileSafe(S.client.name).toLowerCase())}"></div>
        <div class="field"><label for="clPass">${l ? 'New password' : 'Password'}</label><input class="input" id="clPass" type="text" autocomplete="off" spellcheck="false" placeholder="at least 8 characters"><small>Send it yourself: it cannot be shown again. ${l ? 'Changing it signs them out.' : ''}</small></div></div>
      <div style="margin-top:14px;display:flex;gap:10px"><button class="btn primary" id="clSave">${l ? 'Change login' : 'Create login'}</button>${l ? '<button class="btn danger" id="clRemove">Remove login</button>' : ''}</div></div></div>`;
  }
  function pSettings() {
    if (!S.client) return;
    const setLogin = (c) => { delete S.client.login; Object.assign(S.client, c); rerenderView(); };
    $('#clSave').addEventListener('click', async () => {
      try { setLogin(await api('PUT', `/api/clients/${S.client.id}/login`, { username: $('#clUser').value, password: $('#clPass').value })); toast(`View-only login "${S.client.login.username}" saved. It opens only ${S.client.name}.`); } catch (e) { toast(e.message, true); }
    });
    if ($('#clRemove')) $('#clRemove').addEventListener('click', async () => {
      if (!confirm(`Remove the view-only login for ${S.client.name}? They are signed out right away.`)) return;
      try { setLogin(await api('DELETE', `/api/clients/${S.client.id}/login`)); toast('View-only login removed'); } catch (e) { toast(e.message, true); }
    });
    $$('#setSave, [data-save-settings]').forEach((b) => b.addEventListener('click', async () => {
      const s = Object.assign({}, S.client.settings || {});
      SETTING_FIELDS.forEach(([k]) => { const v = parseFloat($('#set_' + k).value); if (isFinite(v)) s[k] = v; });
      s.brandTerms = $('#setBrand').value; s.rulesVersion = 3; delete s.negCpaMultiple;
      [['ct', 'campaignTargets'], ['pm', 'productMargins']].forEach(([a, k]) => { const o = Object.assign({}, s[k]); $$(`[data-${a}]`).forEach((el) => { const v = parseFloat(el.value); if (v > 0) o[el.dataset[a]] = v; else delete o[el.dataset[a]]; }); s[k] = o; });
      try {
        const c = await api('PUT', `/api/clients/${S.client.id}`, { name: $('#setName').value, settings: s });
        Object.assign(S.client, c); renderClientSelect(); await analyzeCurrent(); toast('Settings saved. Analysis updated.'); render();
      } catch (e) { toast(e.message, true); }
    }));
    const info = () => api('GET', '/api/backup/info').then((x) => { const el = $('#bkInfo'); if (el) el.textContent = x.at ? `Last download ${new Date(x.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}` : 'Not downloaded yet'; }).catch(() => {});
    info(); $('#bkGet').addEventListener('click', () => setTimeout(info, 4000));
    $('#bkPut').addEventListener('change', async (e) => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      if (prompt(`Restoring replaces ALL accounts, uploads and history with the contents of ${f.name}.\n\nType RESTORE to continue.`) !== 'RESTORE') return;
      try {
        const res = await fetch('/api/restore', { method: 'POST', headers: { 'Content-Type': 'application/gzip' }, body: f }); const j = await res.json().catch(() => ({})); if (!res.ok) throw new Error(j.error || `Error ${res.status}`);
        S.clients = await api('GET', '/api/clients'); await selectClient(S.clients[0] && S.clients[0].id); S.view = 'overview'; render(); toast(`Restored ${j.clients} account${j.clients === 1 ? '' : 's'} from the backup of ${new Date(j.at).toLocaleDateString()}`);
      } catch (err) { toast(err.message, true); }
    });
    $('#setDefaults').addEventListener('click', () => { SETTING_FIELDS.forEach(([k]) => { $('#set_' + k).value = E.DEFAULT_SETTINGS[k]; }); });
    $$('[data-del-period]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Delete this upload, its reports, its saved selections and its part of the applied history? This cannot be undone.')) return;
      await api('DELETE', `/api/clients/${S.client.id}/periods/${b.dataset.delPeriod}`);
      await selectClient(S.client.id); toast('Period deleted'); render();
    }));
    $('#delClient').addEventListener('click', async () => {
      const name = prompt(`Type the account name to confirm deletion: ${S.client.name}`); if (name !== S.client.name) return;
      await api('DELETE', `/api/clients/${S.client.id}`);
      S.clients = S.clients.filter((c) => c.id !== S.client.id); await selectClient(S.clients[0] && S.clients[0].id); S.view = 'overview'; toast('Account deleted'); render();
    });
  }

  // ------------------------------------------------------------ modals
  function modal(title, body, foot, narrow, keep) { // keep: a click beside it does not close it
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal ${narrow ? 'narrow' : ''}" role="dialog" aria-modal="true"><div class="modal-h"><h3>${title}</h3><button class="btn ghost sm" data-close aria-label="Close">✕</button></div><div class="modal-b">${body}</div>${foot ? `<div class="modal-f">${foot}</div>` : ''}</div>`;
    bg.addEventListener('click', (e) => { if ((e.target === bg && !keep) || e.target.closest('[data-close]')) bg.remove(); });
    document.body.appendChild(bg); return bg;
  }
  async function addBrandTerm(term) {
    if (!isAdmin() || !S.client || !term) return;
    const s = Object.assign({}, S.client.settings || {});
    const list = String(s.brandTerms || '').split(',').map((x) => x.trim()).filter(Boolean);
    if (!list.includes(term)) list.push(term);
    s.brandTerms = list.join(', ');
    try { const c = await api('PUT', `/api/clients/${S.client.id}`, { settings: s }); Object.assign(S.client, c); await analyzeCurrent(); render(); toast(`"${term}" added to brand terms. Plan updated.`); } catch (e) { toast(e.message, true); }
  }
  function renameClientModal() {
    if (!S.client) return;
    const old = S.client.name;
    const m = modal('Rename account', `<div class="field"><label>Account / brand name</label><input class="input" id="rnName" style="width:100%" value="${esc(old)}" maxlength="80"><small>Shown in the sidebar, the report and exports. Uploads, history and settings stay as they are.</small></div>`,
      '<button class="btn" data-close>Cancel</button><button class="btn primary" id="rnGo">Save name</button>', true);
    setTimeout(() => { const el = $('#rnName'); if (el) { el.focus(); el.select(); } }, 30);
    const go = async () => {
      const name = $('#rnName').value.trim(); if (!name || name === old) { m.remove(); return; }
      try {
        const c = await api('PUT', `/api/clients/${S.client.id}`, { name });
        Object.assign(S.client, c); const li = S.clients.find((x) => x.id === c.id); if (li) li.name = c.name;
        m.remove(); renderClientSelect(); render(); toast(`Renamed to "${c.name}"`);
      } catch (e) { toast(e.message, true); }
    };
    $('#rnGo').addEventListener('click', go); $('#rnName').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  }
  function newClientModal() {
    const m = modal('New account', `<div class="field" style="margin-bottom:14px"><label>Account / brand name</label><input class="input" id="ncName" style="width:100%" placeholder="e.g. FlowShot Pickleball" autofocus></div>
      <div class="field"><label>Target ACOS</label><div class="with-unit"><input class="input" id="ncAcos" type="number" value="30" style="width:100%"><span>%</span></div><small>You can change this and every other rule in Settings later.</small></div>`,
    '<button class="btn" data-close>Cancel</button><button class="btn primary" id="ncGo">Create account</button>', true);
    setTimeout(() => $('#ncName').focus(), 30);
    const go = async () => {
      const name = $('#ncName').value.trim(); if (!name) return;
      try {
        const c = await api('POST', '/api/clients', { name, settings: { targetAcos: parseFloat($('#ncAcos').value) || 30 } });
        S.clients.push(c); m.remove(); await selectClient(c.id); S.view = 'upload'; render(); toast(`Account "${name}" created`);
      } catch (e) { toast(e.message, true); }
    };
    $('#ncGo').addEventListener('click', go); $('#ncName').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  }

  // ------------------------------------------------------------ global events
  document.addEventListener('click', (e) => {
    const nav = e.target.closest('[data-view]'); if (nav) { S.view = nav.dataset.view; $('#side').classList.remove('open'); render(); window.scrollTo(0, 0); return; }
    const go = e.target.closest('[data-view-go]'); if (go) { S.view = go.dataset.viewGo; render(); window.scrollTo(0, 0); return; }
    const gc = e.target.closest('[data-go-cat]'); if (gc) { S.ui.cat = gc.dataset.goCat; S.ui.planAd = 'all'; S.ui.done = 'open'; S.view = 'actions'; render(); window.scrollTo(0, 0); return; }
    const op = e.target.closest('[data-open-period]'); if (op) { selectPeriod(op.dataset.openPeriod).then(() => { S.view = 'overview'; render(); }); return; }
    const ad = e.target.closest('[data-ad]'); if (ad) { S.ui.ad = ad.dataset.ad; S.ui.openCamp = null; S.ui.termCamp = ''; Object.values(S.tables).forEach((t) => { t.page = 0; }); if (S.view === 'report') return; rerenderView(); return; }
    const a = e.target.closest('[data-act]'); if (!a) return;
    const act = a.dataset.act;
    if (act === 'download') { downloadBulk(); }
    else if (act === 'refresh') refreshPage();
    else if (act === 'preview') previewBulk();
    else if (act === 'export-plan') exportPlan();
    else if (act === 'export-terms') { const ws = XLSX.utils.json_to_sheet(termRows(termsFiltered())); const blob = new Blob([XLSX.utils.sheet_to_csv(ws)], { type: 'text/csv' }); const url = URL.createObjectURL(blob); const l = document.createElement('a'); l.href = url; l.download = `search_terms_${fileSafe(S.client.name)}.csv`; l.click(); URL.revokeObjectURL(url); }
    else if (act === 'print') window.print();
    else if (act === 'more-insights') { S.ui.allInsights = !S.ui.allInsights; const y = window.scrollY; rerenderView(); window.scrollTo(0, y); }
    else if (act === 'create') createModal();
    else if (act === 'new-client') newClientModal();
    else if (act === 'add-brand') addBrandTerm(a.dataset.term);
    else if (act === 'rename-client') renameClientModal();
    else if (act === 'sel-prio') { S.result.recs.forEach((r) => { r.selected = r.done || r.problem ? false : r.defaultSelected; const d = !r.done && (S.period.decisions || {})[r.key]; if (d) delete d.s; }); syncLinked(); saveDecisions(); rerenderView(); }
    else if (act === 'mark-done') markBatchDone();
    else if (act === 'applied-history') appliedHistory();
    else if (act === 'pending-discard') saveDone({ pending: null }, 'OK: those changes stay open');
    else if (act === 'sel-none') { S.result.recs.forEach((r) => { r.selected = false; }); saveDecisions(); rerenderView(); }
  });
  $('#clientSel').addEventListener('change', async (e) => { $('#content').innerHTML = '<div class="loading-screen"><span class="spin"></span></div>'; await selectClient(e.target.value); render(); });
  async function applyWindow(days, range) {
    S.winDays = days; if (range) S.winRange = range;
    $('#content').innerHTML = '<div class="loading-screen"><span class="spin"></span></div>';
    try { await analyzeCurrent(true); } catch (err) { toast(err.message, true); }
    renderPeriodSelect(); render();
    if (isAdmin() && S.client) { try { const c = await api('PUT', `/api/clients/${S.client.id}`, { settings: Object.assign({}, S.client.settings || {}, { analysisDays: S.winDays }, S.winRange ? { analysisRange: S.winRange } : {}) }); Object.assign(S.client, c); } catch { /* keeps working locally */ } }
  }
  // Custom dates: pick any start/end, or take the dates of a report in the history
  function customRangeModal() {
    const rg = historyRange(); const cur = S.winRange || (S.result && S.result.window.mode === 'window' ? { start: S.result.window.start, end: S.result.window.end } : null) || rg || { start: '', end: '' };
    const uniq = []; const seen = new Set();
    S.reports.slice().sort((a, b) => b.end.localeCompare(a.end)).forEach((r) => { const k = r.start + r.end; if (seen.has(k)) return; seen.add(k); uniq.push(r); });
    const chips = (rg ? [{ start: rg.start, end: rg.end, label: 'All report history' }] : []).concat(uniq.slice(0, 12).map((r) => ({ start: r.start, end: r.end, label: `${S.reports.filter((x) => x.start === r.start && x.end === r.end).map((x) => (x.type === 'sb' ? 'SB' : x.type === 'tg' ? 'Targeting' : 'SP')).join(' + ')} · ${fmtDate(r.start)} – ${fmtDateY(r.end)}` })));
    const m = modal('Custom dates', `<p class="small muted" style="margin:0 0 14px">Analyse any date range from the report history. Pick the dates, or click a report you have on hand to use its dates.</p>
      ${chips.length ? `<div class="range-chips">${chips.map((c) => `<button class="btn sm" data-rng="${c.start}|${c.end}">${icon('calendar')}${esc(c.label)}</button>`).join('')}</div>` : '<p class="small">No reports in the history yet. Add some under Upload Data → Past reports.</p>'}
      <div class="form-grid" style="margin-top:16px;grid-template-columns:1fr 1fr">
        <div class="field"><label for="rgStart">Start date</label><input class="input" type="date" id="rgStart" value="${esc(cur.start)}"></div>
        <div class="field"><label for="rgEnd">End date</label><input class="input" type="date" id="rgEnd" value="${esc(cur.end)}"></div>
      </div><div class="small" id="rgCov" style="margin-top:12px;min-height:18px"></div>`,
    '<button class="btn" data-close>Cancel</button><button class="btn primary" id="rgGo">Apply dates</button>', true);
    const cov = () => {
      const a = $('#rgStart').value; const b = $('#rgEnd').value; const el = $('#rgCov'); const go = $('#rgGo');
      if (!a || !b || a > b) { el.innerHTML = '<span style="color:var(--crit-ink)">Choose a start date on or before the end date.</span>'; go.disabled = true; return; }
      const n = E.daysBetween(a, b); if (n > 366) { el.innerHTML = '<span style="color:var(--crit-ink)">Pick 366 days or fewer.</span>'; go.disabled = true; return; }
      const sp = historyDaily('sp', a, b).coveredDays; const sb = historyDaily('sb', a, b).coveredDays;
      el.innerHTML = `${n} days · SP search term reports cover <b>${sp}</b> of them · Sponsored Brands <b>${sb}</b>${sp ? '' : '<br><span style="color:var(--warn-ink)">No SP report covers these dates, so the upload period will be shown instead.</span>'}`;
      go.disabled = false;
    };
    $$('[data-rng]', m).forEach((b) => b.addEventListener('click', () => { const [a, z] = b.dataset.rng.split('|'); $('#rgStart').value = a; $('#rgEnd').value = z; cov(); }));
    ['rgStart', 'rgEnd'].forEach((id) => $('#' + id).addEventListener('change', cov)); cov();
    $('#rgGo').addEventListener('click', () => { const range = { start: $('#rgStart').value, end: $('#rgEnd').value }; m.remove(); applyWindow(-1, range); });
    m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) renderPeriodSelect(); });
  }
  $('#winSel').addEventListener('change', (e) => {
    const v = +e.target.value;
    if (v === -2) { customRangeModal(); return; }
    applyWindow(v);
  });
  $('#periodSel').addEventListener('change', async (e) => {
    if (e.target.value === '__new') { renderPeriodSelect(); S.upload.mode = 'full'; S.view = 'upload'; render(); window.scrollTo(0, 0); return; } $('#content').innerHTML = '<div class="loading-screen"><span class="spin"></span></div>'; await selectPeriod(e.target.value); render(); });
  $('#newClientBtn').addEventListener('click', newClientModal);
  $('#renameClientBtn').addEventListener('click', renameClientModal);
  $('#uploadSideBtn').addEventListener('click', () => { S.view = 'upload'; render(); });
  $('#dlTopBtn').addEventListener('click', downloadBulk);
  $('#menuBtn').addEventListener('click', () => $('#side').classList.toggle('open'));
  $('#themeBtn').addEventListener('click', () => { const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('pamz-theme', d.dataset.theme); rerenderView(); });
  // back on this tab after a while: was there an update?
  let asked = Date.now();
  document.addEventListener('visibilitychange', () => { if (document.hidden || outdated || !isAdmin() || Date.now() - asked < 60000) return; asked = Date.now(); api('GET', '/api/version').catch(() => { /* checked again before a download */ }); });
  window.addEventListener('beforeprint', () => S.charts.forEach((c) => c.resize()));

  boot();
})();
