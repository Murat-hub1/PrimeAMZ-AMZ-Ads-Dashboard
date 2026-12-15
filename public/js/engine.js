/*
 * PrimeAMZ Ads Engine
 * Parses Amazon Ads bulk sheets + Sponsored Products search term reports,
 * runs the optimization rules and builds an upload-ready bulk file.
 * Pure functions: runs in the browser (window.PAMZ) and in Node (require).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PAMZ = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEFAULT_SETTINGS = {
    targetAcos: 30,          // %
    minBid: 0.2,
    maxBid: 5,
    maxBidUp: 25,            // % per cycle
    maxBidDown: 35,          // % per cycle
    negMinClicks: 6,         // min clicks before a 0-order term can be negated
    negCpaMultiple: 1.0,     // ...and spend >= this x target CPA
    harvestMinOrders: 1,
    harvestMaxAcosMultiple: 1.5, // harvest if ACOS <= target x this
    harvestBudget: 10,
    harvestNegateSource: true,
    lowImpressions: 500,     // per period, for "low visibility" bid raises
    budgetCapUtil: 85,       // % avg utilisation that counts as budget-capped
    placementMaxPct: 150,
    lookbackPeriods: 1,      // how many uploaded periods to pool for search-term decisions
    periodDays: 14,
    brandTerms: '',          // comma list: never negate terms containing these
  };

  // ---------------------------------------------------------------- utils
  const num = (v) => {
    if (v === null || v === undefined || v === '' || v === '-') return 0;
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    const n = parseFloat(String(v).replace(/[$,%\s]/g, ''));
    return isFinite(n) ? n : 0;
  };
  const str = (v) => (v === null || v === undefined ? '' : String(v).trim());
  const idStr = (v) => {
    if (v === null || v === undefined || v === '') return '';
    if (typeof v === 'number') return Number.isInteger(v) ? v.toFixed(0) : String(v);
    return String(v).trim();
  };
  const r2 = (n) => Math.round(n * 100) / 100;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const normKey = (h) => String(h || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const isAsin = (t) => /^b0[a-z0-9]{8}$/i.test(String(t || '').trim());
  const emptyM = () => ({ impressions: 0, clicks: 0, spend: 0, sales: 0, orders: 0, units: 0 });
  const addM = (a, b) => { a.impressions += b.impressions || 0; a.clicks += b.clicks || 0; a.spend += b.spend || 0; a.sales += b.sales || 0; a.orders += b.orders || 0; a.units += b.units || 0; return a; };
  function derive(m) {
    m.spend = r2(m.spend); m.sales = r2(m.sales);
    m.acos = m.sales > 0 ? m.spend / m.sales : (m.spend > 0 ? Infinity : 0);
    m.roas = m.spend > 0 ? m.sales / m.spend : 0;
    m.ctr = m.impressions > 0 ? m.clicks / m.impressions : 0;
    m.cpc = m.clicks > 0 ? m.spend / m.clicks : 0;
    m.cvr = m.clicks > 0 ? m.orders / m.clicks : 0;
    m.aov = m.orders > 0 ? m.sales / m.orders : 0;
    return m;
  }
  const metricsFrom = (o) => ({
    impressions: num(o.impressions), clicks: num(o.clicks), spend: num(o.spend),
    sales: num(o.sales), orders: num(o.orders), units: num(o.units),
  });
  function toDateStr(v) {
    if (v === null || v === undefined || v === '') return '';
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    if (typeof v === 'number') { // Excel serial
      if (v > 19000000 && v < 30000000) { const s = String(v); return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`; }
      const d = new Date(Math.round((v - 25569) * 86400000)); return d.toISOString().slice(0, 10);
    }
    const s = String(v).trim();
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/); if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return `${y}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`; }
    m = s.match(/^(\d{4})(\d{2})(\d{2})$/); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    const d = new Date(s); return isNaN(d) ? '' : d.toISOString().slice(0, 10);
  }
  const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000) + 1;
  function addDays(d, n) { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }

  // Pick a value from a row by trying header aliases (exact, then prefix/regex)
  function picker(headers) {
    const map = {}; headers.forEach((h) => { map[normKey(h)] = h; });
    return function (row, ...aliases) {
      for (const a of aliases) {
        if (a instanceof RegExp) { const h = headers.find((x) => a.test(normKey(x))); if (h !== undefined && row[h] !== undefined) return row[h]; }
        else { const h = map[normKey(a)]; if (h !== undefined && row[h] !== undefined) return row[h]; }
      }
      return '';
    };
  }

  // ---------------------------------------------------------------- parsing
  function sheetRows(XLSX, ws) {
    const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: true, blankrows: false });
    if (!aoa.length) return { headers: [], rows: [] };
    // find header row (first row with >= 3 non-empty cells)
    let hi = aoa.findIndex((r) => r.filter((c) => str(c) !== '').length >= 3);
    if (hi < 0) hi = 0;
    const headers = aoa[hi].map((h) => String(h));
    const rows = aoa.slice(hi + 1).map((r) => { const o = {}; headers.forEach((h, i) => { o[h] = r[i] === undefined ? '' : r[i]; }); return o; });
    return { headers, rows };
  }
  const findSheet = (wb, re) => wb.SheetNames.find((n) => re.test(n));

  /** Detect file kind and parse. Returns {kind:'bulk'|'st', ...} */
  function parseWorkbook(XLSX, wb, fileName) {
    const spName = findSheet(wb, /^sponsored products campaigns$/i);
    if (spName) return parseBulk(XLSX, wb, fileName);
    const first = wb.Sheets[wb.SheetNames[0]];
    const { headers, rows } = sheetRows(XLSX, first);
    const hs = headers.map(normKey);
    if (hs.includes('customer search term')) return parseSearchTerms(headers, rows, fileName);
    throw new Error(`"${fileName}" is not a recognised file. Upload an Amazon Ads bulk file (with a "Sponsored Products Campaigns" sheet) or a Sponsored Products Search Term report.`);
  }

  function parseBulk(XLSX, wb, fileName) {
    const spName = findSheet(wb, /^sponsored products campaigns$/i);
    const { headers, rows } = sheetRows(XLSX, wb.Sheets[spName]);
    const p = picker(headers);
    const entities = rows.filter((r) => str(p(r, 'Entity'))).map((r) => ({
      entity: str(p(r, 'Entity')),
      campaignId: idStr(p(r, 'Campaign ID')),
      adGroupId: idStr(p(r, 'Ad Group ID')),
      adId: idStr(p(r, 'Ad ID')),
      keywordId: idStr(p(r, 'Keyword ID')),
      targetId: idStr(p(r, 'Product Targeting ID')),
      portfolioId: idStr(p(r, 'Portfolio ID')),
      campaignName: str(p(r, 'Campaign Name')) || str(p(r, 'Campaign Name (Informational only)')),
      adGroupName: str(p(r, 'Ad Group Name')) || str(p(r, 'Ad Group Name (Informational only)')),
      portfolio: str(p(r, 'Portfolio Name (Informational only)')),
      targetingType: str(p(r, 'Targeting Type')),
      state: str(p(r, 'State')).toLowerCase(),
      campaignState: str(p(r, 'Campaign State (Informational only)')).toLowerCase(),
      adGroupState: str(p(r, 'Ad Group State (Informational only)')).toLowerCase(),
      budget: num(p(r, 'Daily Budget')),
      sku: str(p(r, 'SKU')),
      asin: str(p(r, 'ASIN (Informational only)', 'ASIN')),
      defaultBid: num(p(r, 'Ad Group Default Bid')) || num(p(r, 'Ad Group Default Bid (Informational only)')),
      bid: num(p(r, 'Bid')),
      keywordText: str(p(r, 'Keyword Text')),
      matchType: str(p(r, 'Match Type')),
      strategy: str(p(r, 'Bidding Strategy')),
      placement: str(p(r, 'Placement')),
      percentage: num(p(r, 'Percentage')),
      expression: str(p(r, 'Product Targeting Expression')),
      resolvedExpression: str(p(r, 'Resolved Product Targeting Expression (Informational only)')),
      startDate: str(p(r, 'Start Date')),
      eligibility: str(p(r, 'Eligibility Status (Informational only)')),
      m: metricsFrom({ impressions: p(r, 'Impressions'), clicks: p(r, 'Clicks'), spend: p(r, 'Spend'), sales: p(r, 'Sales'), orders: p(r, 'Orders'), units: p(r, 'Units') }),
      raw: r,
    }));

    // Embedded SP search term sheet (has IDs) – used if no separate report is uploaded
    let embeddedST = null;
    const stName = findSheet(wb, /^sp search term report$/i);
    if (stName) {
      const st = sheetRows(XLSX, wb.Sheets[stName]);
      if (st.rows.length) {
        const q = picker(st.headers);
        embeddedST = st.rows.filter((r) => str(q(r, 'Customer Search Term'))).map((r) => ({
          date: '', endDate: '',
          campaignName: str(q(r, 'Campaign Name (Informational only)', 'Campaign Name')),
          adGroupName: str(q(r, 'Ad Group Name (Informational only)', 'Ad Group Name')),
          campaignId: idStr(q(r, 'Campaign ID')), adGroupId: idStr(q(r, 'Ad Group ID')),
          targeting: str(q(r, 'Keyword Text')) || str(q(r, 'Product Targeting Expression')),
          matchType: str(q(r, 'Match Type')) || '-',
          term: str(q(r, 'Customer Search Term')).toLowerCase(),
          m: metricsFrom({ impressions: q(r, 'Impressions'), clicks: q(r, 'Clicks'), spend: q(r, 'Spend'), sales: q(r, 'Sales'), orders: q(r, 'Orders'), units: q(r, 'Units') }),
        }));
      }
    }

    // Other ad types – summary only
    const other = [];
    [['Sponsored Brands', /^sponsored brands campaigns$/i], ['Sponsored Brands (Multi Ad Group)', /^sb multi ad group campaigns$/i], ['Sponsored Display', /^sponsored display campaigns$/i]].forEach(([label, re]) => {
      const n = findSheet(wb, re); if (!n) return;
      const s = sheetRows(XLSX, wb.Sheets[n]); const q = picker(s.headers);
      const camps = s.rows.filter((r) => str(q(r, 'Entity')) === 'Campaign');
      if (!camps.length) return;
      const m = emptyM(); camps.forEach((r) => addM(m, metricsFrom({ impressions: q(r, 'Impressions'), clicks: q(r, 'Clicks'), spend: q(r, 'Spend'), sales: q(r, 'Sales'), orders: q(r, 'Orders'), units: q(r, 'Units') })));
      other.push({ type: label, campaigns: camps.length, enabled: camps.filter((r) => str(q(r, 'State')).toLowerCase() === 'enabled').length, names: camps.map((r) => str(q(r, 'Campaign Name')) || str(q(r, 'Campaign Name (Informational only)'))), m: derive(m) });
    });

    // Config sheet: the enum values Amazon's validator accepts for this template
    const config = {};
    const cfgName = findSheet(wb, /^config$/i);
    if (cfgName) {
      XLSX.utils.sheet_to_json(wb.Sheets[cfgName], { header: 1, defval: '' }).forEach((r) => {
        const k = str(r[0]); if (k) config[k] = r.slice(1).map(str).filter(Boolean);
      });
    }
    return { kind: 'bulk', fileName, headers, entities, embeddedST, other, config };
  }

  function parseSearchTerms(headers, rows, fileName) {
    const p = picker(headers);
    const out = [];
    rows.forEach((r) => {
      const term = str(p(r, 'Customer Search Term')); if (!term) return;
      out.push({
        date: toDateStr(p(r, 'Start Date', 'Date')),
        endDate: toDateStr(p(r, 'End Date', 'Date')),
        campaignName: str(p(r, 'Campaign Name')),
        adGroupName: str(p(r, 'Ad Group Name')),
        campaignId: '', adGroupId: '',
        targeting: str(p(r, 'Targeting')),
        matchType: str(p(r, 'Match Type')) || '-',
        term: term.toLowerCase(),
        m: metricsFrom({
          impressions: p(r, 'Impressions'), clicks: p(r, 'Clicks'), spend: p(r, 'Spend', /^spend/),
          sales: p(r, /^\d+ day total sales/, /total sales/, 'Sales'),
          orders: p(r, /^\d+ day total orders/, /total orders/, 'Orders'),
          units: p(r, /^\d+ day total units/, /total units/, 'Units'),
        }),
      });
    });
    const dates = out.flatMap((x) => [x.date, x.endDate]).filter(Boolean).sort();
    const currency = rows.length ? str(p(rows[0], 'Currency')) : '';
    return { kind: 'st', fileName, rows: out, startDate: dates[0] || '', endDate: dates[dates.length - 1] || '', currency };
  }

  // ---------------------------------------------------------------- model
  function buildModel(bulk) {
    const campaigns = new Map(); const adGroups = new Map();
    const targets = []; const negatives = []; const ads = []; const placements = [];
    const getC = (id) => { if (!campaigns.has(id)) campaigns.set(id, { id, name: '', adGroups: [], placements: [], negatives: [], m: emptyM() }); return campaigns.get(id); };
    bulk.entities.forEach((e) => {
      switch (e.entity) {
        case 'Campaign': {
          const c = getC(e.campaignId);
          Object.assign(c, { name: e.campaignName, state: e.state, targetingType: e.targetingType, budget: e.budget, strategy: e.strategy, portfolio: e.portfolio, startDate: e.startDate, row: e });
          c.m = derive(Object.assign(emptyM(), e.m)); break;
        }
        case 'Ad Group': {
          const g = { id: e.adGroupId, campaignId: e.campaignId, name: e.adGroupName, state: e.state, defaultBid: e.defaultBid, ads: [], targets: [], negatives: [], m: derive(Object.assign(emptyM(), e.m)), row: e };
          adGroups.set(e.adGroupId, g); getC(e.campaignId).adGroups.push(g); break;
        }
        case 'Product Ad': ads.push({ ...e, m: derive(Object.assign(emptyM(), e.m)) }); break;
        case 'Keyword': case 'Product Targeting':
          targets.push({ ...e, kind: e.entity === 'Keyword' ? 'keyword' : 'target', text: e.entity === 'Keyword' ? e.keywordText : (e.resolvedExpression || e.expression), m: derive(Object.assign(emptyM(), e.m)) }); break;
        case 'Negative Keyword': case 'Campaign Negative Keyword': case 'Negative Product Targeting':
          negatives.push(e); break;
        case 'Bidding Adjustment': placements.push({ ...e, m: derive(Object.assign(emptyM(), e.m)) }); break;
        default: break;
      }
    });
    ads.forEach((a) => { const g = adGroups.get(a.adGroupId); if (g) g.ads.push(a); });
    targets.forEach((t) => { const g = adGroups.get(t.adGroupId); if (g) { g.targets.push(t); t.effBid = t.bid || g.defaultBid; t.adGroupName = g.name; } else t.effBid = t.bid; const c = campaigns.get(t.campaignId); t.campaignName = c ? c.name : ''; });
    negatives.forEach((n) => { const g = adGroups.get(n.adGroupId); if (g) g.negatives.push(n); const c = campaigns.get(n.campaignId); if (c) c.negatives.push(n); });
    placements.forEach((pl) => { const c = campaigns.get(pl.campaignId); if (c) { c.placements.push(pl); pl.campaignName = c.name; } });
    ads.forEach((a) => { const c = campaigns.get(a.campaignId); a.campaignName = c ? c.name : ''; const g = adGroups.get(a.adGroupId); a.adGroupName = g ? g.name : ''; });
    const byName = new Map(); adGroups.forEach((g) => { const c = campaigns.get(g.campaignId); if (c) byName.set(`${c.name}||${g.name}`, g); });
    return { campaigns: [...campaigns.values()].filter((c) => c.name), adGroups, targets, negatives, ads, placements, byName };
  }

  // ---------------------------------------------------------------- analysis
  function aggregateTerms(stRows, model) {
    const map = new Map();
    stRows.forEach((r) => {
      const key = `${r.campaignName}||${r.adGroupName}||${r.term}`;
      if (!map.has(key)) {
        const g = model.byName.get(`${r.campaignName}||${r.adGroupName}`);
        map.set(key, { campaignName: r.campaignName, adGroupName: r.adGroupName, term: r.term, campaignId: r.campaignId || (g ? g.campaignId : ''), adGroupId: r.adGroupId || (g ? g.id : ''), targetings: new Set(), m: emptyM() });
      }
      const t = map.get(key); addM(t.m, r.m); if (r.targeting) t.targetings.add(r.targeting);
    });
    return [...map.values()].map((t) => { t.targetings = [...t.targetings]; derive(t.m); return t; });
  }

  function dailySeries(stRows) {
    const days = new Map();
    stRows.forEach((r) => {
      if (!r.date) return;
      const end = r.endDate || r.date; const n = Math.max(1, daysBetween(r.date, end));
      for (let i = 0; i < n; i++) {
        const d = addDays(r.date, i);
        if (!days.has(d)) days.set(d, emptyM());
        const x = days.get(d); x.impressions += r.m.impressions / n; x.clicks += r.m.clicks / n; x.spend += r.m.spend / n; x.sales += r.m.sales / n; x.orders += r.m.orders / n; x.units += r.m.units / n;
      }
    });
    return [...days.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([date, m]) => ({ date, ...derive(m) }));
  }
  function dailyByCampaign(stRows) {
    const out = new Map();
    stRows.forEach((r) => {
      if (!r.date) return;
      const end = r.endDate || r.date; const n = Math.max(1, daysBetween(r.date, end));
      if (!out.has(r.campaignName)) out.set(r.campaignName, new Map());
      const cm = out.get(r.campaignName);
      for (let i = 0; i < n; i++) { const d = addDays(r.date, i); cm.set(d, (cm.get(d) || 0) + r.m.spend / n); }
    });
    return out;
  }

  function ngrams(terms, n) {
    const map = new Map();
    terms.forEach((t) => {
      const words = t.term.split(/\s+/).filter(Boolean);
      const seen = new Set();
      for (let i = 0; i + n <= words.length; i++) {
        const g = words.slice(i, i + n).join(' ');
        if (seen.has(g)) continue; seen.add(g);
        if (!map.has(g)) map.set(g, { gram: g, n, terms: 0, campaigns: new Set(), m: emptyM() });
        const x = map.get(g); x.terms++; x.campaigns.add(t.campaignName); addM(x.m, t.m);
      }
    });
    return [...map.values()].map((x) => { x.campaigns = [...x.campaigns]; derive(x.m); return x; }).sort((a, b) => b.m.spend - a.m.spend);
  }

  const fmt$ = (n) => '$' + (Math.round(n * 100) / 100).toFixed(2);
  const fmtP = (n) => (isFinite(n) ? (n * 100).toFixed(1) + '%' : '∞');

  /**
   * Main analysis. inputs: {bulk, st (optional), history: [stRows of older periods], settings}
   */
  function analyze({ bulk, st, historyST = [], settings: userSettings = {} }) {
    const S = Object.assign({}, DEFAULT_SETTINGS, userSettings);
    const T = S.targetAcos / 100;
    const model = buildModel(bulk);
    const stRows = st ? st.rows : (bulk.embeddedST || []);
    const stSource = st ? 'report' : (bulk.embeddedST ? 'bulk' : 'none');
    let periodStart = st ? st.startDate : ''; let periodEnd = st ? st.endDate : '';
    const days = periodStart && periodEnd ? daysBetween(periodStart, periodEnd) : S.periodDays;

    // Account totals: from campaign rows
    const spC = model.campaigns;
    const total = emptyM(); spC.forEach((c) => addM(total, c.m)); derive(total);
    const accountAov = total.aov || 50;
    const brandList = S.brandTerms.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
    const campAov = (name) => { const c = spC.find((x) => x.name === name); return c && c.m.orders >= 2 ? c.m.aov : accountAov; };
    const cpaFor = (name) => campAov(name) * T;

    // Search terms (current + lookback pool for decisions)
    const terms = aggregateTerms(stRows, model);
    const pooledRows = S.lookbackPeriods > 1 ? stRows.concat(...historyST.slice(0, S.lookbackPeriods - 1)) : stRows;
    const decisionTerms = S.lookbackPeriods > 1 ? aggregateTerms(pooledRows, model) : terms;
    const daily = dailySeries(stRows);
    const campDaily = dailyByCampaign(stRows);

    // Existing coverage
    const exactKeywords = new Set(model.targets.filter((t) => t.kind === 'keyword' && /exact/i.test(t.matchType) && t.state !== 'archived').map((t) => t.keywordText.toLowerCase()));
    const asinTargets = new Set(model.targets.filter((t) => /asin="/i.test(t.expression)).map((t) => (t.expression.match(/asin="([^"]+)"/i) || [])[1]).filter(Boolean).map((x) => x.toLowerCase()));
    const negSet = new Set(model.negatives.map((n) => `${n.campaignId}|${n.adGroupId || ''}|${(n.keywordText || n.expression).toLowerCase()}`));
    const campNegSet = new Set(model.negatives.filter((n) => n.entity === 'Campaign Negative Keyword').map((n) => `${n.campaignId}|${n.keywordText.toLowerCase()}`));
    const isNegated = (cid, gid, text) => negSet.has(`${cid}|${gid}|${text}`) || negSet.has(`${cid}||${text}`) || campNegSet.has(`${cid}|${text}`) || negSet.has(`${cid}|${gid}|asin="${text}"`);

    const recs = []; let rid = 0;
    const add = (r) => { r.id = 'r' + (++rid); r.key = [r.category, r.campaignId || '', r.adGroupId || '', r.target, r.field].join('|'); r.original = r.proposed; if (r.selected === undefined) r.selected = r.priority !== 'low'; r.defaultSelected = r.selected; recs.push(r); return r; };

    // ---- 1. Harvest converting search terms
    decisionTerms.forEach((t) => {
      if (t.m.orders < S.harvestMinOrders) return;
      if (t.m.acos > T * S.harvestMaxAcosMultiple) return;
      const asin = isAsin(t.term);
      if (asin ? asinTargets.has(t.term) : exactKeywords.has(t.term)) return;
      const g = model.adGroups.get(t.adGroupId); if (!g) return;
      const c = spC.find((x) => x.id === t.campaignId);
      if (c && /manual/i.test(c.targetingType) && t.targetings.some((x) => x.toLowerCase() === t.term)) return; // already exact target
      const mult = t.m.acos > 0 && isFinite(t.m.acos) ? clamp(T / t.m.acos, 0.8, 1.3) : 1.1;
      // cap by the source campaign's economics: an unprofitable campaign shouldn't seed higher bids
      const cm = c ? c.m : null;
      const cap = cm && cm.cpc ? cm.cpc * (cm.orders ? clamp(T / cm.acos, 0.6, 1.3) : 0.8) : Infinity;
      const bid = r2(clamp(Math.min((t.m.cpc || g.defaultBid || 1) * mult, cap), S.minBid, S.maxBid));
      add({
        category: 'harvest', priority: t.m.orders >= 2 ? 'high' : 'medium',
        campaignName: t.campaignName, adGroupName: t.adGroupName, campaignId: t.campaignId, adGroupId: t.adGroupId,
        target: t.term, targetType: asin ? 'ASIN' : 'Exact keyword',
        current: null, proposed: bid, unit: '$', field: 'Bid',
        action: asin ? 'Target ASIN in new manual campaign' : 'Add as Exact keyword in new manual campaign',
        reason: `${t.m.orders} order${t.m.orders > 1 ? 's' : ''}, ${fmt$(t.m.sales)} sales at ${fmtP(t.m.acos)} ACOS. Move it into a manual Exact campaign to control its bid directly.`,
        impact: { type: 'growth', value: t.m.sales },
        m: t.m, sourceSkus: g.ads.filter((a) => a.state === 'enabled').map((a) => ({ sku: a.sku, asin: a.asin })),
      });
      if (S.harvestNegateSource && !isNegated(t.campaignId, t.adGroupId, t.term)) {
        add({
          category: 'negative', priority: 'medium', linked: 'harvest',
          campaignName: t.campaignName, adGroupName: t.adGroupName, campaignId: t.campaignId, adGroupId: t.adGroupId,
          target: t.term, targetType: asin ? 'Negative ASIN' : 'Negative Exact',
          current: null, proposed: asin ? 'Negative ASIN' : 'Negative Exact', unit: '', field: 'Match Type',
          action: 'Negate in source auto campaign (isolation)',
          reason: 'Pairs with the harvest above: stops the auto campaign competing with the new Exact keyword for the same search.',
          impact: { type: 'neutral', value: 0 }, m: t.m,
        });
      }
    });

    // ---- 2. Negate wasted search terms
    decisionTerms.forEach((t) => {
      if (t.m.orders > 0) return;
      const cpa = cpaFor(t.campaignName);
      const strong = t.m.clicks >= Math.max(10, S.negMinClicks) || t.m.spend >= cpa * Math.max(2, S.negCpaMultiple * 2);
      const meets = t.m.clicks >= S.negMinClicks && t.m.spend >= cpa * S.negCpaMultiple;
      if (!meets && !strong) return;
      if (brandList.some((b) => t.term.includes(b))) return;
      if (!t.adGroupId || isNegated(t.campaignId, t.adGroupId, t.term)) return;
      const asin = isAsin(t.term);
      add({
        category: 'negative', priority: strong ? 'high' : 'medium',
        campaignName: t.campaignName, adGroupName: t.adGroupName, campaignId: t.campaignId, adGroupId: t.adGroupId,
        target: t.term, targetType: asin ? 'Negative ASIN' : 'Negative Exact',
        current: null, proposed: asin ? 'Negative ASIN' : 'Negative Exact', unit: '', field: 'Match Type',
        action: asin ? 'Add negative ASIN target' : 'Add negative exact keyword',
        reason: `${t.m.clicks} clicks and ${fmt$(t.m.spend)} spent with no orders. That is ${(t.m.spend / cpa).toFixed(1)}x the spend one sale is allowed at ${S.targetAcos}% ACOS (${fmt$(cpa)}).`,
        impact: { type: 'savings', value: t.m.spend * (days ? 14 / Math.max(days, 1) * (S.lookbackPeriods > 1 ? 1 / S.lookbackPeriods : 1) : 1) },
        m: t.m,
      });
    });

    // ---- 3. N-gram negative phrase candidates (low priority, opt-in)
    const grams = { 1: ngrams(decisionTerms, 1), 2: ngrams(decisionTerms, 2), 3: ngrams(decisionTerms, 3) };
    [2, 3, 1].forEach((n) => {
      grams[n].forEach((g) => {
        if (g.m.orders > 0 || g.terms < 2) return;
        const thr = accountAov * T * (n === 1 ? 3 : 1.5);
        if (g.m.spend < thr || g.m.clicks < S.negMinClicks * (n === 1 ? 2 : 1.5)) return;
        if (brandList.some((b) => g.gram.includes(b)) || g.gram.length < 3) return;
        // apply per ad group where it spent
        const groups = new Map();
        decisionTerms.filter((t) => (' ' + t.term + ' ').includes(' ' + g.gram + ' ')).forEach((t) => { if (t.adGroupId) groups.set(t.adGroupId, t); });
        groups.forEach((t) => {
          if (isNegated(t.campaignId, t.adGroupId, g.gram)) return;
          add({
            category: 'ngram', priority: 'low', selected: false,
            campaignName: t.campaignName, adGroupName: t.adGroupName, campaignId: t.campaignId, adGroupId: t.adGroupId,
            target: g.gram, targetType: 'Negative Phrase', current: null, proposed: 'Negative Phrase', unit: '', field: 'Match Type',
            action: 'Add negative phrase (n-gram)',
            reason: `"${g.gram}" appears in ${g.terms} search terms: ${g.m.clicks} clicks, ${fmt$(g.m.spend)} spend and 0 orders. Check that it is irrelevant before negating.`,
            impact: { type: 'savings', value: g.m.spend / groups.size }, m: g.m,
          });
        });
      });
    });

    // ---- 4. Bid optimisation on targets / keywords
    model.targets.forEach((t) => {
      if (t.state !== 'enabled') return;
      const c = spC.find((x) => x.id === t.campaignId); if (!c || c.state !== 'enabled') return;
      const cur = t.effBid; if (!cur) return;
      const m = t.m; const cpa = cpaFor(c.name);
      let nb = null; let reason = ''; let pr = 'medium'; let impact = { type: 'neutral', value: 0 };
      if (m.orders >= 1) {
        if (m.acos > T * 1.15) {
          nb = Math.max(cur * (T / m.acos), cur * (1 - S.maxBidDown / 100));
          reason = `ACOS ${fmtP(m.acos)} is above the ${S.targetAcos}% target on ${fmt$(m.spend)} spend. Lower the bid to bring cost per order in line.`;
          pr = m.spend >= cpa * 2 ? 'high' : 'medium'; impact = { type: 'savings', value: m.spend * (1 - nb / cur) };
        } else if (m.acos < T * 0.75) {
          nb = cur * Math.min(1 + S.maxBidUp / 100, Math.max(1.08, T / m.acos));
          reason = `Profitable: ACOS ${fmtP(m.acos)} against a ${S.targetAcos}% target. Raise the bid to win more of this traffic.`;
          pr = m.orders >= 2 ? 'high' : 'medium'; impact = { type: 'growth', value: m.sales * (nb / cur - 1) };
        }
      } else if (m.spend >= cpa && m.clicks >= S.negMinClicks) {
        const severity = m.spend / cpa;
        if (severity >= 3 && m.clicks >= 20) {
          add({ category: 'bid', priority: 'high', campaignName: c.name, adGroupName: t.adGroupName, campaignId: t.campaignId, adGroupId: t.adGroupId, entityRef: t,
            target: t.text, targetType: t.kind === 'keyword' ? `Keyword (${t.matchType})` : 'Auto target', current: 'enabled', proposed: 'paused', unit: '', field: 'State',
            action: 'Pause target', reason: `${m.clicks} clicks and ${fmt$(m.spend)} spent with 0 orders (${severity.toFixed(1)}x allowed cost per sale).`, impact: { type: 'savings', value: m.spend }, m });
          return;
        }
        nb = cur * (1 - (severity >= 2 ? S.maxBidDown : Math.min(S.maxBidDown, 20)) / 100);
        reason = `${m.clicks} clicks and ${fmt$(m.spend)} spent with no orders. Lower the bid to cut spend while it proves itself.`;
        pr = severity >= 2 ? 'high' : 'medium'; impact = { type: 'savings', value: m.spend * (1 - nb / cur) };
      } else if (m.impressions < S.lowImpressions && m.clicks < 3 && (c.m.acos <= T * 1.2 || c.m.orders === 0)) {
        nb = cur * 1.15;
        reason = `Low visibility: only ${m.impressions.toLocaleString()} impressions in ${days} days. A modest raise tests whether this target can get traction.`;
        pr = 'low'; impact = { type: 'growth', value: 0 };
      }
      if (nb === null) return;
      nb = r2(clamp(nb, S.minBid, S.maxBid));
      if (Math.abs(nb - cur) < 0.02) return;
      add({ category: 'bid', priority: pr, campaignName: c.name, adGroupName: t.adGroupName, campaignId: t.campaignId, adGroupId: t.adGroupId, entityRef: t,
        target: t.text, targetType: t.kind === 'keyword' ? `Keyword (${t.matchType})` : 'Auto target', current: r2(cur), proposed: nb, unit: '$', field: 'Bid',
        action: nb > cur ? 'Increase bid' : 'Decrease bid', reason, impact, m });
    });

    // ---- 5. Placements
    model.placements.forEach((pl) => {
      const c = spC.find((x) => x.id === pl.campaignId); if (!c || c.state !== 'enabled') return;
      if (/amazon business/i.test(pl.placement)) return;
      const m = pl.m; const cur = pl.percentage; const cpa = cpaFor(c.name);
      if (m.clicks < 8) return;
      let np = null; let reason = ''; let pr = 'medium'; let impact = { type: 'neutral', value: 0 };
      const label = pl.placement.replace(/^Placement\s*/i, '');
      if (m.orders >= 1 && m.acos <= T * 0.8 && m.acos < c.m.acos) {
        np = Math.min(S.placementMaxPct, cur + (m.acos <= T * 0.5 ? 25 : 15));
        reason = `${label} converts at ${fmtP(m.acos)} ACOS (campaign: ${fmtP(c.m.acos)}). Bid up on this placement.`;
        pr = m.orders >= 2 ? 'high' : 'medium'; impact = { type: 'growth', value: m.sales * 0.15 };
      } else if (cur > 0 && ((m.orders >= 1 && m.acos > T * 1.3) || (m.orders === 0 && m.spend >= cpa))) {
        np = Math.max(0, cur - (m.acos > T * 2 || m.orders === 0 ? Math.min(cur, 20) : 10));
        reason = m.orders ? `${label} runs at ${fmtP(m.acos)} ACOS on ${fmt$(m.spend)} spend. Its +${cur}% boost is overpaying.` : `${label}: ${fmt$(m.spend)} spent, 0 orders. Remove the +${cur}% boost.`;
        pr = m.spend >= cpa * 2 ? 'high' : 'medium'; impact = { type: 'savings', value: m.spend * (cur - np) / (100 + cur) };
      }
      if (np === null || np === cur) return;
      add({ category: 'placement', priority: pr, campaignName: c.name, adGroupName: '', campaignId: c.id, entityRef: pl,
        target: label, targetType: 'Placement', current: cur, proposed: np, unit: '%', field: 'Percentage',
        action: np > cur ? 'Increase placement adjustment' : 'Decrease placement adjustment', reason, impact, m });
    });

    // ---- 6. Budgets & strategy
    const campaignStats = spC.map((c) => {
      const avg = c.m.spend / Math.max(days, 1);
      const util = c.budget ? avg / c.budget : 0;
      const dmap = campDaily.get(c.name);
      const cappedDays = dmap ? [...dmap.values()].filter((v) => c.budget && v >= c.budget * 0.9).length : null;
      return { id: c.id, avgDaily: avg, util, cappedDays };
    });
    spC.forEach((c) => {
      if (c.state !== 'enabled') return;
      const cs = campaignStats.find((x) => x.id === c.id);
      if (cs.util >= S.budgetCapUtil / 100 && c.m.orders >= 1 && c.m.acos <= T) {
        const nbud = Math.ceil(c.budget * (c.m.acos <= T * 0.6 ? 1.5 : 1.25));
        add({ category: 'budget', priority: 'high', campaignName: c.name, campaignId: c.id, entityRef: c, target: 'Daily budget', targetType: 'Campaign',
          current: c.budget, proposed: nbud, unit: '$', field: 'Daily Budget', action: 'Increase daily budget',
          reason: `Spending ${fmtP(cs.util)} of budget on average${cs.cappedDays !== null ? ` (${cs.cappedDays} of ${days} days at or near the cap)` : ''} at a profitable ${fmtP(c.m.acos)} ACOS. It is losing sales when the budget runs out.`,
          impact: { type: 'growth', value: c.m.sales * (nbud / c.budget - 1) * 0.6 }, m: c.m });
      } else if (cs.util >= S.budgetCapUtil / 100 && c.m.acos > T * 1.5) {
        add({ category: 'budget', priority: 'low', selected: false, campaignName: c.name, campaignId: c.id, entityRef: c, target: 'Daily budget', targetType: 'Campaign',
          current: c.budget, proposed: c.budget, unit: '$', field: 'Daily Budget', action: 'Hold budget, fix efficiency first',
          reason: `Budget-capped (${fmtP(cs.util)} utilisation) but ACOS is ${fmtP(c.m.acos)}. Don't add budget until the bid and negative changes bring ACOS down.`,
          impact: { type: 'neutral', value: 0 }, m: c.m, infoOnly: true });
      } else if (c.m.orders === 0 && c.m.spend >= cpaFor(c.name) * 2 && c.budget > 5) {
        const nbud = Math.max(5, Math.floor(c.budget * 0.6));
        add({ category: 'budget', priority: 'medium', campaignName: c.name, campaignId: c.id, entityRef: c, target: 'Daily budget', targetType: 'Campaign',
          current: c.budget, proposed: nbud, unit: '$', field: 'Daily Budget', action: 'Reduce daily budget',
          reason: `${fmt$(c.m.spend)} spent with no orders. Limit the downside while the bid changes take effect.`, impact: { type: 'savings', value: Math.max(0, cs.avgDaily - nbud) * 14 }, m: c.m });
      }
      if (/down only/i.test(c.strategy) && c.m.orders >= 3 && c.m.acos <= T * 0.6) {
        add({ category: 'strategy', priority: 'low', selected: false, campaignName: c.name, campaignId: c.id, entityRef: c, target: 'Bidding strategy', targetType: 'Campaign',
          current: c.strategy, proposed: 'Dynamic bids - up and down', unit: '', field: 'Bidding Strategy', action: 'Switch to up and down',
          reason: `Consistently profitable (${fmtP(c.m.acos)} ACOS, ${c.m.orders} orders). Letting Amazon raise bids where a sale is likely can add volume.`, impact: { type: 'growth', value: c.m.sales * 0.1 }, m: c.m });
      }
      if (/fixed/i.test(c.strategy) && c.m.impressions < S.lowImpressions * 4) {
        add({ category: 'strategy', priority: 'low', selected: false, campaignName: c.name, campaignId: c.id, entityRef: c, target: 'Bidding strategy', targetType: 'Campaign',
          current: c.strategy, proposed: 'Dynamic bids - down only', unit: '', field: 'Bidding Strategy', action: 'Switch to down only',
          reason: `Low volume on fixed bids (${c.m.impressions.toLocaleString()} impressions). "Down only" protects spend while bids are raised to find traffic.`, impact: { type: 'neutral', value: 0 }, m: c.m });
      }
    });

    // ---- 7. Product ads in shared ad groups bleeding spend
    model.ads.forEach((a) => {
      if (a.state !== 'enabled') return;
      const g = model.adGroups.get(a.adGroupId); if (!g || g.ads.filter((x) => x.state === 'enabled').length < 2) return;
      const cpa = a.m.orders ? a.m.aov * T : accountAov * T;
      const bad = (a.m.orders === 0 && a.m.spend >= cpa * 2) || (a.m.orders > 0 && a.m.acos > T * 2.5 && a.m.spend >= cpa * 3);
      if (!bad) return;
      add({ category: 'productAd', priority: a.m.spend >= cpa * 4 ? 'high' : 'medium', campaignName: a.campaignName, adGroupName: a.adGroupName, campaignId: a.campaignId, adGroupId: a.adGroupId, entityRef: a,
        target: `${a.sku}${a.asin ? ' · ' + a.asin : ''}`, targetType: 'Product ad', current: 'enabled', proposed: 'paused', unit: '', field: 'State',
        action: 'Pause product ad in this ad group',
        reason: a.m.orders ? `ACOS ${fmtP(a.m.acos)} on ${fmt$(a.m.spend)} spend in a shared ad group. It takes budget from the products that convert profitably here.` : `${fmt$(a.m.spend)} spend with no orders in a shared ad group.`,
        impact: { type: 'savings', value: a.m.spend - a.m.sales * T }, m: a.m });
    });

    // ---------------------------------------------- summaries
    const sevOrder = { high: 0, medium: 1, low: 2 };
    recs.sort((a, b) => sevOrder[a.priority] - sevOrder[b.priority] || (b.impact.value || 0) - (a.impact.value || 0));

    const termsTagged = terms.map((t) => {
      const cpa = cpaFor(t.campaignName); let tag = 'Learning';
      if (t.m.orders > 0) tag = t.m.acos <= T ? 'Winner' : (t.m.acos <= T * 1.5 ? 'Profitable-ish' : 'Unprofitable');
      else if (t.m.spend >= cpa && t.m.clicks >= S.negMinClicks) tag = 'Wasted';
      else if (t.m.clicks >= 3) tag = 'Watch';
      return Object.assign(t, { tag, isAsin: isAsin(t.term) });
    }).sort((a, b) => b.m.spend - a.m.spend);
    const wasted = termsTagged.filter((t) => t.m.orders === 0);
    const wastedSpend = r2(wasted.reduce((s, t) => s + t.m.spend, 0));
    const stTotal = derive(terms.reduce((a, t) => addM(a, t.m), emptyM()));

    // Products (by SKU across campaigns)
    const prodMap = new Map();
    model.ads.forEach((a) => {
      const k = a.sku || a.asin; if (!prodMap.has(k)) prodMap.set(k, { sku: a.sku, asin: a.asin, campaigns: new Set(), m: emptyM() });
      const p = prodMap.get(k); p.campaigns.add(a.campaignName); addM(p.m, a.m);
    });
    const products = [...prodMap.values()].map((p) => {
      derive(p.m); p.campaigns = [...p.campaigns];
      p.breakEvenCpc = p.m.orders ? p.m.aov * T * p.m.cvr : 0;
      return p;
    }).sort((a, b) => b.m.spend - a.m.spend);

    const campaigns = spC.map((c) => {
      const cs = campaignStats.find((x) => x.id === c.id);
      return { id: c.id, name: c.name, state: c.state, targetingType: c.targetingType, budget: c.budget, strategy: c.strategy, portfolio: c.portfolio,
        adGroups: c.adGroups.length, targets: model.targets.filter((t) => t.campaignId === c.id).length, negatives: c.negatives.length,
        skus: [...new Set(model.ads.filter((a) => a.campaignId === c.id).map((a) => a.sku))],
        avgDaily: cs.avgDaily, util: cs.util, cappedDays: cs.cappedDays, m: c.m,
        placements: c.placements.map((p) => ({ placement: p.placement.replace(/^Placement\s*/i, ''), percentage: p.percentage, m: p.m })),
        recCount: recs.filter((r) => r.campaignId === c.id).length };
    }).sort((a, b) => b.m.spend - a.m.spend);

    // Health score
    const acosScore = total.sales ? clamp(1 - (total.acos - T) / (T * 1.5), 0, 1) : 0;
    const wasteScore = clamp(1 - (wastedSpend / Math.max(stTotal.spend, 1) - 0.35) / 0.6, 0, 1);
    const cvrScore = clamp(total.cvr / 0.12, 0, 1);
    const ctrScore = clamp(total.ctr / 0.006, 0, 1);
    const manualShare = spC.filter((c) => /manual/i.test(c.targetingType)).length / Math.max(spC.length, 1);
    const structScore = clamp(0.4 + manualShare * 0.6 + (model.negatives.length > 0 ? 0.1 : 0), 0, 1);
    const health = Math.round(acosScore * 40 + wasteScore * 20 + cvrScore * 15 + ctrScore * 10 + structScore * 15);
    const healthParts = [
      { label: 'ACOS vs target', score: acosScore, weight: 40 }, { label: 'Spend efficiency', score: wasteScore, weight: 20 },
      { label: 'Conversion rate', score: cvrScore, weight: 15 }, { label: 'Click-through rate', score: ctrScore, weight: 10 },
      { label: 'Account structure', score: structScore, weight: 15 },
    ];

    const insights = buildInsights({ total, T, S, campaigns, wastedSpend, stTotal, termsTagged, products, recs, manualShare, days, model });

    return {
      settings: S, period: { start: periodStart, end: periodEnd, days }, stSource, total, stTotal, daily,
      campaigns, terms: termsTagged, ngrams: grams, products, recs, health, healthParts, insights,
      wastedSpend, other: bulk.other || [],
      counts: { campaigns: spC.length, enabled: spC.filter((c) => c.state === 'enabled').length, adGroups: model.adGroups.size, targets: model.targets.length, negatives: model.negatives.length, terms: terms.length, ads: model.ads.length },
      _model: model, _headers: bulk.headers, _config: bulk.config || {},
    };
  }

  function buildInsights({ total, T, S, campaigns, wastedSpend, stTotal, termsTagged, products, recs, manualShare, days }) {
    const out = [];
    const a = total.acos;
    out.push({ kind: a <= T ? 'good' : (a <= T * 1.4 ? 'warning' : 'critical'), title: `Account ACOS ${fmtP(a)} against a ${S.targetAcos}% target`,
      text: `${fmt$(total.spend)} ad spend produced ${fmt$(total.sales)} in sales (${total.roas.toFixed(2)}x ROAS) over ${days} days.` });
    const best = campaigns.filter((c) => c.m.orders > 0).sort((x, y) => x.m.acos - y.m.acos)[0];
    if (best) out.push({ kind: 'good', title: `Top performer: ${best.name}`, text: `${fmtP(best.m.acos)} ACOS, ${best.m.orders} orders, ${fmt$(best.m.sales)} in sales. It gets more budget and higher bids.` });
    const excess = (c) => c.m.spend - c.m.sales * T;
    const worst = campaigns.filter((c) => c.m.spend > 0).sort((x, y) => excess(y) - excess(x))[0];
    if (worst && worst.m.acos > T * 1.3 && excess(worst) > 0) out.push({ kind: 'critical', title: `Biggest drag: ${worst.name}`, text: `${fmt$(worst.m.spend)} spend at ${fmtP(worst.m.acos)} ACOS. Bid reductions and negatives are queued for it.` });
    if (stTotal.spend > 0) out.push({ kind: wastedSpend / stTotal.spend > 0.6 ? 'warning' : 'info', title: `${fmtP(wastedSpend / stTotal.spend)} of search-term spend had no orders`,
      text: `${fmt$(wastedSpend)} went to ${termsTagged.filter((t) => t.m.orders === 0).length} search terms with no orders. Most have too few clicks to judge yet. Terms that crossed the threshold are queued as negatives.` });
    if (manualShare === 0) out.push({ kind: 'warning', title: 'All campaigns are Auto-targeted', text: `There are no manual Exact campaigns. ${recs.filter((r) => r.category === 'harvest').length} converting search terms are ready to move into new manual campaigns.` });
    const loss = products.filter((p) => p.m.orders > 0 && p.m.acos > T * 2);
    loss.forEach((p) => out.push({ kind: 'critical', title: `${p.sku} is unprofitable to advertise at current CPCs`, text: `Average order value ${fmt$(p.m.aov)} and ${fmtP(p.m.cvr)} conversion rate mean a click is worth at most ${fmt$(p.breakEvenCpc)} at a ${S.targetAcos}% ACOS. It is paying ${fmt$(p.m.cpc)}.` }));
    const capped = campaigns.filter((c) => c.util >= S.budgetCapUtil / 100);
    if (capped.length) out.push({ kind: 'info', title: `${capped.length} campaign${capped.length > 1 ? 's' : ''} running out of budget`, text: capped.map((c) => `${c.name} (${fmtP(c.util)})`).join(', ') });
    return out;
  }

  // ---------------------------------------------------------------- bulk output
  const STANDARD_HEADERS = ['Product', 'Entity', 'Operation', 'Campaign ID', 'Ad Group ID', 'Portfolio ID', 'Ad ID', 'Keyword ID', 'Product Targeting ID', 'Campaign Name', 'Ad Group Name', 'Campaign Name (Informational only)', 'Ad Group Name (Informational only)', 'Portfolio Name (Informational only)', 'Start Date', 'End Date', 'Targeting Type', 'State', 'Campaign State (Informational only)', 'Ad Group State (Informational only)', 'Daily Budget', 'SKU', 'ASIN (Informational only)', 'Eligibility Status (Informational only)', 'Reason for Ineligibility (Informational only)', 'Ad Group Default Bid', 'Ad Group Default Bid (Informational only)', 'Bid', 'Keyword Text', 'Native Language Keyword', 'Native Language Locale', 'Match Type', 'Bidding Strategy', 'Placement', 'Percentage', 'Product Targeting Expression', 'Resolved Product Targeting Expression (Informational only)', 'Audience ID', 'Shopper Cohort Percentage', 'Shopper Cohort Type', 'Segment Name (Informational only)', 'Sites', 'Off-Amazon ad serving', 'Video Asset ID', 'Video Headline', 'Video Description', 'Video Optimized Text', 'Impressions', 'Clicks', 'Click-through Rate', 'Spend', 'Sales', 'Orders', 'Units', 'Conversion Rate', 'ACOS', 'CPC', 'ROAS'];
  const METRIC_COLS = /^(impressions|clicks|click-through rate|spend|sales|orders|units|conversion rate|acos|cpc|roas)$/i;

  /**
   * Build bulk rows (array of objects keyed by header) from selected recommendations.
   * opts: {date: 'YYYYMMDD', namingSuffix}
   */
  function buildBulkRows(result, selectedRecs, opts = {}) {
    const headers = result._headers && result._headers.length ? result._headers : STANDARD_HEADERS;
    const S = result.settings;
    const has = (h) => headers.includes(h);
    const blank = () => { const o = {}; headers.forEach((h) => { o[h] = ''; }); o.Product = 'Sponsored Products'; return o; };
    const fromRaw = (e) => { const o = {}; headers.forEach((h) => { o[h] = METRIC_COLS.test(h.trim()) ? '' : (e.raw[h] === undefined ? '' : e.raw[h]); }); o.Product = o.Product || 'Sponsored Products'; o.Operation = V.update; if (o.Placement) o.Placement = placementValue(o.Placement); return o; };
    const rows = [];
    const today = opts.date || new Date().toISOString().slice(0, 10).replace(/-/g, '');
    // Use the template's own enum values when its Config sheet is present
    const cfg = result._config || {};
    const squash = (v) => String(v).toLowerCase().replace(/[^a-z]/g, '');
    const pick = (key, want, fallback) => { const vals = cfg[key] || []; return vals.find((v) => squash(v) === squash(want)) || fallback; };
    const V = {
      manual: pick('SponsoredProductsCreateCampaignTargeting_types', 'manual', 'Manual'),
      exact: pick('SponsoredProductsCreateKeywordMatch_types', 'exact', 'Exact'),
      negExact: pick('SponsoredProductsCreateNegativeKeywordMatch_types', 'negativeExact', 'Negative Exact'),
      negPhrase: pick('SponsoredProductsCreateNegativeKeywordMatch_types', 'negativePhrase', 'Negative Phrase'),
      create: pick('SponsoredProductsOperationNames', 'create', 'Create'),
      update: pick('SponsoredProductsOperationNames', 'update', 'Update'),
    };
    const placementValue = (v) => pick('SponsoredProductsUpdateBiddingAdjustmentPlacements', String(v).replace(/^placement\s*/i, 'placement '), v);
    const suffix = opts.namingSuffix || 'Exact | PAMZ';

    // Harvest → new campaigns, one per source ad group
    const harvest = selectedRecs.filter((r) => r.category === 'harvest');
    const groups = new Map();
    harvest.forEach((r) => { if (!groups.has(r.adGroupId)) groups.set(r.adGroupId, []); groups.get(r.adGroupId).push(r); });
    let n = 0;
    groups.forEach((list, gid) => {
      n++;
      const src = list[0];
      const cid = `PAMZ-C${n}-${today}`; const agid = `PAMZ-AG${n}-${today}`;
      const cname = `${src.campaignName} | ${suffix}`.slice(0, 128);
      const c = blank(); Object.assign(c, { Entity: 'Campaign', Operation: V.create, 'Campaign ID': cid, 'Campaign Name': cname, 'Start Date': today, 'Targeting Type': V.manual, State: 'enabled', 'Daily Budget': S.harvestBudget, 'Bidding Strategy': 'Dynamic bids - down only' }); rows.push(c);
      const avgBid = r2(list.reduce((s, r) => s + num(r.proposed), 0) / list.length);
      const g = blank(); Object.assign(g, { Entity: 'Ad Group', Operation: V.create, 'Campaign ID': cid, 'Ad Group ID': agid, 'Ad Group Name': `${src.adGroupName} | Exact`.slice(0, 255), State: 'enabled', 'Ad Group Default Bid': avgBid }); rows.push(g);
      (src.sourceSkus || []).forEach((s) => { const a = blank(); Object.assign(a, { Entity: 'Product Ad', Operation: V.create, 'Campaign ID': cid, 'Ad Group ID': agid, State: 'enabled', SKU: s.sku }); if (!s.sku && has('ASIN')) a.ASIN = s.asin; rows.push(a); });
      list.forEach((r) => {
        const k = blank();
        if (isAsin(r.target)) Object.assign(k, { Entity: 'Product Targeting', Operation: V.create, 'Campaign ID': cid, 'Ad Group ID': agid, State: 'enabled', Bid: num(r.proposed), 'Product Targeting Expression': `asin="${r.target.toUpperCase()}"` });
        else Object.assign(k, { Entity: 'Keyword', Operation: V.create, 'Campaign ID': cid, 'Ad Group ID': agid, State: 'enabled', Bid: num(r.proposed), 'Keyword Text': r.target, 'Match Type': V.exact });
        rows.push(k);
      });
    });

    // Negatives
    const seenNeg = new Set();
    selectedRecs.filter((r) => r.category === 'negative' || r.category === 'ngram').forEach((r) => {
      const key = `${r.campaignId}|${r.adGroupId}|${r.target}|${r.proposed}`; if (seenNeg.has(key)) return; seenNeg.add(key);
      const o = blank();
      if (/asin/i.test(r.proposed)) Object.assign(o, { Entity: 'Negative Product Targeting', Operation: V.create, 'Campaign ID': r.campaignId, 'Ad Group ID': r.adGroupId, State: 'enabled', 'Product Targeting Expression': `asin="${r.target.toUpperCase()}"` });
      else Object.assign(o, { Entity: 'Negative Keyword', Operation: V.create, 'Campaign ID': r.campaignId, 'Ad Group ID': r.adGroupId, State: 'enabled', 'Keyword Text': r.target, 'Match Type': /phrase/i.test(r.proposed) ? V.negPhrase : V.negExact });
      rows.push(o);
    });

    // Updates
    selectedRecs.forEach((r) => {
      if (r.infoOnly || !r.entityRef || !r.entityRef.raw && !(r.entityRef.row && r.entityRef.row.raw)) return;
      const e = r.entityRef.raw ? r.entityRef : r.entityRef.row;
      if (['bid', 'placement', 'budget', 'strategy', 'productAd'].indexOf(r.category) < 0) return;
      const o = fromRaw(e);
      if (r.field === 'Bid') o.Bid = num(r.proposed);
      else if (r.field === 'State') o.State = r.proposed;
      else if (r.field === 'Percentage') o.Percentage = num(r.proposed);
      else if (r.field === 'Daily Budget') o['Daily Budget'] = num(r.proposed);
      else if (r.field === 'Bidding Strategy') o['Bidding Strategy'] = r.proposed;
      rows.push(o);
    });
    // Merge multiple updates to the same entity (e.g. budget + strategy on one campaign)
    const merged = []; const idx = new Map();
    rows.forEach((o) => {
      if (o.Operation !== V.update) { merged.push(o); return; }
      const k = [o.Entity, o['Campaign ID'], o['Ad Group ID'], o['Ad ID'], o['Keyword ID'], o['Product Targeting ID'], o.Placement].join('|');
      if (idx.has(k)) { const prev = idx.get(k); ['Bid', 'State', 'Percentage', 'Daily Budget', 'Bidding Strategy'].forEach((f) => { if (o[f] !== '' && o[f] !== prev[f]) prev[f] = o[f]; }); }
      else { idx.set(k, o); merged.push(o); }
    });
    return { headers, rows: merged };
  }

  /** Write bulk workbook with SheetJS. Returns workbook. */
  function bulkWorkbook(XLSX, bulkRows) {
    const { headers, rows } = bulkRows;
    const aoa = [headers].concat(rows.map((o) => headers.map((h) => (o[h] === undefined ? '' : o[h]))));
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    // force ID columns to text so Excel never converts them
    const idCols = headers.map((h, i) => (/ ID$/.test(h) ? i : -1)).filter((i) => i >= 0);
    for (let r = 1; r < aoa.length; r++) idCols.forEach((c) => { const ref = XLSX.utils.encode_cell({ r, c }); if (ws[ref] && ws[ref].v !== '') { ws[ref].t = 's'; ws[ref].v = String(ws[ref].v); delete ws[ref].w; } });
    ws['!cols'] = headers.map((h) => ({ wch: Math.min(40, Math.max(10, h.length)) }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sponsored Products Campaigns');
    return wb;
  }

  return { DEFAULT_SETTINGS, parseWorkbook, analyze, buildBulkRows, bulkWorkbook, ngrams, derive, emptyM, addM, isAsin, fmt$, fmtP, toDateStr };
});
