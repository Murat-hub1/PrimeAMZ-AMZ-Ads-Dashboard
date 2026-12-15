/*
 * PrimeAMZ Ads Engine
 * Parses Amazon Ads bulk sheets, Sponsored Products search term reports and
 * Sponsored Brands keyword / search term reports,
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
    analysisDays: 0,         // 0 = the uploaded period; 7/14/30/60/90 = rolling window from the report history; -1 = custom dates (analysisRange)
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
  const cnt = (n) => (Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1));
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

  // Columns only Sponsored Brands reports have
  const SB_HINT = /new-to-brand|viewable impressions|top-of-search impression share|branded searches|^cost type$|vcpm|^5 second views/;
  /** Detect file kind and parse. Returns {kind:'bulk'|'st'|'sb', ...} */
  function parseWorkbook(XLSX, wb, fileName) {
    const spName = findSheet(wb, /^sponsored products campaigns$/i);
    if (spName) return parseBulk(XLSX, wb, fileName);
    const sheetName = wb.SheetNames[0];
    const { headers, rows } = sheetRows(XLSX, wb.Sheets[sheetName]);
    const hs = headers.map(normKey);
    const isSB = hs.some((h) => SB_HINT.test(h)) || /sponsored[_ ]?brands/i.test(sheetName) || /sponsored[_ ]?brands/i.test(fileName || '');
    if (isSB && (hs.includes('targeting') || hs.includes('keyword text') || hs.includes('customer search term'))) return parseSBReport(headers, rows, fileName);
    if (hs.includes('customer search term')) return parseSearchTerms(headers, rows, fileName);
    throw new Error(`"${fileName}" is not a recognised file. Upload an Amazon Ads bulk file (with a "Sponsored Products Campaigns" sheet), a Sponsored Products Search Term report or a Sponsored Brands Keyword / Search Term report.`);
  }

  function parseSBReport(headers, rows, fileName) {
    const p = picker(headers);
    const out = [];
    rows.forEach((r) => {
      const camp = str(p(r, 'Campaign Name')); if (!camp) return;
      const impr = num(p(r, 'Impressions'));
      let tos = num(p(r, 'Top-of-search Impression Share', /top-of-search impression share/));
      if (tos > 1) tos /= 100;
      out.push({
        date: toDateStr(p(r, 'Start Date', 'Date')),
        endDate: toDateStr(p(r, 'End Date', 'Date')),
        campaignName: camp,
        adGroupName: str(p(r, 'Ad Group Name')),
        targeting: str(p(r, 'Targeting', 'Keyword Text', 'Keyword')),
        matchType: str(p(r, 'Match Type')) || '-',
        term: str(p(r, 'Customer Search Term')).toLowerCase(),
        m: metricsFrom({
          impressions: impr, clicks: p(r, 'Clicks'), spend: p(r, 'Spend', /^spend/),
          sales: p(r, /^\d+ day total sales$/, /^\d+ day total sales/, /total sales/, 'Sales'),
          orders: p(r, /^\d+ day total orders \(#\)$/, /^\d+ day total orders/, /total orders/, 'Orders'),
          units: p(r, /^\d+ day total units \(#\)$/, /^\d+ day total units/, /total units/, 'Units'),
        }),
        x: { ntbOrders: num(p(r, /new-to-brand orders/)), ntbSales: num(p(r, /new-to-brand sales$/)), dpv: num(p(r, /detail page views/)), tosW: tos * impr },
      });
    });
    const dates = out.flatMap((x) => [x.date, x.endDate]).filter(Boolean).sort();
    const currency = rows.length ? str(p(rows[0], 'Currency')) : '';
    return { kind: 'sb', fileName, rows: out, startDate: dates[0] || '', endDate: dates[dates.length - 1] || '', currency, hasTerms: out.some((x) => x.term) };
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

    // Sponsored Brands entities (keywords / targets) so SB changes can go into the bulk file
    const sb = { sheets: {}, entities: [] };
    [/^sponsored brands campaigns$/i, /^sb multi ad group campaigns$/i].forEach((re) => {
      const n = findSheet(wb, re); if (!n) return;
      const s = sheetRows(XLSX, wb.Sheets[n]); const q = picker(s.headers);
      const ents = s.rows.filter((r) => str(q(r, 'Entity'))).map((r) => ({
        sheet: n, entity: str(q(r, 'Entity')),
        campaignId: idStr(q(r, 'Campaign ID')), adGroupId: idStr(q(r, 'Ad Group ID')), keywordId: idStr(q(r, 'Keyword ID')), targetId: idStr(q(r, 'Product Targeting ID')),
        campaignName: str(q(r, 'Campaign Name')) || str(q(r, 'Campaign Name (Informational only)')),
        adGroupName: str(q(r, 'Ad Group Name')) || str(q(r, 'Ad Group Name (Informational only)')),
        state: str(q(r, 'State')).toLowerCase(), bid: num(q(r, 'Bid')),
        keywordText: str(q(r, 'Keyword Text')), matchType: str(q(r, 'Match Type')),
        expression: str(q(r, 'Product Targeting Expression')) || str(q(r, 'Resolved Product Targeting Expression (Informational only)')),
        raw: r,
      }));
      if (!ents.length) return;
      const cn = new Map(); const gn = new Map();
      ents.forEach((e) => { if (e.entity === 'Campaign' && e.campaignName) cn.set(e.campaignId, e.campaignName); if (e.entity === 'Ad Group' && e.adGroupName) gn.set(e.adGroupId, e.adGroupName); });
      ents.forEach((e) => { if (!e.campaignName) e.campaignName = cn.get(e.campaignId) || ''; if (!e.adGroupName) e.adGroupName = gn.get(e.adGroupId) || ''; });
      sb.sheets[n] = s.headers; sb.entities.push(...ents);
    });

    // Config sheet: the enum values Amazon's validator accepts for this template
    const config = {};
    const cfgName = findSheet(wb, /^config$/i);
    if (cfgName) {
      XLSX.utils.sheet_to_json(wb.Sheets[cfgName], { header: 1, defval: '' }).forEach((r) => {
        const k = str(r[0]); if (k) config[k] = r.slice(1).map(str).filter(Boolean);
      });
    }
    return { kind: 'bulk', fileName, headers, entities, embeddedST, other, config, sb };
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

  // ---------------------------------------------------------------- report history
  function scaleRow(r, f, a, b) {
    const m = {}; Object.keys(r.m).forEach((k) => { m[k] = r.m[k] * f; });
    const o = Object.assign({}, r, { date: a, endDate: b, m, scaled: f });
    if (r.x) { o.x = {}; Object.keys(r.x).forEach((k) => { o.x[k] = r.x[k] * f; }); }
    return o;
  }
  /**
   * Merge report rows from several uploads into one set for [from, to].
   * Newest upload wins for any day two reports both cover; rows spanning several
   * days (summary reports) are prorated to the days kept.
   * reports: [{uploadedAt, start, end, rows}]
   */
  function combineReports(reports, from, to) {
    const sorted = reports.filter((r) => r.start && r.end).slice().sort((a, b) => String(b.uploadedAt || '').localeCompare(String(a.uploadedAt || '')));
    const covered = new Set(); const out = []; let used = 0;
    sorted.forEach((rep) => {
      const a0 = rep.start > from ? rep.start : from; const b0 = rep.end < to ? rep.end : to;
      if (a0 > b0) return;
      const own = new Set();
      for (let d = a0; d <= b0; d = addDays(d, 1)) if (!covered.has(d)) own.add(d);
      if (!own.size) return;
      used++;
      (rep.rows || []).forEach((r) => {
        const a = r.date || rep.start; const b = r.endDate || r.date || rep.end;
        const n = Math.max(1, daysBetween(a, b));
        const keep = [];
        for (let i = 0; i < n; i++) { const d = addDays(a, i); if (own.has(d)) keep.push(d); }
        if (!keep.length) return;
        out.push(keep.length === n ? r : scaleRow(r, keep.length / n, keep[0], keep[keep.length - 1]));
      });
      own.forEach((d) => covered.add(d));
    });
    return { rows: out, coveredDays: covered.size, reports: used, days: daysBetween(from, to) };
  }
  /** Daily totals + overall totals of a report (stored as metadata for timelines). */
  function reportSummary(rows) {
    const daily = dailySeries(rows).map((d) => ({ date: d.date, impressions: Math.round(d.impressions), clicks: r2(d.clicks), spend: r2(d.spend), sales: r2(d.sales), orders: r2(d.orders) }));
    const total = derive(rows.reduce((a, r) => addM(a, r.m), emptyM()));
    return { daily, total: { impressions: total.impressions, clicks: total.clicks, spend: total.spend, sales: total.sales, orders: total.orders, units: total.units } };
  }

  const fmt$ = (n) => '$' + (Math.round(n * 100) / 100).toFixed(2);
  const fmtP = (n) => (isFinite(n) ? (n * 100).toFixed(1) + '%' : '∞');

  /**
   * Main analysis.
   * inputs: {bulk, st, sb, window, settings}
   *  st  – SP search-term data: a parsed report, or {source:'library', rows, startDate, endDate}
   *        built from the report history for a rolling window (7/14/30/60/90 days)
   *  sb  – Sponsored Brands report rows for the same dates ({rows, startDate, endDate})
   *  window – {days, coveredDays, reports, bulkDays} describing the window (optional)
   */
  function analyze({ bulk, st, sb, window: win, settings: userSettings = {} }) {
    const S = Object.assign({}, DEFAULT_SETTINGS, userSettings);
    const T = S.targetAcos / 100;
    const model = buildModel(bulk);
    const stRows = st ? st.rows : (bulk.embeddedST || []);
    const useWin = !!(st && st.source === 'library');
    const stSource = st ? (useWin ? 'library' : 'report') : (bulk.embeddedST ? 'bulk' : 'none');
    const periodStart = st ? st.startDate : ''; const periodEnd = st ? st.endDate : '';
    const days = periodStart && periodEnd ? daysBetween(periodStart, periodEnd) : S.periodDays;
    const wl = win && win.custom ? `${days} selected days` : `last ${days} days`;

    // Rolling window: campaign and target metrics come from the report history, not the bulk file
    const winT = new Map(); const winCamp = new Map();
    const tKey = (camp, ag, text, mt) => { const m = String(mt || '').toLowerCase(); return `${camp}||${ag}||${String(text || '').toLowerCase()}${/^(exact|phrase|broad)$/.test(m) ? '||' + m : ''}`; };
    if (useWin) {
      stRows.forEach((r) => {
        const k = tKey(r.campaignName, r.adGroupName, r.targeting, r.matchType);
        if (!winT.has(k)) winT.set(k, emptyM()); addM(winT.get(k), r.m);
        if (!winCamp.has(r.campaignName)) winCamp.set(r.campaignName, emptyM()); addM(winCamp.get(r.campaignName), r.m);
      });
      winT.forEach(derive); winCamp.forEach(derive);
      model.campaigns.forEach((c) => { c.mBulk = c.m; c.m = winCamp.get(c.name) || derive(emptyM()); });
    }

    // Account totals: from campaign rows
    const spC = model.campaigns;
    const total = emptyM(); spC.forEach((c) => addM(total, c.m)); derive(total);
    // search-term data only lists searches that got a click, so impressions/CTR always come from the bulk file
    const totalBulk = useWin ? derive(spC.reduce((a, c) => addM(a, c.mBulk), emptyM())) : total;
    const accountAov = total.aov || 50;
    const brandList = S.brandTerms.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
    const campAov = (name) => { const c = spC.find((x) => x.name === name); return c && c.m.orders >= 2 ? c.m.aov : accountAov; };
    const cpaFor = (name) => campAov(name) * T;

    // Search terms
    const terms = aggregateTerms(stRows, model);
    const decisionTerms = terms;
    const daily = dailySeries(stRows);
    const campDaily = dailyByCampaign(stRows);

    // Existing coverage
    const exactKeywords = new Set(model.targets.filter((t) => t.kind === 'keyword' && /exact/i.test(t.matchType) && t.state !== 'archived').map((t) => t.keywordText.toLowerCase()));
    const asinTargets = new Set(model.targets.filter((t) => /asin="/i.test(t.expression)).map((t) => (t.expression.match(/asin="([^"]+)"/i) || [])[1]).filter(Boolean).map((x) => x.toLowerCase()));
    const negSet = new Set(model.negatives.map((n) => `${n.campaignId}|${n.adGroupId || ''}|${(n.keywordText || n.expression).toLowerCase()}`));
    const campNegSet = new Set(model.negatives.filter((n) => n.entity === 'Campaign Negative Keyword').map((n) => `${n.campaignId}|${n.keywordText.toLowerCase()}`));
    const isNegated = (cid, gid, text) => negSet.has(`${cid}|${gid}|${text}`) || negSet.has(`${cid}||${text}`) || campNegSet.has(`${cid}|${text}`) || negSet.has(`${cid}|${gid}|asin="${text}"`);

    const recs = []; let rid = 0;
    const add = (r) => { r.id = 'r' + (++rid); r.key = [r.category, r.campaignId || r.campaignName || '', r.adGroupId || '', r.target, r.field].join('|'); r.original = r.proposed; if (r.selected === undefined) r.selected = r.priority !== 'low'; r.defaultSelected = r.selected; recs.push(r); return r; };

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
        reason: `${cnt(t.m.orders)} order${t.m.orders >= 1.05 ? 's' : ''}, ${fmt$(t.m.sales)} sales at ${fmtP(t.m.acos)} ACOS. Move it into a manual Exact campaign to control its bid directly.`,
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
        reason: `${cnt(t.m.clicks)} clicks and ${fmt$(t.m.spend)} spent with no orders${useWin ? ` in the ${wl}` : ''}. That is ${(t.m.spend / cpa).toFixed(1)}x the spend one sale is allowed at ${S.targetAcos}% ACOS (${fmt$(cpa)}).`,
        impact: { type: 'savings', value: t.m.spend * 14 / Math.max(days, 1) },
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
            reason: `"${g.gram}" appears in ${g.terms} search terms: ${cnt(g.m.clicks)} clicks, ${fmt$(g.m.spend)} spend and 0 orders. Check that it is irrelevant before negating.`,
            impact: { type: 'savings', value: g.m.spend / groups.size * 14 / Math.max(days, 1) }, m: g.m,
          });
        });
      });
    });

    // ---- 4. Bid optimisation on targets / keywords
    model.targets.forEach((t) => {
      if (t.state !== 'enabled') return;
      const c = spC.find((x) => x.id === t.campaignId); if (!c || c.state !== 'enabled') return;
      const cur = t.effBid; if (!cur) return;
      // with a rolling window, judge the target on its search-term history for those days
      const winM = useWin && winCamp.has(c.name) ? (winT.get(tKey(c.name, t.adGroupName, t.text, t.kind === 'keyword' ? t.matchType : '-')) || derive(emptyM())) : null;
      const m = winM || t.m; const cpa = cpaFor(c.name);
      let nb = null; let reason = ''; let pr = 'medium'; let impact = { type: 'neutral', value: 0 };
      if (m.orders >= 1) {
        if (m.acos > T * 1.15) {
          nb = Math.max(cur * (T / m.acos), cur * (1 - S.maxBidDown / 100));
          reason = `ACOS ${fmtP(m.acos)} is above the ${S.targetAcos}% target on ${fmt$(m.spend)} spend${winM ? ` (${wl})` : ''}. Lower the bid to bring cost per order in line.`;
          pr = m.spend >= cpa * 2 ? 'high' : 'medium'; impact = { type: 'savings', value: m.spend * (1 - nb / cur) };
        } else if (m.acos < T * 0.75) {
          nb = cur * Math.min(1 + S.maxBidUp / 100, Math.max(1.08, T / m.acos));
          reason = `Profitable: ACOS ${fmtP(m.acos)} against a ${S.targetAcos}% target${winM ? ` over the ${wl}` : ''}. Raise the bid to win more of this traffic.`;
          pr = m.orders >= 2 ? 'high' : 'medium'; impact = { type: 'growth', value: m.sales * (nb / cur - 1) };
        }
      } else if (m.spend >= cpa && m.clicks >= S.negMinClicks) {
        const severity = m.spend / cpa;
        if (severity >= 3 && m.clicks >= 20) {
          add({ category: 'bid', priority: 'high', campaignName: c.name, adGroupName: t.adGroupName, campaignId: t.campaignId, adGroupId: t.adGroupId, entityRef: t,
            target: t.text, targetType: t.kind === 'keyword' ? `Keyword (${t.matchType})` : 'Auto target', current: 'enabled', proposed: 'paused', unit: '', field: 'State',
            action: 'Pause target', reason: `${cnt(m.clicks)} clicks and ${fmt$(m.spend)} spent with 0 orders${winM ? ` in the ${wl}` : ''} (${severity.toFixed(1)}x allowed cost per sale).`, impact: { type: 'savings', value: m.spend }, m });
          return;
        }
        nb = cur * (1 - (severity >= 2 ? S.maxBidDown : Math.min(S.maxBidDown, 20)) / 100);
        reason = `${cnt(m.clicks)} clicks and ${fmt$(m.spend)} spent with no orders${winM ? ` in the ${wl}` : ''}. Lower the bid to cut spend while it proves itself.`;
        pr = severity >= 2 ? 'high' : 'medium'; impact = { type: 'savings', value: m.spend * (1 - nb / cur) };
      } else if (!winM && m.impressions < S.lowImpressions && m.clicks < 3 && (c.m.acos <= T * 1.2 || c.m.orders === 0)) {
        nb = cur * 1.15;
        reason = `Low visibility: only ${m.impressions.toLocaleString()} impressions in ${(win && win.bulkDays) || days} days. A modest raise tests whether this target can get traction.`;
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
      const m = pl.m; const cur = pl.percentage; const cpa = cpaFor(c.name); const cm = c.mBulk || c.m;
      if (m.clicks < 8) return;
      let np = null; let reason = ''; let pr = 'medium'; let impact = { type: 'neutral', value: 0 };
      const label = pl.placement.replace(/^Placement\s*/i, '');
      if (m.orders >= 1 && m.acos <= T * 0.8 && m.acos < cm.acos) {
        np = Math.min(S.placementMaxPct, cur + (m.acos <= T * 0.5 ? 25 : 15));
        reason = `${label} converts at ${fmtP(m.acos)} ACOS (campaign: ${fmtP(cm.acos)}). Bid up on this placement.`;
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
          reason: `Consistently profitable (${fmtP(c.m.acos)} ACOS, ${cnt(c.m.orders)} orders). Letting Amazon raise bids where a sale is likely can add volume.`, impact: { type: 'growth', value: c.m.sales * 0.1 }, m: c.m });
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

    // ---- 8. Sponsored Brands (from the SB keyword / search term report)
    const sbRes = sb && sb.rows && sb.rows.length ? analyzeSB(sb, bulk.sb, { S, T, add, accountAov, brandList }) : null;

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
        avgDaily: cs.avgDaily, util: cs.util, cappedDays: cs.cappedDays, m: c.m, mBulk: c.mBulk || c.m,
        placements: c.placements.map((p) => ({ placement: p.placement.replace(/^Placement\s*/i, ''), percentage: p.percentage, m: p.m })),
        recCount: recs.filter((r) => r.campaignId === c.id).length };
    }).sort((a, b) => b.m.spend - a.m.spend);

    // Health score
    const acosScore = total.sales ? clamp(1 - (total.acos - T) / (T * 1.5), 0, 1) : 0;
    const wasteScore = clamp(1 - (wastedSpend / Math.max(stTotal.spend, 1) - 0.35) / 0.6, 0, 1);
    const cvrScore = clamp(total.cvr / 0.12, 0, 1);
    const ctrScore = clamp(totalBulk.ctr / 0.006, 0, 1);
    const manualShare = spC.filter((c) => /manual/i.test(c.targetingType)).length / Math.max(spC.length, 1);
    const structScore = clamp(0.4 + manualShare * 0.6 + (model.negatives.length > 0 ? 0.1 : 0), 0, 1);
    const health = Math.round(acosScore * 40 + wasteScore * 20 + cvrScore * 15 + ctrScore * 10 + structScore * 15);
    const healthParts = [
      { label: 'ACOS vs target', score: acosScore, weight: 40 }, { label: 'Spend efficiency', score: wasteScore, weight: 20 },
      { label: 'Conversion rate', score: cvrScore, weight: 15 }, { label: 'Click-through rate', score: ctrScore, weight: 10 },
      { label: 'Account structure', score: structScore, weight: 15 },
    ];

    const insights = buildInsights({ total, T, S, campaigns, wastedSpend, stTotal, termsTagged, products, recs, manualShare, days, model });
    if (sbRes) insights.push(...sbRes.insights);

    return {
      settings: S, period: { start: periodStart, end: periodEnd, days }, stSource, total, totalBulk, stTotal, daily, sb: sbRes,
      window: Object.assign({ mode: useWin ? 'window' : 'period', days }, win || {}),
      campaigns, terms: termsTagged, ngrams: grams, products, recs, health, healthParts, insights,
      wastedSpend, other: bulk.other || [],
      counts: { campaigns: spC.length, enabled: spC.filter((c) => c.state === 'enabled').length, adGroups: model.adGroups.size, targets: model.targets.length, negatives: model.negatives.length, terms: terms.length, ads: model.ads.length },
      _model: model, _headers: bulk.headers, _config: bulk.config || {}, _sbHeaders: (bulk.sb && bulk.sb.sheets) || {},
    };
  }

  function analyzeSB(sb, sbBulk, { S, T, add, accountAov, brandList }) {
    const rows = sb.rows; const days = sb.startDate && sb.endDate ? daysBetween(sb.startDate, sb.endDate) : S.periodDays;
    const zx = () => ({ ntbOrders: 0, ntbSales: 0, dpv: 0, tosW: 0 });
    const addX = (a, x) => { if (x) Object.keys(a).forEach((k) => { a[k] += x[k] || 0; }); return a; };
    const finish = (o) => { derive(o.m); o.ntbPct = o.m.orders ? o.x.ntbOrders / o.m.orders : 0; o.tosIS = o.m.impressions ? o.x.tosW / o.m.impressions : 0; return o; };
    const total = { m: emptyM(), x: zx() }; const camps = new Map(); const kws = new Map(); const terms = new Map();
    rows.forEach((r) => {
      addM(total.m, r.m); addX(total.x, r.x);
      if (!camps.has(r.campaignName)) camps.set(r.campaignName, { name: r.campaignName, adGroups: new Set(), m: emptyM(), x: zx() });
      const c = camps.get(r.campaignName); c.adGroups.add(r.adGroupName); addM(c.m, r.m); addX(c.x, r.x);
      const kk = `${r.campaignName}||${r.adGroupName}||${r.targeting.toLowerCase()}||${r.matchType.toLowerCase()}`;
      if (!kws.has(kk)) kws.set(kk, { campaignName: r.campaignName, adGroupName: r.adGroupName, keyword: r.targeting, matchType: r.matchType, m: emptyM(), x: zx() });
      const k = kws.get(kk); addM(k.m, r.m); addX(k.x, r.x);
      if (r.term) {
        const tk = `${r.campaignName}||${r.adGroupName}||${r.term}`;
        if (!terms.has(tk)) terms.set(tk, { campaignName: r.campaignName, adGroupName: r.adGroupName, term: r.term, m: emptyM(), x: zx() });
        const t = terms.get(tk); addM(t.m, r.m); addX(t.x, r.x);
      }
    });
    finish(total);
    const campaigns = [...camps.values()].map((c) => { c.adGroups = [...c.adGroups].filter(Boolean); return finish(c); }).sort((a, b) => b.m.spend - a.m.spend);
    const keywords = [...kws.values()].map(finish).sort((a, b) => b.m.spend - a.m.spend);
    const termList = [...terms.values()].map(finish).sort((a, b) => b.m.spend - a.m.spend);

    // Bulk entities for SB keywords (if the bulk file has its Sponsored Brands sheets)
    const ents = (sbBulk && sbBulk.entities) || [];
    const lc = (x) => String(x || '').toLowerCase().trim();
    const kwIdx = new Map(); const campIdx = new Map(); const agIdx = new Map();
    ents.forEach((e) => {
      if (e.entity === 'Keyword') kwIdx.set(`${lc(e.campaignName)}||${lc(e.keywordText)}||${lc(e.matchType)}`, e);
      else if (e.entity === 'Product Targeting') kwIdx.set(`${lc(e.campaignName)}||${lc(e.expression)}||-`, e);
      else if (e.entity === 'Campaign') campIdx.set(lc(e.campaignName), e);
      else if (e.entity === 'Ad Group') agIdx.set(`${lc(e.campaignName)}||${lc(e.adGroupName)}`, e);
    });
    const negSet = new Set(ents.filter((e) => /negative/i.test(e.entity)).map((e) => `${e.campaignId}|${lc(e.keywordText)}`));
    const sbAov = total.m.orders >= 2 ? total.m.sales / total.m.orders : accountAov;
    const cpa = sbAov * T;
    let matched = 0; const recs = [];
    const push = (r) => { const x = add(Object.assign({ sb: true }, r)); recs.push(x); return x; };

    keywords.forEach((k) => {
      const m = k.m; if (!m.spend) return;
      const e = kwIdx.get(`${lc(k.campaignName)}||${lc(k.keyword)}||${lc(k.matchType)}`) || kwIdx.get(`${lc(k.campaignName)}||${lc(k.keyword)}||-`);
      if (e) matched++;
      const live = !e || e.state === 'enabled';
      if (!live) return;
      let f = null; let reason = ''; let pr = 'medium'; let impact = { type: 'neutral', value: 0 }; let pause = false;
      const tos = k.tosIS ? ` Top-of-search impression share is ${fmtP(k.tosIS)}.` : '';
      if (m.orders >= 1 && m.acos > T * 1.15) {
        f = Math.max(T / m.acos, 1 - S.maxBidDown / 100);
        reason = `ACOS ${fmtP(m.acos)} is above the ${S.targetAcos}% target on ${fmt$(m.spend)} spend over ${days} days. Lower the bid to bring cost per order in line.`;
        pr = m.spend >= cpa * 2 ? 'high' : 'medium'; impact = { type: 'savings', value: m.spend * (1 - f) * 14 / days };
      } else if (m.orders >= 1 && m.acos < T * 0.75) {
        f = Math.min(1 + S.maxBidUp / 100, Math.max(1.08, T / m.acos));
        reason = `Profitable: ${fmtP(m.acos)} ACOS on ${cnt(m.orders)} orders${k.ntbPct ? `, ${fmtP(k.ntbPct)} new-to-brand` : ''}.${tos} Raise the bid to win more of this traffic.`;
        pr = m.orders >= 2 ? 'high' : 'medium'; impact = { type: 'growth', value: m.sales * (f - 1) };
      } else if (m.orders === 0 && m.spend >= cpa && m.clicks >= S.negMinClicks) {
        const sev = m.spend / cpa;
        if (sev >= 3 && m.clicks >= 20) { pause = true; reason = `${cnt(m.clicks)} clicks and ${fmt$(m.spend)} spent with 0 orders (${sev.toFixed(1)}x the allowed cost per sale).`; pr = 'high'; impact = { type: 'savings', value: m.spend * 14 / days }; }
        else { f = 1 - (sev >= 2 ? S.maxBidDown : Math.min(S.maxBidDown, 20)) / 100; reason = `${cnt(m.clicks)} clicks and ${fmt$(m.spend)} spent with no orders. Lower the bid while it proves itself.`; pr = sev >= 2 ? 'high' : 'medium'; impact = { type: 'savings', value: m.spend * (1 - f) * 14 / days }; }
      }
      if (f === null && !pause) return;
      const base = { category: pause ? 'sbPause' : 'sbBid', priority: pr, campaignName: k.campaignName, adGroupName: k.adGroupName, target: k.keyword, targetType: `SB keyword (${k.matchType.toLowerCase()})`, reason, impact, m, kw: k };
      if (e) {
        if (pause) push(Object.assign(base, { campaignId: e.campaignId, adGroupId: e.adGroupId, entityRef: e, current: 'enabled', proposed: 'paused', unit: '', field: 'State', action: 'Pause SB keyword' }));
        else {
          const cur = e.bid; if (!cur) return;
          const nb = r2(clamp(cur * f, S.minBid, S.maxBid)); if (Math.abs(nb - cur) < 0.02) return;
          push(Object.assign(base, { campaignId: e.campaignId, adGroupId: e.adGroupId, entityRef: e, current: r2(cur), proposed: nb, unit: '$', field: 'Bid', action: nb > cur ? 'Increase SB bid' : 'Decrease SB bid' }));
        }
      } else {
        const chg = pause ? 'Pause' : `${f > 1 ? '+' : '−'}${Math.round(Math.abs(f - 1) * 100)}% bid`;
        push(Object.assign(base, { current: null, proposed: chg, unit: '', field: pause ? 'State' : 'Bid', infoOnly: true, selected: false,
          action: pause ? 'Pause SB keyword (manual)' : `${f > 1 ? 'Raise' : 'Lower'} SB bid (manual)`,
          reason: reason + ' Apply this in Amazon Ads: the keyword is not in the bulk file\'s Sponsored Brands sheet.' }));
      }
    });

    // SB search terms: negatives for spend with no orders (only when a search term report was uploaded)
    termList.forEach((t) => {
      const m = t.m; if (m.orders > 0) return;
      if (!(m.clicks >= S.negMinClicks && m.spend >= cpa * S.negCpaMultiple)) return;
      if (brandList.some((b) => t.term.includes(b))) return;
      const c = campIdx.get(lc(t.campaignName)); const g = agIdx.get(`${lc(t.campaignName)}||${lc(t.adGroupName)}`);
      if (c && negSet.has(`${c.campaignId}|${t.term}`)) return;
      const base = { category: 'sbNegative', priority: m.clicks >= 10 ? 'high' : 'medium', campaignName: t.campaignName, adGroupName: t.adGroupName, target: t.term, targetType: 'SB negative exact', m,
        reason: `${cnt(m.clicks)} clicks and ${fmt$(m.spend)} spent with no orders in Sponsored Brands.`, impact: { type: 'savings', value: m.spend * 14 / days } };
      if (c) push(Object.assign(base, { campaignId: c.campaignId, adGroupId: g ? g.adGroupId : '', sbSheet: c.sheet, current: null, proposed: 'Negative Exact', unit: '', field: 'Match Type', action: 'Add SB negative exact keyword' }));
      else push(Object.assign(base, { current: null, proposed: 'Negative Exact', unit: '', field: 'Match Type', infoOnly: true, selected: false, action: 'Add SB negative (manual)', reason: base.reason + ' Add it in Amazon Ads: the campaign is not in the bulk file\'s Sponsored Brands sheet.' }));
    });

    // Insights
    const insights = [];
    const tm = total.m;
    insights.push({ kind: tm.acos <= T ? 'good' : (tm.acos <= T * 1.4 ? 'warning' : 'critical'), title: `Sponsored Brands ACOS ${fmtP(tm.acos)} over ${days} days`,
      text: `${fmt$(tm.spend)} SB spend produced ${fmt$(tm.sales)} in sales from ${cnt(tm.orders)} orders${total.ntbPct ? `, ${fmtP(total.ntbPct)} of them new-to-brand` : ''}.` });
    const lowTos = keywords.filter((k) => k.m.orders >= 2 && k.m.acos <= T * 0.75 && k.tosIS && k.tosIS < 0.25).slice(0, 3);
    if (lowTos.length) insights.push({ kind: 'info', title: lowTos.length > 1 ? `${lowTos.length} profitable SB keywords rarely win top of search` : 'A profitable SB keyword rarely wins top of search', text: lowTos.map((k) => `"${k.keyword}" (${fmtP(k.m.acos)} ACOS, ${fmtP(k.tosIS)} top-of-search share)`).join(', ') + '. Bid increases are queued.' });
    const sbWaste = keywords.filter((k) => !k.m.orders).reduce((s, k) => s + k.m.spend, 0);
    if (tm.spend && sbWaste / tm.spend > 0.2) insights.push({ kind: 'warning', title: `${fmtP(sbWaste / tm.spend)} of Sponsored Brands spend had no orders`, text: `${fmt$(sbWaste)} went to SB keywords with no orders.` });

    return { total: total.m, ntbOrders: total.x.ntbOrders, ntbSales: total.x.ntbSales, ntbPct: total.ntbPct, tosIS: total.tosIS, dpv: total.x.dpv,
      campaigns, keywords, terms: termList, hasTerms: termList.length > 0, days, start: sb.startDate, end: sb.endDate, matched, bulkEntities: ents.length,
      recCount: recs.length, insights, scaled: rows.some((r) => r.scaled) };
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
      if (r.sb || r.infoOnly || !r.entityRef || !r.entityRef.raw && !(r.entityRef.row && r.entityRef.row.raw)) return;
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

    // Sponsored Brands: updates / negatives go into the bulk file's own SB sheet(s)
    const sbSheets = new Map();
    const sbHeaders = result._sbHeaders || {};
    const sheetOf = (name) => { if (!sbSheets.has(name)) sbSheets.set(name, { name, headers: sbHeaders[name], rows: [] }); return sbSheets.get(name); };
    const sbUpdate = pick('SponsoredBrandsOperationNames', 'update', V.update === 'update' ? 'update' : 'Update');
    const sbCreate = pick('SponsoredBrandsOperationNames', 'create', V.create === 'create' ? 'create' : 'Create');
    const sbSeen = new Set();
    selectedRecs.filter((r) => r.sb && !r.infoOnly).forEach((r) => {
      if (r.category === 'sbNegative') {
        if (!r.sbSheet || !sbHeaders[r.sbSheet]) return;
        const k = `${r.campaignId}|${r.adGroupId}|${r.target}`; if (sbSeen.has(k)) return; sbSeen.add(k);
        const sh = sheetOf(r.sbSheet); const o = {}; sh.headers.forEach((h) => { o[h] = ''; });
        Object.assign(o, { Product: 'Sponsored Brands', Entity: 'Negative Keyword', Operation: sbCreate, 'Campaign ID': r.campaignId, State: 'enabled', 'Keyword Text': r.target, 'Match Type': V.negExact });
        if (sh.headers.includes('Ad Group ID') && r.adGroupId) o['Ad Group ID'] = r.adGroupId;
        sh.rows.push(o); return;
      }
      const e = r.entityRef; if (!e || !e.raw || !sbHeaders[e.sheet]) return;
      const sh = sheetOf(e.sheet); const o = {};
      sh.headers.forEach((h) => { o[h] = METRIC_COLS.test(h.trim()) ? '' : (e.raw[h] === undefined ? '' : e.raw[h]); });
      o.Product = o.Product || 'Sponsored Brands'; o.Operation = sbUpdate;
      if (r.field === 'Bid') o.Bid = num(r.proposed); else if (r.field === 'State') o.State = r.proposed;
      sh.rows.push(o);
    });
    const sheets = [{ name: 'Sponsored Products Campaigns', headers, rows: merged }].concat([...sbSheets.values()].filter((x) => x.rows.length));
    return { headers, rows: merged, sheets, total: sheets.reduce((a, x) => a + x.rows.length, 0) };
  }

  /** Write bulk workbook with SheetJS. Returns workbook. */
  function bulkWorkbook(XLSX, bulkRows) {
    const sheets = bulkRows.sheets || [{ name: 'Sponsored Products Campaigns', headers: bulkRows.headers, rows: bulkRows.rows }];
    const wb = XLSX.utils.book_new();
    sheets.forEach((sh, i) => {
      if (!sh.rows.length && !(i === 0 && sheets.length === 1)) return; // skip an empty SP sheet when only SB rows changed
      const { headers, rows } = sh;
      const aoa = [headers].concat(rows.map((o) => headers.map((h) => (o[h] === undefined ? '' : o[h]))));
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      // force ID columns to text so Excel never converts them
      const idCols = headers.map((h, j) => (/ ID$/.test(h) ? j : -1)).filter((j) => j >= 0);
      for (let r = 1; r < aoa.length; r++) idCols.forEach((c) => { const ref = XLSX.utils.encode_cell({ r, c }); if (ws[ref] && ws[ref].v !== '') { ws[ref].t = 's'; ws[ref].v = String(ws[ref].v); delete ws[ref].w; } });
      ws['!cols'] = headers.map((h) => ({ wch: Math.min(40, Math.max(10, h.length)) }));
      XLSX.utils.book_append_sheet(wb, ws, sh.name);
    });
    return wb;
  }

  return { DEFAULT_SETTINGS, parseWorkbook, analyze, buildBulkRows, bulkWorkbook, combineReports, reportSummary, dailySeries, ngrams, derive, emptyM, addM, isAsin, fmt$, fmtP, toDateStr, addDays, daysBetween };
});
