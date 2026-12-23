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
    maxBidDown: 15,          // % per cycle
    targetStep: 10,          // how far ACOS is brought down per round, in % of what it is now (100 = straight to the target)
    roundCut: 15,            // while above target: at most this % of a campaign's spend is cut per round
    negMinClicks: 8,         // never negate on fewer clicks than this
    negConfidence: 80,       // % confidence the term converts below break-even before it is negated
    harvestMinOrders: 2,     // one sale is chance: see the harvest rule
    harvestMaxAcosMultiple: 1.5, // harvest if ACOS <= target x this
    harvestBudget: 10,
    harvestNegateSource: true,
    lowImpressions: 500,     // per period, for "low visibility" bid raises
    budgetCapUtil: 85,       // % avg utilisation that counts as budget-capped
    placementMaxPct: 150,
    analysisDays: 0,         // 0 = the uploaded period; 7/14/30/60/90 = rolling window from the report history; -1 = custom dates (analysisRange)
    periodDays: 14,
    brandTerms: '',          // comma list: never negate terms containing these
    planDays: 60,            // the plan's memory: negatives, harvests and conversion rates look back this far
    planBidDays: 30,         // bids look at the last 30 days when those have enough clicks
    settleDays: 3,           // newest days left out: Amazon is still adding their sales
    waitDays: 14,            // a changed bid waits for new clicks, but no longer than this
    campaignTargets: {},     // campaign ID -> its own target ACOS (%)
    productMargins: {},      // SKU -> margin before ads (%): a product never aims for an ACOS above it
  };

  // ---------------------------------------------------------------- utils
  // How the file being read writes numbers and dates: 1.234,56 and 31.12.2026 or 31/12/2026 (set by readFormat)
  let commaDecimal = false; let dayFirst = false;
  /** "$1,234.56", "€12,30", "CA$12.30", "1.234,56 €", "12%" … as a number; anything else is 0. */
  const num = (v) => {
    if (v === null || v === undefined || v === '') return 0;
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    let t = String(v).trim();
    if (/^-?\d+(\.\d+)?e[+-]?\d+$/i.test(t)) return parseFloat(t);
    t = t.replace(/^[^\d]*?(-?)[^\d.,-]*(?=[\d.,])/, '$1').replace(/[^\d.,-]/g, '');
    const c = t.lastIndexOf(','); const d = t.lastIndexOf('.');
    if (c >= 0 && d >= 0) t = c > d ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
    else if (c >= 0) t = t.indexOf(',') !== c || (!commaDecimal && /^-?[1-9]\d{0,2},\d{3}$/.test(t)) ? t.replace(/,/g, '') : t.replace(',', '.');
    else if (d >= 0 && (t.indexOf('.') !== d || (commaDecimal && /^-?[1-9]\d{0,2}\.\d{3}$/.test(t)))) t = t.replace(/\./g, '');
    const n = parseFloat(t);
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
  /** Amazon writes entity names as "Ad Group" in some marketplaces and "Ad group" in others (e.g. CA). */
  const canonEntity = (x) => String(x || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/(^|\s)[a-z]/g, (c) => c.toUpperCase());
  const niceDay = (d) => { const x = new Date(d + 'T00:00:00Z'); return isNaN(x) ? d : x.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }); };
  const stoppedText = (old, now, cur) => `Stopped selling: ${cnt(old.m.clicks / old.n * 14)} clicks and ${cnt(old.m.orders / old.n * 14)} orders per 14 days before, ${cnt(now.m.clicks)} clicks and ${cnt(now.m.orders)} orders in the last 14. The bid of ${fmt$(cur)} is below the ${fmt$(old.m.cpc)} a click used to cost. This brings part of it back.`;
  /** A search as Amazon accepts it for a keyword: letters, digits, spaces and - & + [ ] ' " with dots inside words. Matching ignores the rest anyway. */
  const kwText = (t) => {
    let x = String(t || '').replace(/[^\p{L}\p{M}\p{N}\s\-&+[\]'".]/gu, ' '); if ((x.match(/"/g) || []).length % 2) x = x.replace(/"/g, ' ');
    return x.replace(/(^|\s)[-+.]+(?=\s|$)/g, '$1').replace(/(^|\s)[-+.]+/g, '$1').replace(/[-+.]+(?=\s|$)/g, '').replace(/\s+/g, ' ').trim();
  };
  const aboveTarget = (m, T) => m.sales > 0 && m.spend / m.sales > T + 1e-9; // has sales, at an ACOS over target T
  const cnt = (n) => (Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1));
  // Poisson probability of seeing <= k orders when lambda are expected
  const poissonCdf = (k, lambda) => { let term = Math.exp(-lambda); let sum = term; for (let i = 1; i <= k; i++) { term *= lambda / i; sum += term; } return Math.min(1, sum); };
  function lev(a, b) {
    if (a === b) return 0; const m = a.length; const n = b.length; if (!m || !n) return m || n;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[n];
  }
  /** Brand protection: exact, joined ("flow shot" = "flowshot") and 1-2 letter typos ("flowshott"). */
  function brandMatcher(list, ownAsins) {
    const sq = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const brands = list.map(sq).filter((b) => b.length >= 3);
    const asins = new Set([...(ownAsins || [])].map((a) => String(a).toLowerCase()));
    const fn = (term) => {
      const t = String(term || '').toLowerCase();
      if (asins.has(t.trim())) return 'own ASIN';
      if (!brands.length) return '';
      const s = sq(t); const hit = brands.find((b) => s.includes(b)); if (hit) return hit;
      const toks = t.split(/[^a-z0-9]+/).filter(Boolean); const cands = toks.concat(toks.slice(1).map((x, i) => toks[i] + x));
      const fuzzy = brands.find((b) => b.length >= 5 && cands.some((c) => Math.abs(c.length - b.length) <= 2 && lev(c, b) <= (b.length >= 9 ? 2 : 1)));
      return fuzzy || '';
    };
    return fn;
  }
  /** Singular form of every word: Amazon's negative exact also blocks the singular / plural twin of a search. */
  const singular = (t) => String(t || '').toLowerCase().replace(/[+"[\]]/g, ' ').trim().split(/\s+/).map((w) => (w.length < 4 ? w : /ies$/.test(w) ? w.slice(0, -3) + 'y' : /(ss|sh|ch|x)es$/.test(w) ? w.slice(0, -2) : /[^s]s$/.test(w) ? w.slice(0, -1) : w)).join(' ');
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
  /** Calendar day of a Date in the computer's own time zone. Excel dates are read as local midnight (up to a
   *  minute early in some zones), so the UTC day would be one day early anywhere ahead of UTC. */
  function localDay(v) { const d = new Date(v.getTime() + 300000); return isNaN(d) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  // English, German, French, Spanish, Italian and Dutch month names (first 3 letters; 4 where French needs them)
  const MONTHS = {}; ['jan ene gen', 'feb fev', 'mar mrz maa', 'apr avr abr', 'may mai mag mei', 'jun giu juin', 'jul lug juil', 'aug aou ago', 'sep set', 'oct okt ott', 'nov', 'dec dez dic'].forEach((l, i) => l.split(' ').forEach((x) => { MONTHS[x] = i + 1; }));
  function toDateStr(v) {
    if (v === null || v === undefined || v === '') return '';
    if (v instanceof Date) return localDay(v);
    if (typeof v === 'number') { // Excel serial
      if (v > 19000000 && v < 30000000) { const s = String(v); return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`; }
      const d = new Date(Math.round((v - 25569) * 86400000)); return d.toISOString().slice(0, 10);
    }
    const s = String(v).trim();
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    m = s.match(/^(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})(?!\d)/); // 12/31/2026, 31/12/2026, 31.12.2026
    if (m) { const y = m[4].length === 2 ? '20' + m[4] : m[4]; const eu = +m[1] > 12 || (+m[3] <= 12 && (dayFirst || m[2] === '.')); const [mo, d] = eu ? [m[3], m[1]] : [m[1], m[3]]; return +mo > 12 ? '' : `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`; }
    m = s.match(/^(\d{4})(\d{2})(\d{2})$/); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
    const w = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    m = w.match(/^([a-z]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})$/); if (m) m = [0, m[2], m[1], m[3]]; // Dec 16, 2026
    else m = w.match(/^(\d{1,2})\.?[\s-]+(?:de\s+)?([a-z]{3,})\.?,?[\s-]+(?:de\s+)?(\d{4})$/); // 16. Dez. 2026, 16 dec. 2026, 16 de dic de 2026
    if (m) { const mo = MONTHS[m[2].slice(0, 4)] || MONTHS[m[2].slice(0, 3)]; if (mo) return `${m[3]}-${String(mo).padStart(2, '0')}-${m[1].padStart(2, '0')}`; }
    return localDay(new Date(s));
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
    readFormat(headers, rows);
    return { headers, rows };
  }
  const findSheet = (wb, re) => wb.SheetNames.find((n) => re.test(n));

  // Columns only Sponsored Brands reports have
  const SB_HINT = /new-to-brand|viewable impressions|top-of-search impression share|branded searches|^cost type$|vcpm|^5 second views/;
  /** Open a file. CSV cells stay as written: SheetJS would read "12,30" as 1230 and shorten long IDs. */
  function readBook(XLSX, bytes, fileName) {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (!/\.(csv|tsv|txt)$/i.test(fileName || '') || (b[0] === 0x50 && b[1] === 0x4b)) return XLSX.read(b, { type: 'array', cellDates: true });
    let text;
    if (b[0] === 0xff && b[1] === 0xfe) text = new TextDecoder('utf-16le').decode(b);
    else try { text = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { text = new TextDecoder('windows-1252').decode(b); }
    return XLSX.read(text.replace(/^\ufeff/, ''), { type: 'string', raw: true });
  }
  /** Does this sheet write 12,30 or 12.30, and 31/12 or 12/31? Decided on its amount and date columns. */
  function readFormat(headers, rows) {
    commaDecimal = false; dayFirst = false; let comma = 0; let point = 0; let eu = 0; let us = 0;
    const amounts = headers.filter((h) => /spend|cost|sales|bid|budget|cpc|acos|roas|ctr|rate|percent/i.test(h)); const dates = headers.filter((h) => /date|day/i.test(h));
    rows.slice(0, 5000).forEach((r) => {
      amounts.forEach((h) => { const v = r[h]; if (typeof v !== 'string') return; if (/^\D{0,6}[\d.\s]*\d,\d{1,2}\D{0,4}$/.test(v)) comma++; else if (/^\D{0,6}[\d,\s]*\d\.\d{1,2}\D{0,4}$/.test(v)) point++; });
      dates.forEach((h) => { const m = String(r[h]).match(/^(\d{1,2})\/(\d{1,2})\/\d{2,4}/); if (m) { if (+m[1] > 12) eu++; else if (+m[2] > 12) us++; } });
    });
    commaDecimal = comma > point; dayFirst = eu > us || (!us && !eu && commaDecimal);
  }
  /** Detect file kind and parse. Returns {kind:'bulk'|'st'|'sb', ...} */
  function parseWorkbook(XLSX, wb, fileName) {
    const spName = findSheet(wb, /^sponsored products campaigns$/i);
    if (spName) return parseBulk(XLSX, wb, fileName);
    const sheetName = wb.SheetNames[0];
    const { headers, rows } = sheetRows(XLSX, wb.Sheets[sheetName]);
    const hs = headers.map(normKey);
    if (hs.includes('search term') && hs.includes('total cost') && hs.some((h) => /^(date range|date|day|start date)$/.test(h))) return parseUnifiedST(headers, rows, fileName);
    if (hs.includes('targeting') && (hs.includes('targeting match type') || hs.includes('target id')) && hs.includes('total cost')) return parseTargetingReport(headers, rows, fileName);
    const isSB = hs.some((h) => SB_HINT.test(h)) || /sponsored[_ ]?brands/i.test(sheetName) || /sponsored[_ ]?brands/i.test(fileName || '');
    if (isSB && (hs.includes('targeting') || hs.includes('keyword text') || hs.includes('customer search term'))) return parseSBReport(headers, rows, fileName);
    if (hs.includes('customer search term')) return parseSearchTerms(headers, rows, fileName);
    throw new Error(`"${fileName}" is not a recognised file. Upload an Amazon Ads bulk file (with a "Sponsored Products Campaigns" sheet), a Sponsored Products Search Term report or a Sponsored Brands Keyword / Search Term report.`);
  }

  /**
   * Amazon's new "Search term" report (2026): one file for Sponsored Products and Sponsored Brands, with
   * Campaign / Ad group IDs, a "Date range" per row, promoted vs halo sales and new-to-brand. It has no
   * Targeting or Match type column. Sponsored Brands rows are the ones with new-to-brand / detail-page-view
   * values (Sponsored Products rows leave those cells empty).
   * Returns the SP part as a search term report, with the SB part in .sb.
   */
  const cleanId = (v) => String(v === undefined || v === null ? '' : v).replace(/^="?|"$/g, '').replace(/"/g, '').trim();
  /** "Dec 16, 2026 - Dec 19, 2026" per row, or one day per row when made with a Date / Day column */
  const rowDates = (p, r) => {
    const range = str(p(r, 'Date range')).split(/\s+[-–]\s+/); const day = p(r, 'Date', 'Day', 'Start date');
    return range[0] ? [toDateStr(range[0]), toDateStr(range[1] || range[0])] : [toDateStr(day), toDateStr(p(r, 'End date') || day)];
  };
  /** Sponsored Brands rows carry new-to-brand / detail-page-view values; Sponsored Products rows leave them empty. */
  const sbRow = (p, r) => str(p(r, 'Purchases (new to brand)')) !== '' || str(p(r, 'Detail page views')) !== '' || str(p(r, 'Sales (new to brand)')) !== '';
  const dateSpan = (list) => { const d = list.flatMap((x) => [x.date, x.endDate]).filter(Boolean).sort(); return [d[0] || '', d[d.length - 1] || '']; };

  /**
   * Amazon's new "Targeting" report (2026): results per keyword / product / auto target for Sponsored
   * Products and Sponsored Brands, with Target ID, match type, current bid and impressions. It gives every
   * keyword its own history, which the search term report cannot (it does not name the keyword).
   */
  function parseTargetingReport(headers, rows, fileName) {
    const p = picker(headers);
    const out = []; const accounts = new Set(); let currency = '';
    rows.forEach((r) => {
      if (!str(p(r, 'Campaign name'))) return;
      const [date, endDate] = rowDates(p, r);
      const acct = str(p(r, 'Advertiser account name')); if (acct) accounts.add(acct);
      currency = currency || str(p(r, 'Budget currency'));
      const mt = str(p(r, 'Targeting match type', 'Match type')).toLowerCase();
      const row = {
        date, endDate,
        campaignName: str(p(r, 'Campaign name')), adGroupName: str(p(r, 'Ad group name')),
        campaignId: cleanId(p(r, 'Campaign ID')), adGroupId: cleanId(p(r, 'Ad group ID')), targetId: cleanId(p(r, 'Target ID')),
        // empty for spend not tied to a keyword (e.g. a Sponsored Brands Store spotlight): totals only
        targeting: str(p(r, 'Targeting')),
        matchType: /^(exact|phrase|broad)$/.test(mt) ? mt : '-', // auto / product targets: TARGETING_EXPRESSION…
        bid: num(p(r, 'Target bid')), status: str(p(r, 'Target status')).toLowerCase(),
        term: '',
        m: metricsFrom({ impressions: p(r, 'Impressions'), clicks: p(r, 'Clicks'), spend: p(r, 'Total cost'), sales: p(r, 'Sales'), orders: p(r, 'Purchases'), units: p(r, 'Units sold') }),
      };
      if (sbRow(p, r)) { row.sb = true; row.x = { ntbOrders: num(p(r, 'Purchases (new to brand)')), ntbSales: num(p(r, 'Sales (new to brand)')), dpv: num(p(r, 'Detail page views')), tosW: 0 }; }
      out.push(row);
    });
    const [a, b] = dateSpan(out);
    return { kind: 'tg', format: 'unified', fileName, rows: out, startDate: a, endDate: b, currency, account: [...accounts].join(', ') };
  }

  function parseUnifiedST(headers, rows, fileName) {
    const p = picker(headers);
    const id = cleanId;
    const sp = []; const sb = []; const accounts = new Set(); let currency = '';
    rows.forEach((r) => {
      // rows without a search term (e.g. Sponsored Brands Store spotlight) still count in totals
      const term = str(p(r, 'Search term')); if (!str(p(r, 'Campaign name'))) return;
      const [date, endDate] = rowDates(p, r);
      const acct = str(p(r, 'Advertiser account name')); if (acct) accounts.add(acct);
      currency = currency || str(p(r, 'Budget currency'));
      const isSB = sbRow(p, r);
      const row = {
        date, endDate,
        campaignName: str(p(r, 'Campaign name')), adGroupName: str(p(r, 'Ad group name')),
        campaignId: id(p(r, 'Campaign ID')), adGroupId: id(p(r, 'Ad group ID')),
        // optional columns: when the report is made with them, keyword-level decisions use the report too
        targeting: str(p(r, 'Targeting', 'Target', 'Keyword text', 'Keyword', 'Targeting expression')),
        matchType: str(p(r, 'Match type', 'Keyword match type', 'Target match type')).toLowerCase() || '-',
        term: term.toLowerCase(),
        m: metricsFrom({ impressions: p(r, 'Impressions'), clicks: p(r, 'Clicks'), spend: p(r, 'Total cost'), sales: p(r, 'Sales'), orders: p(r, 'Purchases'), units: p(r, 'Units sold') }),
        halo: num(p(r, 'Sales (halo)')),
      };
      if (isSB) { row.x = { ntbOrders: num(p(r, 'Purchases (new to brand)')), ntbSales: num(p(r, 'Sales (new to brand)')), dpv: num(p(r, 'Detail page views')), tosW: 0 }; sb.push(row); } else sp.push(row);
    });
    const range = (list) => { const d = list.flatMap((x) => [x.date, x.endDate]).filter(Boolean).sort(); return [d[0] || '', d[d.length - 1] || '']; };
    const [a, b] = range(sp.concat(sb));
    const account = [...accounts].join(', ');
    const sbPart = sb.length ? { kind: 'sb', format: 'unified', fileName, rows: sb, startDate: a, endDate: b, currency, account, hasTerms: true } : null;
    return { kind: 'st', format: 'unified', fileName, rows: sp, startDate: a, endDate: b, currency, account, sb: sbPart };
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
      entity: canonEntity(p(r, 'Entity')),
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
        sheet: n, entity: canonEntity(q(r, 'Entity')),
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
        case 'Bidding Adjustment': if (e.placement) placements.push( /* without a placement it is a boost for an audience */ { ...e, m: derive(Object.assign(emptyM(), e.m)) }); break;
        default: break;
      }
    });
    ads.forEach((a) => { const g = adGroups.get(a.adGroupId); if (g) g.ads.push(a); });
    targets.forEach((t) => { const g = adGroups.get(t.adGroupId); if (g) { g.targets.push(t); t.effBid = t.bid || g.defaultBid; t.adGroupName = g.name; } else t.effBid = t.bid; const c = campaigns.get(t.campaignId); t.campaignName = c ? c.name : ''; });
    negatives.forEach((n) => { const g = adGroups.get(n.adGroupId); if (g) g.negatives.push(n); const c = campaigns.get(n.campaignId); if (c) c.negatives.push(n); });
    placements.forEach((pl) => { const c = campaigns.get(pl.campaignId); if (c) { c.placements.push(pl); pl.campaignName = c.name; } });
    ads.forEach((a) => { const c = campaigns.get(a.campaignId); a.campaignName = c ? c.name : ''; const g = adGroups.get(a.adGroupId); a.adGroupName = g ? g.name : ''; });
    const byName = new Map(); adGroups.forEach((g) => { const c = campaigns.get(g.campaignId); if (c) byName.set(`${nk(c.name)}||${nk(g.name)}`, g); });
    // campaign-name fallback: only when the campaign has a single ad group
    const byCamp = new Map(); const perCamp = new Map();
    adGroups.forEach((g) => { const c = campaigns.get(g.campaignId); if (!c) return; const k = nk(c.name); perCamp.set(k, (perCamp.get(k) || 0) + 1); byCamp.set(k, g); });
    perCamp.forEach((n, k) => { if (n > 1) byCamp.delete(k); });
    return { campaigns: [...campaigns.values()].filter((c) => c.name), adGroups, targets, negatives, ads, placements, byName, byCamp };
  }

  // ---------------------------------------------------------------- analysis
  /** Names from reports and bulk files can differ in case and spacing: compare them normalised. */
  const nk = (x) => String(x || '').toLowerCase().replace(/\s+/g, ' ').trim();
  function aggregateTerms(stRows, model) {
    const map = new Map();
    stRows.forEach((r) => {
      if (!r.term) return; // spend Amazon could not tie to a search (counted in totals only)
      const key = `${r.campaignName}||${r.adGroupName}||${r.term}`;
      if (!map.has(key)) {
        const g = model.byName.get(`${nk(r.campaignName)}||${nk(r.adGroupName)}`) || model.byCamp.get(nk(r.campaignName));
        map.set(key, { campaignName: r.campaignName, adGroupName: r.adGroupName, term: r.term, campaignId: r.campaignId || (g ? g.campaignId : ''), adGroupId: r.adGroupId || (g ? g.id : ''), targetings: new Set(), m: emptyM() });
      }
      const t = map.get(key); addM(t.m, r.m); if (r.targeting) t.targetings.add(r.targeting);
    });
    return [...map.values()].map((t) => { t.targetings = [...t.targetings]; derive(t.m); return t; });
  }

  const termTag = (m, T, cpa, minClicks) => (m.orders > 0 ? (m.acos <= T ? 'Winner' : m.acos <= T * 1.5 ? 'Profitable-ish' : 'Unprofitable') : m.spend >= cpa && m.clicks >= minClicks ? 'Wasted' : m.clicks >= 3 ? 'Watch' : 'Learning');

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
      const k = nk(r.campaignName);
      if (!out.has(k)) out.set(k, new Map());
      const cm = out.get(k);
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
  /** 'daily' when every row is one day, else 'summary' (one row covers the whole report range). */
  const oneDay = (r) => !!r.date && (!r.endDate || r.endDate === r.date);
  const granularityOf = (rows) => (rows.length && rows.filter(oneDay).length >= rows.length * 0.8 ? 'daily' : 'summary');
  const termKey = (r) => [r.campaignName, r.adGroupName, r.term].map((x) => String(x || '').toLowerCase().replace(/\s+/g, ' ').trim()).join('|');
  const rowKey = (r) => [r.campaignName, r.adGroupName, r.targeting, r.matchType, r.term].map((x) => String(x || '').toLowerCase().trim()).join('|');
  /**
   * A campaign or ad group renamed between two reports has a different name in each: give all its rows the
   * latest one, by ID, so overlapping days are recognised. Old reports without IDs follow through the name
   * they share with a report that has them (unless two campaigns used that name).
   */
  function unifyNames(reports) {
    const order = reports.slice().sort((a, b) => String(a.end).localeCompare(String(b.end)) || String(a.uploadedAt || '').localeCompare(String(b.uploadedAt || '')));
    const names = { c: new Map(), g: new Map() }; const ids = { c: new Map(), g: new Map() }; let renamed = false;
    const see = (t, id, name, key) => {
      if (!id || !name) return;
      if (names[t].has(id) && names[t].get(id) !== name) renamed = true;
      names[t].set(id, name); const had = ids[t].get(key); ids[t].set(key, had === undefined || had === id ? id : null);
    };
    order.forEach((rep) => (rep.rows || []).forEach((r) => { see('c', r.campaignId, r.campaignName, nk(r.campaignName)); see('g', r.adGroupId, r.adGroupName, `${r.campaignId}|${nk(r.adGroupName)}`); }));
    if (!renamed) return reports;
    return reports.map((rep) => Object.assign({}, rep, { rows: (rep.rows || []).map((r) => {
      const cid = r.campaignId || ids.c.get(nk(r.campaignName)); const gid = r.adGroupId || ids.g.get(`${cid}|${nk(r.adGroupName)}`);
      const cn = names.c.get(cid) || r.campaignName; const gn = names.g.get(gid) || r.adGroupName;
      return cn === r.campaignName && gn === r.adGroupName ? r : Object.assign({}, r, { campaignName: cn, adGroupName: gn });
    }) }));
  }
  /**
   * Merge report rows from several uploads into one set for [from, to], counting every day once.
   *  1. Each day belongs to exactly one report: reports with daily rows first, then shorter reports (finer
   *     detail), then the newest upload (a re-uploaded report replaces the old one).
   *  2. A row covering several days (summary report) has the same search's numbers from the reports that own
   *     its other days subtracted, so a Nov 1-30 report plus a Nov 17-30 report gives Nov 1-16 from the first
   *     and Nov 17-30 from the second, search by search. What remains is spread over its own days.
   * reports: [{id, uploadedAt, start, end, rows, granularity?}]
   * returns {rows, coveredDays, reports, days, used: [{id, days}]}
   */
  function combineReports(reports, from, to) {
    const list = unifyNames(reports.filter((r) => r.start && r.end)).map((r) => Object.assign({}, r, { g: r.granularity || granularityOf(r.rows || []), span: daysBetween(r.start, r.end), noTgt: !(r.rows || []).some((x) => x.targeting) }));
    list.sort((a, b) => ((a.g === 'daily' ? 0 : 1) - (b.g === 'daily' ? 0 : 1)) || (a.g === 'daily' ? 0 : a.span - b.span) || String(b.uploadedAt || '').localeCompare(String(a.uploadedAt || '')));
    const owner = new Map();
    list.forEach((rep, i) => { for (let d = rep.start; d <= rep.end; d = addDays(d, 1)) if (!owner.has(d)) owner.set(d, i); });
    const rowSpan = (r, rep) => { const a = r.date || rep.start; const b = r.endDate || r.date || rep.end; return [a, b, Math.max(1, daysBetween(a, b))]; };
    // Every row by search, to subtract from overlapping summary rows of other reports. Old reports name the
    // keyword / target, the new combined report does not, so their rows cannot be matched one to one: across
    // the two formats the overlap is taken out per search term instead.
    const pieces = new Map(); const byTerm = new Map();
    const multi = list.length > 1 && list.some((rep) => rep.g !== 'daily' || (rep.rows || []).some((r) => !oneDay(r)));
    const mixed = list.some((x) => x.noTgt) && list.some((x) => !x.noTgt);
    const file = (map, k, x) => { if (!map.has(k)) map.set(k, []); map.get(k).push(x); };
    if (multi) list.forEach((rep, i) => (rep.rows || []).forEach((r) => { const [a, b, n] = rowSpan(r, rep); const x = { a, b, n, m: r.m, i, r }; file(pieces, rowKey(r), x); if (mixed) file(byTerm, termKey(r), x); }));
    const same = (x, y) => ['campaignId', 'adGroupId', 'targetId'].every((k) => !x[k] || !y[k] || x[k] === y[k]);
    /** Take out of m (row r of report i, dates a-b) what the reports owning its other days say about the same search. */
    const subtract = (m, r, i, a, b, rows, otherFormat) => rows.forEach((p) => {
      if (p.i === i || (mixed && list[p.i].noTgt !== list[i].noTgt) !== otherFormat || p.b < a || p.a > b || !same(p.r, r)) return;
      let ov = 0; for (let d = p.a > a ? p.a : a; d <= (p.b < b ? p.b : b); d = addDays(d, 1)) if (owner.get(d) === p.i) ov++;
      if (!ov) return;
      // several rows of this report can be the same search: each gives up its share, not the whole amount
      const peers = rows.filter((q) => q.i === i && q.b >= p.a && q.a <= p.b && same(p.r, q.r));
      Object.keys(m).forEach((key) => { const tot = peers.reduce((x, q) => x + (q.m[key] || 0), 0); if (tot) m[key] -= (p.m[key] || 0) * ov / p.n * (r.m[key] || 0) / tot; });
    });
    const out = []; const used = []; let coveredDays = 0;
    list.forEach((rep, i) => {
      const inWin = []; for (let d = rep.start > from ? rep.start : from; d <= (rep.end < to ? rep.end : to); d = addDays(d, 1)) if (owner.get(d) === i) inWin.push(d);
      if (!inWin.length) return;
      used.push({ id: rep.id, days: inWin.length, granularity: rep.g, fileName: rep.fileName }); coveredDays += inWin.length;
      const keep = new Set(inWin);
      (rep.rows || []).forEach((r) => {
        const [a, b, n] = rowSpan(r, rep);
        if (n === 1) { if (keep.has(a)) out.push(r); return; }
        const mine = []; let own = 0;
        for (let k = 0; k < n; k++) { const d = addDays(a, k); if (owner.get(d) === i) { own++; if (keep.has(d)) mine.push(d); } else if (!owner.has(d)) own++; }
        if (!mine.length) return;
        if (mine.length === n) { out.push(r); return; }
        let base = r;
        if (own < n) { // other reports own some of this row's days: take their numbers for this search out
          const m = Object.assign({}, r.m);
          subtract(m, r, i, a, b, pieces.get(rowKey(r)) || [], false);
          if (mixed) subtract(m, r, i, a, b, byTerm.get(termKey(r)) || [], true);
          Object.keys(m).forEach((key) => { m[key] = Math.max(0, m[key]); });
          base = Object.assign({}, r, { m });
          if (r.x) { base.x = {}; Object.keys(r.x).forEach((key) => { base.x[key] = r.x[key] * own / n; }); }
        }
        out.push(Object.assign(scaleRow(base, mine.length / own, mine[0], mine[mine.length - 1]), { scaled: mine.length / n }));
      });
    });
    return { rows: out, coveredDays, reports: used.length, days: daysBetween(from, to), used };
  }
  /**
   * Sponsored Brands keyword history for [from, to]: old SB reports (which name the keyword) and the SB rows of
   * Targeting reports merged into one, every day counted once. The new search term report has no keyword, so it
   * is left out here. sbReports / tgReports: loaded history reports. Returns {rows, coveredDays} or null.
   */
  function combineSbKeywords(sbReports, tgReports, from, to) {
    const list = sbReports.map((r) => ({ r, rows: (r.rows || []).filter((x) => x.targeting) })).concat(tgReports.map((r) => ({ r, rows: (r.rows || []).filter((x) => x.sb && x.targeting) })))
      .filter((x) => x.rows.length).map(({ r, rows }) => {
        const byKey = new Map(); // one row per keyword and dates, whatever search terms it was split into
        rows.forEach((x) => {
          const k = `${x.date}|${x.endDate}|${rowKey(Object.assign({}, x, { term: '' }))}`;
          if (!byKey.has(k)) byKey.set(k, Object.assign({}, x, { term: '', m: emptyM(), x: { ntbOrders: 0, ntbSales: 0, dpv: 0, tosW: 0 } }));
          const o = byKey.get(k); addM(o.m, x.m); if (x.x) Object.keys(o.x).forEach((f) => { o.x[f] += x.x[f] || 0; });
        });
        return Object.assign({}, r, { rows: [...byKey.values()] });
      });
    if (!list.length) return null;
    const c = combineReports(list, from, to);
    return c.rows.length ? { rows: c.rows, coveredDays: c.coveredDays } : null;
  }
  /** Daily totals + overall totals of a report (stored as metadata for timelines). */
  function reportSummary(rows) {
    const daily = dailySeries(rows).map((d) => ({ date: d.date, impressions: Math.round(d.impressions), clicks: r2(d.clicks), spend: r2(d.spend), sales: r2(d.sales), orders: r2(d.orders) }));
    const total = derive(rows.reduce((a, r) => addM(a, r.m), emptyM()));
    return { daily, granularity: granularityOf(rows), total: { impressions: total.impressions, clicks: total.clicks, spend: total.spend, sales: total.sales, orders: total.orders, units: total.units } };
  }

  // ---------------------------------------------------------------- the plan: what to change today
  const dayOf = (x) => String(x || '').slice(0, 10);
  /**
   * Data for the plan of one bulk file. It does not depend on the dates picked for the charts:
   *  - search terms (negatives, harvests, conversion rates): the last planDays days of reports
   *  - keywords and targets (bids): Targeting reports, search term reports that name the keyword and the bulk
   *    file's own numbers together, every day counted once
   * The newest settleDays days are left out when the reports are daily: Amazon still adds sales to them.
   *  period – {start, end, uploadedAt} of the bulk file;  reports – with rows;  until – for an older upload:
   *  the day the next one replaced it
   */
  function planInputs({ bulk, period, reports, settings, until }) {
    const S = Object.assign({}, DEFAULT_SETTINGS, settings); const pd = period || {}; const dated = !!(pd.start && pd.end && !pd.guess);
    const usable = reports.filter((r) => r.start && r.end && (!until || r.start <= until));
    const own = (type, rows) => ({ id: 'bulk', type, start: pd.start, end: pd.end, granularity: 'summary', uploadedAt: pd.uploadedAt, rows: rows.map((r) => Object.assign({}, r, { date: pd.start, endDate: pd.end })) });
    const sp = usable.filter((r) => r.type === 'sp'); const sb = usable.filter((r) => r.type === 'sb'); const tg = usable.filter((r) => r.type === 'tg');
    if (dated && bulk.embeddedST && bulk.embeddedST.length) sp.push(own('sp', bulk.embeddedST));
    // keyword rows: one per keyword and dates, whatever search terms they were split into
    const kw = tg.map((r) => Object.assign({}, r, { granularity: r.granularity || granularityOf(r.rows), rows: r.rows.filter((x) => !x.sb && x.targeting) }));
    sp.forEach((r) => {
      const named = r.rows.filter((x) => x.targeting); const clicks = (l) => l.reduce((a, x) => a + x.m.clicks, 0);
      if (!named.length || clicks(named) < clicks(r.rows) * 0.995) return; // some rows don't name their keyword: a part would mislead
      const by = new Map();
      named.forEach((x) => { const mt = String(x.matchType || '').toLowerCase(); const o = Object.assign({}, x, { term: '', matchType: /^(exact|phrase|broad)$/.test(mt) ? mt : '-' }); const k = `${x.date}|${x.endDate}|${rowKey(o)}`; if (!by.has(k)) by.set(k, Object.assign(o, { m: emptyM() })); addM(by.get(k).m, x.m); });
      kw.push(Object.assign({}, r, { granularity: r.granularity || granularityOf(r.rows), rows: [...by.values()] }));
    });
    if (dated) {
      const gn = new Map(); const cn = new Map(); bulk.entities.forEach((e) => { const t = canonEntity(e.entity); if (t === 'Ad Group') gn.set(e.adGroupId, e.adGroupName); if (t === 'Campaign') cn.set(e.campaignId, e.campaignName); });
      const rows = bulk.entities.filter((e) => /^(keyword|product targeting)$/i.test(e.entity) && (e.m.impressions || e.m.clicks)).map((e) => ({ campaignId: e.campaignId, adGroupId: e.adGroupId, targetId: e.keywordId || e.targetId, campaignName: cn.get(e.campaignId) || e.campaignName, adGroupName: gn.get(e.adGroupId) || e.adGroupName,
        targeting: /^keyword$/i.test(e.entity) ? e.keywordText : e.resolvedExpression || e.expression, matchType: /^keyword$/i.test(e.entity) ? e.matchType.toLowerCase() : '-', term: '', m: Object.assign(emptyM(), e.m) }));
      if (rows.length) kw.push(own('tg', rows));
    }
    /** Last day with settled sales, and the newest day there is. */
    const ends = (list) => {
      if (!list.length) return null;
      let max = list.map((r) => r.end).sort().pop(); if (until && max > until) max = until; const min = list.map((r) => r.start).sort()[0];
      const g = (r) => r.granularity || granularityOf(r.rows);
      const last = list.filter((r) => r.end >= max && g(r) === 'daily').map((r) => dayOf(r.uploadedAt)).sort().pop();
      const cut = last && addDays(last, -S.settleDays - 1);
      const end = cut && cut < max && daysBetween(min, cut) >= 7 ? cut : max;
      return { end, fresh: max, start: addDays(end, -(S.planDays - 1)), left: daysBetween(end, max) - 1 };
    };
    const all = (list, x, to) => { const c = combineReports(list, x.start, to); return c.rows.length ? Object.assign(c, { startDate: x.start, endDate: to }) : null; };
    const xs = ends(sp); const xb = ends(sb.concat(tg.filter((r) => r.rows.some((x) => x.sb)))); const xk = ends(kw);
    const st = xs && all(sp, xs, xs.end); const sbr = xb && sb.length ? all(sb, xb, xb.end) : null; const keys = xk && all(kw, xk, xk.fresh);
    const sbKw = xb ? combineSbKeywords(sb, tg, xb.start, xb.fresh) : null;
    const tgSb = xb && tg.length ? all(tg, xb, xb.end) : null;
    const w = xs || xk;
    return {
      st: st ? { source: 'library', rows: st.rows, startDate: xs.start, endDate: xs.end, coveredDays: st.coveredDays } : null,
      sb: sbr ? { rows: sbr.rows, startDate: xb.start, endDate: xb.end, coveredDays: sbr.coveredDays, reports: sbr.reports } : null,
      sbKw, tg: tgSb && !sbr ? { rows: tgSb.rows.filter((r) => r.sb), startDate: xb.start, endDate: xb.end, coveredDays: tgSb.coveredDays } : null,
      window: w ? { days: S.planDays, start: w.start, end: w.end, coveredDays: st ? st.coveredDays : 0, reports: st ? st.reports : 0, bulkDays: dated ? daysBetween(pd.start, pd.end) : 0 } : null,
      plan: { kw: keys ? keys.rows : null, kwStart: xk && xk.start, kwEnd: xk && xk.end, kwFresh: xk && xk.fresh, stFresh: xs && xs.fresh, sbEnd: xb && xb.end, sbFresh: xb && xb.fresh, bulkStart: dated ? pd.start : '', bulkEnd: dated ? pd.end : '',
        uploaded: dayOf(pd.uploadedAt), left: xs ? xs.left : xk ? xk.left : 0, spEnd: xs && xs.end,
        daily: sp.concat(tg).some((r) => r.id !== 'bulk' && (r.granularity || granularityOf(r.rows)) === 'daily') },
    };
  }

  /**
   * The settings of one item (bid, placement %, budget) over time, from the changes applied in Amazon.
   * A last change that Amazon doesn't show is dropped (not uploaded, or rejected); when Amazon shows a third
   * value, someone changed it by hand since: its date is unknown, so there is nothing to wait for.
   */
  function settingLine(list, cur) {
    const same = (a, b) => typeof cur === 'string' || typeof a === 'string' ? String(a).toLowerCase() === String(b).toLowerCase() : Math.abs(a - b) < 0.011;
    const has = (v) => v !== null && v !== undefined && v !== '';
    // a later bulk file still had the old value: that change never reached Amazon, even if the same one was applied again since
    const l = (list || []).filter((x, i, all) => { const n = all[i + 1]; return !(n && n.p !== x.p && has(n.f) && has(x.f) && !same(x.v, x.f) && same(n.f, x.f)); });
    while (l.length && !same(l[l.length - 1].v, cur) && has(l[l.length - 1].f) && same(l[l.length - 1].f, cur)) l.pop();
    const last = l.length && same(l[l.length - 1].v, cur) ? l[l.length - 1] : null;
    const at = (d) => { for (let i = l.length - 1; i >= 0; i--) if (l[i].d <= d) return +l[i].v; return l.length ? +(has(l[0].f) ? l[0].f : l[0].v) : cur; };
    const avg = (a, b) => { if (!l.length) return cur; if (a === b) return at(a); let t = 0; let n = 0; for (let d = a; d <= b; d = addDays(d, 1)) { t += at(d); n++; } return n ? t / n : cur; };
    return { last, avg, dropped: (list || []).filter((x) => !l.includes(x)) };
  }

  /** Dates in the name Amazon gives a bulk file (bulk-…-20261201-20261214-….xlsx), or null. */
  function fileDates(name) {
    const m = String(name || '').match(/(?:^|\D)(20\d{6})-(20\d{6})(?=\D|$)/); if (!m) return null;
    const [a, b] = [m[1], m[2]].map((x) => `${x.slice(0, 4)}-${x.slice(4, 6)}-${x.slice(6)}`);
    const real = (d) => { const t = new Date(d + 'T00:00:00Z'); return !isNaN(t) && t.toISOString().slice(0, 10) === d; };
    return real(a) && real(b) && a <= b && daysBetween(a, b) <= 100 ? [a, b] : null;
  }

  // money in reasons and insights, in the account's own currency (set at the start of each analysis)
  let moneyFmt = null;
  function setCurrency(c) {
    const make = (x) => new Intl.NumberFormat('en-US', { style: 'currency', currency: x, minimumFractionDigits: 2, maximumFractionDigits: 2 });
    try { moneyFmt = make(c || 'USD'); } catch { moneyFmt = make('USD'); }
  }
  setCurrency('USD');
  const fmt$ = (n) => moneyFmt.format(Math.round(n * 100) / 100);
  const fmtP = (n) => (isFinite(n) ? (n * 100).toFixed(1) + '%' : '∞');

  /**
   * Main analysis.
   * inputs: {bulk, st, sb, window, settings}
   *  st  – SP search-term data: a parsed report, or {source:'library', rows, startDate, endDate}
   *        built from the report history for a rolling window (7/14/30/60/90 days)
   *  sb  – Sponsored Brands report rows for the same dates ({rows, startDate, endDate})
   *  sbKw – Sponsored Brands keyword history from combineSbKeywords ({rows, coveredDays})
   *  period – {start, end} of the bulk file, used when there is no search term report (optional)
   *  currency – ISO code for the amounts in the explanations (default: the report's, else USD)
   *  window – {days, coveredDays, reports, bulkDays} describing the window (optional)
   *  bulkDays – how many days the bulk file's own numbers cover, when that differs from the report's (optional)
   *  plan – from planInputs, plus {changes, outcomes}: what was applied in Amazon and how earlier changes did.
   *         Bids are then judged on their own dates (see evidence) and changes that are too new wait.
   *  planRecs – the plan's recommendations, for views that only show other dates
   */
  function analyze({ bulk, st, sb, sbKw: sbKwHistory, tg, window: win, bulkDays, period, currency, plan: P, planRecs, custom, settings: userSettings = {} }) {
    setCurrency(currency || (st && st.currency));
    const S = Object.assign({}, DEFAULT_SETTINGS, userSettings);
    const T = S.targetAcos / 100;
    // files saved before entity names were normalised still say "Ad group" (CA template)
    (bulk.entities || []).forEach((e) => { e.entity = canonEntity(e.entity); });
    ((bulk.sb && bulk.sb.entities) || []).forEach((e) => { e.entity = canonEntity(e.entity); });
    const model = buildModel(bulk);
    // Reports with Campaign / Ad group IDs (Amazon's new search term report) are matched by ID, so a
    // campaign renamed since the report still lines up; its rows take the bulk file's current names.
    const campById = new Map(model.campaigns.map((c) => [c.id, c]));
    const syncIds = (rows) => rows.map((r) => {
      if (!r.campaignId && !r.adGroupId) return r;
      const g = r.adGroupId ? model.adGroups.get(r.adGroupId) : null; const c = campById.get(r.campaignId || (g ? g.campaignId : ''));
      if (!c || (c.name === r.campaignName && (!g || g.name === r.adGroupName))) return r;
      return Object.assign({}, r, { campaignName: c.name, adGroupName: g ? g.name : r.adGroupName });
    });
    const stRows = syncIds(st ? st.rows : (bulk.embeddedST || []));
    const useWin = !!(st && st.source === 'library');
    const stSource = st ? (useWin ? 'library' : 'report') : (bulk.embeddedST ? 'bulk' : 'none');
    const periodStart = st ? st.startDate : (period && period.start) || ''; const periodEnd = st ? st.endDate : (period && period.end) || '';
    const days = periodStart && periodEnd ? daysBetween(periodStart, periodEnd) : S.periodDays;
    // Averages per day use the days that have data, not the length of the window: 7 days of reports in a
    // 30-day window are 7 days of spend. Campaign metrics come from the bulk file outside a window.
    const covered = (x) => (x ? clamp(x, 1, Math.max(days, 1)) : Math.max(days, 1));
    const campDays = !useWin && bulkDays ? bulkDays : covered(useWin && win && win.coveredDays); const termDays = useWin ? campDays : covered(st && st.coveredDays);
    const firstDay = P && useWin ? stRows.reduce((a, r) => (r.date && r.date < a ? r.date : a), periodEnd) : ''; // reports may not reach back all the way
    const wl = win && win.custom ? `${days} selected days` : `last ${firstDay ? Math.min(days, daysBetween(firstDay, periodEnd)) : days} days`;

    // Rolling window: campaign and target metrics come from the report history, not the bulk file
    const winT = new Map(); const winCamp = new Map();
    const tKey = (camp, ag, text, mt) => { const m = String(mt || '').toLowerCase(); return `${nk(camp)}||${nk(ag)}||${nk(text)}${/^(exact|phrase|broad)$/.test(m) ? '||' + m : ''}`; };
    // Keyword / target history needs every row in the window to name its keyword / target. Amazon's new
    // search term report does not (unless it is made with a Targeting column): those campaigns are judged
    // on the bulk file's own numbers instead, never on a part of the window.
    const noTgtCamps = new Set();
    if (useWin) {
      stRows.forEach((r) => {
        if (!r.targeting && r.term && (r.m.clicks || r.m.spend)) noTgtCamps.add(nk(r.campaignName));
        const k = tKey(r.campaignName, r.adGroupName, r.targeting, r.matchType);
        if (!winT.has(k)) winT.set(k, emptyM()); addM(winT.get(k), r.m);
        const ck = nk(r.campaignName); if (!winCamp.has(ck)) winCamp.set(ck, emptyM()); addM(winCamp.get(ck), r.m);
      });
      winT.forEach(derive); winCamp.forEach(derive);
    }
    // Targeting report history (Amazon's new Targeting report): each keyword / target's own numbers for the
    // window, matched by Target ID (= the bulk file's Keyword / Product Targeting ID), else by its text.
    // Used when it covers at least as many days of the window as the search term reports.
    const tgById = new Map(); const tgByKey = new Map(); const tgCamps = new Set();
    const tgSP = tg && tg.rows ? syncIds(tg.rows.filter((r) => !r.sb)) : [];
    const useTg = useWin && tgSP.length > 0 && (tg.coveredDays || 0) >= ((win && win.coveredDays) || 0);
    if (useTg) {
      tgSP.forEach((r) => {
        if (!r.targeting) return; tgCamps.add(nk(r.campaignName));
        if (r.targetId) { if (!tgById.has(r.targetId)) tgById.set(r.targetId, emptyM()); addM(tgById.get(r.targetId), r.m); }
        const k = tKey(r.campaignName, r.adGroupName, r.targeting, r.matchType); if (!tgByKey.has(k)) tgByKey.set(k, emptyM()); addM(tgByKey.get(k), r.m);
      });
      tgById.forEach(derive); tgByKey.forEach(derive);
    }
    if (useWin) {
      model.campaigns.forEach((c) => { c.mBulk = c.m; c.m = winCamp.get(nk(c.name)) || derive(emptyM()); });
    }

    // Account totals: from campaign rows
    const spC = model.campaigns;
    const total = emptyM(); spC.forEach((c) => addM(total, c.m)); derive(total);
    // search-term data only lists searches that got a click, so impressions/CTR always come from the bulk file
    const totalBulk = useWin ? derive(spC.reduce((a, c) => addM(a, c.mBulk), emptyM())) : total;
    const accountAov = total.aov || 50;
    const brandList = S.brandTerms.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
    const ownAsins = new Set(model.ads.map((a) => a.asin).filter(Boolean).map((a) => a.toLowerCase()));
    const brandOf = brandMatcher(brandList, ownAsins);
    const protectedTerms = [];
    const campByName = new Map(); spC.forEach((c) => { if (!campByName.has(nk(c.name))) campByName.set(nk(c.name), c); });
    const campAov = (name) => { const c = campByName.get(nk(name)); return c && c.m.orders >= 2 ? c.m.aov : accountAov; };
    // Target ACOS per campaign: its own (Settings), else the account's, lowered for products whose margin is smaller
    const skuTarget = (sku) => { const x = +(S.productMargins || {})[sku]; return x > 0 ? Math.min(x, S.targetAcos) : S.targetAcos; };
    const targets = new Map();
    spC.forEach((c) => {
      const own = +(S.campaignTargets || {})[c.id]; if (own > 0) { targets.set(nk(c.name), own / 100); return; }
      const ads = model.ads.filter((a) => a.campaignId === c.id && a.sku); const live = ads.filter((a) => a.state === 'enabled'); const l = live.length ? live : ads;
      if (!l.some((a) => skuTarget(a.sku) < S.targetAcos)) return;
      const w = l.reduce((x, a) => x + a.m.sales, 0); // each product counts by its sales
      targets.set(nk(c.name), l.reduce((x, a) => x + skuTarget(a.sku) * (w ? a.m.sales / w : 1 / l.length), 0) / 100);
    });
    const tOf = (name) => targets.get(nk(name)) || T; const pOf = (name) => String(+(tOf(name) * 100).toFixed(1));
    const cpaFor = (name) => campAov(name) * tOf(name);
    // A campaign far above its target gets there in steps. Aiming straight for 30% at 100% ACOS cuts every bid at once,
    // to where the ads stop showing. What a round aims for follows the ACOS of the last 30 days (small campaigns lean on
    // the account's), so the next step only comes once the last one shows in the results. Raises always need the real target.
    const nowCache = new Map();
    const recentOf = (rows) => { const w = between(rows, addDays(periodEnd, -(S.planBidDays - 1)), periodEnd).m; return w.orders >= 5 ? w : between(rows, addDays(periodEnd, -400), periodEnd).m; };
    const acosNow = (name) => {
      const k = nk(name); if (nowCache.has(k)) return nowCache.get(k);
      const rows = useWin && P && periodEnd ? (k ? campRows.get(k) || [] : stRows) : null; const c = campByName.get(k);
      const m = rows ? recentOf(rows) : k ? (c ? c.m : emptyM()) : total;
      let a = m.sales ? m.spend / m.sales : m.spend ? Infinity : 0;
      if (k) { const acc = acosNow(''); const few = 3 * accountAov; if (isFinite(acc) && acc > 0) a = (m.spend + few * acc) / (m.sales + few); }
      // far worse all of a sudden: the steps start from where it was, they don't protect the jump
      const was = k && P && P.kwEnd ? acosBefore(k) : 0; if (was && a > was * 1.5) a = was;
      nowCache.set(k, a); return a;
    };
    let kwCamp = null;
    /** ACOS of a campaign over the plan's days without the newest two weeks; 0 when it sold too little to tell. */
    const acosBefore = (k) => {
      if (!kwCamp) { kwCamp = new Map(); syncIds(P.kw || []).forEach((r) => { const n = nk(r.campaignName); if (!kwCamp.has(n)) kwCamp.set(n, []); kwCamp.get(n).push(r); }); }
      const m = between(kwCamp.get(k) || [], P.kwStart, addDays(P.kwEnd, -14)).m; return m.orders >= 8 ? m.spend / m.sales : 0;
    };
    const aimFor = (now, goal) => { const st = clamp((+S.targetStep || 10) / 100, 0.05, 1); return st >= 1 || !(now > goal * 1.1) ? goal : Math.max(goal, Math.min(now * (1 - st), Math.max(goal * 3, 1))); };
    const aimOf = (name) => aimFor(acosNow(name), name ? tOf(name) : T);
    const cpaAim = (name) => campAov(name) * aimOf(name);
    const aimTxt = (name) => { const w = aimOf(name); const g = name ? tOf(name) : T; return w > g + 1e-9 ? `${fmtP(w).replace('.0%', '%')} ACOS (this round's step toward ${pOf(name)}%)` : `${pOf(name)}% ACOS`; };
    // Conversion-rate prior: the campaign's own CVR once it has enough clicks, else the account's
    const accountCvr = total.clicks ? Math.max(total.orders / total.clicks, 0.01) : 0.05;
    const cvrPrior = (name) => { const c = campByName.get(nk(name)); return c && c.m.clicks >= 40 && c.m.orders ? c.m.orders / c.m.clicks : accountCvr; };
    const K = 15; // pseudo-clicks of prior: a target with 15 clicks is judged half on its own data, half on its campaign's
    const estCvr = (m, name) => (m.orders + K * cvrPrior(name)) / (m.clicks + K);
    /** Confidence (0-1) that a term/target converts below the break-even rate for the target ACOS. */
    const belowBreakEven = (m, name, at) => {
      const cpc = m.clicks ? m.spend / m.clicks : 0; if (!cpc) return 0;
      const pBE = Math.min(0.95, cpc / (at ? campAov(name) * at : cpaAim(name))); // CVR needed at this CPC to hit what this round aims for
      return 1 - poissonCdf(Math.floor(m.orders + 1e-9), m.clicks * pBE);
    };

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
    const isNegated = (cid, gid, term) => [...new Set([term, kwText(term)])].some((text) => negSet.has(`${cid}|${gid}|${text}`) || negSet.has(`${cid}||${text}`) || campNegSet.has(`${cid}|${text}`) || negSet.has(`${cid}|${gid}|asin="${text}"`));

    // Changes are only suggested where ads run: searches from paused or archived campaigns and ad groups (or
    // ones that are not in the bulk file) still count in the totals and in what is known about a search.
    const adGroupLive = (id) => { const g = model.adGroups.get(id); return !!g && g.state === 'enabled'; };
    const isLive = (t) => { const c = campById.get(t.campaignId); return !!c && c.state === 'enabled' && adGroupLive(t.adGroupId); };
    decisionTerms.forEach((t) => { t.live = isLive(t); });

    // What a negative would really switch off in its ad group: searches are pooled with their singular / plural
    // twins, and keywords the ad group bids on itself are never negated (their bid is adjusted instead).
    const twins = new Map(); // ad group | singular form -> pooled metrics
    decisionTerms.forEach((t) => { t.sg = singular(t.term); const k = `${t.adGroupId}|${t.sg}`; if (!twins.has(k)) twins.set(k, emptyM()); addM(twins.get(k), t.m); });
    twins.forEach(derive);
    const ownKeywords = new Map(); // ad group -> singular forms of its live keywords
    model.targets.forEach((t) => { if (t.kind !== 'keyword' || t.state !== 'enabled') return; if (!ownKeywords.has(t.adGroupId)) ownKeywords.set(t.adGroupId, new Set()); ownKeywords.get(t.adGroupId).add(singular(t.keywordText)); });

    const recs = []; let rid = 0;
    const lossOf = (perDay, from, to) => (from > 0 && to < from ? perDay * (1 - Math.pow(to / from, 1.7)) : 0);
    // One ad group can hold the same keyword as exact, phrase and broad: each is its own change, so its ID (or
    // match type) is part of the key. oldKey is how it was saved before; shared = that key fits several keywords.
    const sameText = new Map(); const textKey = (e) => `${e.adGroupId}|${nk(e.keywordText)}`;
    model.targets.concat((bulk.sb && bulk.sb.entities) || []).forEach((e) => { if (e.entity === 'Keyword') sameText.set(textKey(e), (sameText.get(textKey(e)) || 0) + 1); });
    const add = (r) => { r.id = 'r' + (++rid); r.key = [r.category, r.campaignId || r.campaignName || '', r.adGroupId || '', r.target, r.field].join('|');
      if (/^(bid|sbBid|sbPause)$/.test(r.category)) {
        const e = r.entityRef; const own = e ? e.keywordId || e.targetId : r.kw && r.kw.matchType.toLowerCase();
        if (own) { r.oldKey = r.key; r.key += '|#' + own; r.shared = !e || sameText.get(textKey(e)) > 1; }
      }
      r.original = r.proposed; if (r.selected === undefined) r.selected = r.priority !== 'low'; r.defaultSelected = r.selected;
      if (typeof r.current === 'number' && typeof r.proposed === 'number' && (/^increase/i.test(r.action) ? r.proposed <= r.current : /^(decrease|reduce)/i.test(r.action) && r.proposed >= r.current)) return r; // a limit turned it around: leave it alone
      recs.push(r); return r; };

    // ---- The plan's own dates, waiting time and what earlier changes did
    const keyOf = (category, cid, gid, target, field, own) => [category, cid || '', gid || '', target, field].join('|') + (own ? '|#' + own : '');
    const changesByKey = new Map(); if (P) (P.changes || []).forEach((x) => { if (x.before) { if (!changesByKey.has(x.k)) changesByKey.set(x.k, []); changesByKey.get(x.k).push(x); } });
    changesByKey.forEach((l) => l.sort((a, b) => a.d.localeCompare(b.d)));
    const lineOf = (key, cur) => { const old = key.replace(/\|#[^|]*$/, ''); return settingLine(changesByKey.get(key) || changesByKey.get(old), cur); };
    const kwRows = { id: new Map(), key: new Map() }; const kwDays = new Set(); const sbDaysSet = new Set(); const stDaysSet = new Set(); const campRows = new Map();
    const put = (map, k, r) => { if (!map.has(k)) map.set(k, []); map.get(k).push(r); };
    const mark = (set, r) => { if (r.date) for (let d = r.date; d <= (r.endDate || r.date); d = addDays(d, 1)) set.add(d); };
    if (P) {
      syncIds(P.kw || []).forEach((r) => { mark(kwDays, r); if (r.targetId) put(kwRows.id, r.targetId, r); else put(kwRows.key, tKey(r.campaignName, r.adGroupName, r.targeting, r.matchType), r); });
      if (useWin) stRows.forEach((r) => { mark(stDaysSet, r); put(campRows, nk(r.campaignName), r); });
      (sbKwHistory ? sbKwHistory.rows : []).forEach((r) => mark(sbDaysSet, r));
    }
    const targetRows = (t, campName) => (kwRows.id.get(t.keywordId || t.targetId) || []).concat(kwRows.key.get(tKey(campName, t.adGroupName, t.text, t.kind === 'keyword' ? t.matchType : '-')) || []);
    /** Results of these rows from day a to day b, with the average bid (or %) in force, weighted by clicks. */
    const between = (rows, a, b, line, cur) => {
      const m = emptyM(); let w = 0; let set = 0;
      rows.forEach((r) => {
        const s = r.date; const e = r.endDate || r.date; if (e < a || s > b) return;
        const x = s < a ? a : s; const y = e > b ? b : e; const k = x === s && y === e ? 1 : daysBetween(x, y) / daysBetween(s, e);
        Object.keys(m).forEach((f) => { m[f] += (r.m[f] || 0) * k; });
        if (line) { const c = (r.m.clicks || 0) * k; w += c; set += c * line.avg(x, y); }
      });
      return { m: derive(m), from: a, to: b, setting: w ? set / w : cur };
    };
    const spanTo = (rows, end) => Math.max(1, daysBetween(rows.reduce((a, r) => (r.date < a ? r.date : a), end), end));
    const daysIn = (set, a, b) => { let n = 0; set.forEach((d) => { if (d >= a && d <= b) n++; }); return n; };
    // Tuned on simulated accounts with known right bids: judged on fewer clicks, or acting on every gap, bids
    // follow chance (twice the changes, further from the right bid).
    const ENOUGH = 100; // clicks that make a period worth judging on its own
    const chance = (orders) => 0.5 / Math.sqrt(orders); // a gap this small (relative) is probably chance
    /** The dates that judge one bid: since its last change, else the last 30 days, else all of the plan's days. */
    const evidence = (rows, line, cur, start, end, days) => {
      const since = line.last && between(rows, addDays(line.last.d, 1), end, line, cur); const recent = between(rows, addDays(end, -(S.planBidDays - 1)), end, line, cur);
      const all = between(rows, start, end, line, cur);
      const e = since && since.m.clicks >= ENOUGH ? since : recent.m.clicks >= ENOUGH || recent.m.clicks >= all.m.clicks - 0.5 ? recent : all;
      e.days = Math.max(1, daysIn(days, e.from, end)); e.all = all; e.allDays = Math.max(1, daysIn(days, start, end));
      e.label = e === since ? `since the change on ${niceDay(line.last.d)}` : `last ${Math.min(e === recent ? S.planBidDays : S.planDays, spanTo(rows, end))} days`;
      e.allLabel = `last ${Math.min(S.planDays, spanTo(rows, end))} days`;
      return e;
    };
    // A long report spreads a keyword's clicks evenly over its days, so a change of the last days hides in the average.
    // The newest two weeks count on their own where a report shows them apart from older days.
    const lately = (rows, end, line, cur) => {
      const from = addDays(end, -13); const l = rows.filter((r) => r.date >= from && r.date <= end && (r.m.clicks || r.m.sales)); if (!l.length) return null;
      const w = between(l, from, end, line, cur); return w.m.clicks >= 10 ? w : null;
    };
    // Placement boosts multiply a bid: $0.05 with +850% pays up to $0.48.
    const boosts = new Map(); model.placements.forEach((pl) => { if (!/amazon business/i.test(pl.placement)) put(boosts, pl.campaignId, +pl.percentage || 0); });
    const boostOf = (cid) => { const l = boosts.get(cid) || []; return { low: l.length > 2 ? Math.min(...l) : 0, high: Math.max(0, ...l) }; };
    /** The minimum bid stops cuts. It never lifts a bid that is lower, and boosted bids may go lower. */
    const floorOf = (cid, cur) => Math.max(0.02, Math.min(cur, S.minBid / (1 + boostOf(cid).low / 100)));
    const waiting = [];
    /** Too soon to change this again? It needs 5 days and 10 clicks with the new value, or waitDays days. */
    const tooNew = (line, rows, fresh, days, need, what) => {
      if (!line.last) return false;
      const from = addDays(line.last.d, 1); const n = daysIn(days, from, fresh); const clicks = rows ? between(rows, from, fresh).m.clicks : 0;
      if (need.days ? n >= need.days : n >= S.waitDays || (n >= Math.min(5, S.waitDays) && clicks >= 10)) return false;
      waiting.push(Object.assign({ since: line.last.d, value: line.last.v, from: line.last.f, unit: line.last.u, days: n, clicks: Math.round(clicks), needDays: need.days || S.waitDays, needClicks: need.days ? 0 : 10 }, what));
      return true;
    };
    const sbEnts = (bulk.sb && bulk.sb.entities) || []; const sbTargets = new Map();
    sbEnts.forEach((e) => { const own = e.entity === 'Campaign' && +(S.campaignTargets || {})[e.campaignId]; if (own > 0) sbTargets.set(nk(e.campaignName), own / 100); });
    const sbTarget = (name) => sbTargets.get(nk(name)) || T;
    // Applied changes that this bulk file does not show: not uploaded, or rejected by Amazon
    const notTaken = new Set();
    if (P && changesByKey.size) {
      const now = new Map(); const see = (k, v) => { now.set(k, v); };
      model.targets.forEach((t) => { ['Bid', 'State'].forEach((f) => { const v = f === 'Bid' ? t.effBid : t.state; see(keyOf('bid', t.campaignId, t.adGroupId, t.text, f, t.keywordId || t.targetId), v); }); });
      sbEnts.forEach((e) => { if (/^(Keyword|Product Targeting)$/.test(e.entity)) { const x = e.keywordText || e.expression; see(keyOf('sbBid', e.campaignId, e.adGroupId, x, 'Bid', e.keywordId || e.targetId), e.bid); see(keyOf('sbPause', e.campaignId, e.adGroupId, x, 'State', e.keywordId || e.targetId), e.state); } });
      model.placements.forEach((pl) => see(keyOf('placement', pl.campaignId, '', pl.placement.replace(/^Placement\s*/i, ''), 'Percentage'), pl.percentage));
      spC.forEach((c) => { see(keyOf('budget', c.id, '', 'Daily budget', 'Daily Budget'), c.budget); see(keyOf('strategy', c.id, '', 'Bidding strategy', 'Bidding Strategy'), c.strategy); });
      const idle = model.targets.some((t) => !t.m.impressions); // does the file list items without impressions?
      changesByKey.forEach((l, k) => {
        const x = l[l.length - 1];
        if (now.has(k)) settingLine(l, now.get(k)).dropped.forEach((y) => notTaken.add(y.id));
        else if (x.y === 'negative' && model.negatives.length) { const [, cid, gid] = k.split('|'); if (model.adGroups.has(gid) && !isNegated(cid, gid, x.t)) notTaken.add(x.id); } else if (x.y === 'harvest' && idle && !exactKeywords.has(x.t) && !exactKeywords.has(kwText(x.t)) && !asinTargets.has(x.t)) notTaken.add(x.id); else if (x.y === 'create' && /Daily Budget$/.test(k) && !campByName.has(nk(x.t))) notTaken.add(x.id);
      });
    }
    const learned = P ? learnFrom() : { outcomes: [], steps: { up: 1, down: 1 }, last: new Map() };
    const upCap = Math.round(S.maxBidUp * learned.steps.up); const downCap = Math.round(S.maxBidDown * learned.steps.down);

    /**
     * How did each applied change do, before against after it, both without the newest days? A raise worked when
     * sales per day went up and ACOS stayed within target; a cut worked when ACOS was above target and it saved more
     * than the sales it cost were worth. A result counts when it is larger than chance would explain (80% confidence). Rows
     * that cover days on both sides of a change (summary reports) can't tell and are left out.
     */
    function learnFrom() {
      const saved = P.outcomes || {}; const out = []; const SPAN = 28; const MIN = 5; const cvrs = new Map();
      const clean = (rows, a, b) => rows.filter((r) => r.date >= a && (r.endDate || r.date) <= b);
      const sum = (rows) => { const m = emptyM(); const d = new Set(); rows.forEach((r) => { addM(m, r.m); mark(d, r); }); return { m: derive(m), n: d.size }; };
      // the season: conversion of the whole account in the same days
      const season = (a, b, c, d) => { const k = `${a}${b}${c}${d}`; if (!cvrs.has(k)) { const x = sum(clean(stRows, a, b)).m; const y = sum(clean(stRows, c, d)).m; cvrs.set(k, x.orders >= 30 && y.orders >= 30 ? clamp(y.cvr / x.cvr, 0.6, 1.6) : 1); } return cvrs.get(k); };
      const sbRowsOf = new Map(); (sbKwHistory ? sbKwHistory.rows : []).forEach((r) => { if (r.targetId) put(sbRowsOf, '#' + r.targetId, r); put(sbRowsOf, `${nk(r.campaignName)}|${nk(r.targeting)}|${nk(r.matchType)}`, r); });
      const termRowsOf = new Map(); stRows.forEach((r) => { if (r.term) put(termRowsOf, `${nk(r.campaignName)}|${nk(r.adGroupName)}|${r.term}`, r); });
      const byId = new Map(model.targets.map((t) => [t.keywordId || t.targetId, t]));
      const byText = (x, mt) => { const [, cid, gid] = x.k.split('|'); return model.targets.find((t) => t.campaignId === cid && t.adGroupId === gid && nk(t.text) === nk(x.t) && (t.kind !== 'keyword' || !mt || nk(t.matchType) === mt)); };
      const all = (P.changes || []).slice().sort((a, b) => a.d.localeCompare(b.d)); const last = new Map();
      all.forEach((x, i) => {
        const done = saved[x.id]; let o = null;
        if (notTaken.has(x.id)) { out.push({ id: x.id, k: x.k, y: x.y, r: 'notapplied', dir: 0 }); return; }
        if (done) o = Object.assign({}, done);
        else {
          const next = all.slice(i + 1).find((y) => y.k === x.k && y.d > x.d); const prev = all.slice(0, i).reverse().find((y) => y.k === x.k && y.d < x.d);
          const own = (x.k.match(/\|#([^|]*)$/) || [])[1]; const mt = ((String(x.tt || '').match(/\(([^)]*)\)/) || [])[1] || '').toLowerCase(); let rows = null; let end = P.spEnd || '';
          if (x.y === 'bid') { const t = own ? byId.get(own) : byText(x, mt); // changes marked before IDs were kept are found by their text
            rows = t ? targetRows(t, t.campaignName) : (kwRows.id.get(own) || []).concat(kwRows.key.get(tKey(x.c, x.g, x.t, mt)) || []); end = P.kwEnd || ''; } else if (/^sb(Bid|Pause)$/.test(x.y)) { rows = sbRowsOf.get('#' + own) || sbRowsOf.get(`${nk(x.c)}|${nk(x.t)}|${mt}`) || []; end = P.sbEnd || ''; } else if (/^(placement|budget|strategy)$/.test(x.y)) rows = stRows.filter((r) => nk(r.campaignName) === nk(x.c));
          else if (x.y === 'negative' && !x.iso) rows = termRowsOf.get(`${nk(x.c)}|${nk(x.g)}|${x.t}`) || [];
          else if (x.y === 'harvest') rows = P.kw ? syncIds(P.kw).filter((r) => isHarvestCampaign(r.campaignName) && nk(r.targeting).replace(/^asin="?|"$/g, '') === nk(x.t)) : [];
          else if (x.y === 'sbKeyword') { rows = sbRowsOf.get(`${nk(x.c)}|${nk(kwText(x.t))}|exact`) || []; end = P.sbEnd || ''; } else if (x.y === 'create') { rows = stRows.filter((r) => nk(r.campaignName) === nk(x.t)); if (rows.some((r) => r.date < x.d)) return; } // only campaigns that are new since then
          if (!rows || !end) return;
          const a0 = addDays(x.d, 1); let a1 = addDays(x.d, SPAN); if (next && addDays(next.d, -1) < a1) a1 = addDays(next.d, -1); if (end < a1) a1 = end;
          let b0 = addDays(x.d, -SPAN); if (prev && prev.d >= b0) b0 = addDays(prev.d, 1); const b1 = addDays(x.d, -1);
          const after = sum(clean(rows, a0, a1)); const before = sum(clean(rows, b0, b1)); const T1 = /^sb/.test(x.y) ? sbTarget(x.c) : tOf(x.c);
          const span = /^sb/.test(x.y) ? sbDaysSet : x.y === 'bid' || x.y === 'harvest' ? kwDays : stDaysSet; const nA = daysIn(span, a0, a1); const nB = daysIn(span, b0, b1);
          const split = rows.some((r) => r.date <= x.d && (r.endDate || r.date) > x.d && r.endDate !== r.date); // a summary report runs over the change
          o = { b: { d: nB, spend: r2(before.m.spend), sales: r2(before.m.sales), orders: r2(before.m.orders) }, a: { d: nA, spend: r2(after.m.spend), sales: r2(after.m.sales), orders: r2(after.m.orders) } };
          const over = next && end >= addDays(next.d, -1); const closed = nA >= SPAN / 2 || over; const early = over ? 'none' : 'early';
          if (x.y === 'negative') o.r = nA < MIN ? early : !before.m.spend ? 'none' : after.m.spend / nA > before.m.spend / Math.max(nB, 1) * 0.15 ? 'worse' : 'worked';
          else if (/^(harvest|create|sbKeyword)$/.test(x.y)) o.r = nA < MIN || (after.m.clicks < 10 && !after.m.orders) ? early : after.m.orders && after.m.acos <= T1 ? 'worked' : belowBreakEven(after.m, x.c) >= 0.9 ? 'worse' : 'flat';
          else if (nA < MIN || nB < MIN) o.r = split ? 'split' : nA < MIN ? early : 'none';
          else if (before.m.clicks + after.m.clicks < 10) o.r = closed ? 'none' : 'early';
          else {
            const s = season(b0, b1, a0, a1); const aov = before.m.orders + after.m.orders >= 2 ? (before.m.sales + after.m.sales) / (before.m.orders + after.m.orders) : campAov(x.c);
            const noise = aov * Math.sqrt((before.m.orders * s * s + 0.5) / (nB * nB) + (after.m.orders + 0.5) / (nA * nA)); // chance in sales per day
            const dSales = after.m.sales / nA - before.m.sales * s / nB; const dSpend = after.m.spend / nA - before.m.spend / nB;
            const raise = x.y === 'strategy' ? /up and down/i.test(x.v) : x.v !== 'paused' && +x.v > +x.f;
            // a cut is measured against the step it was aiming for: against the final target, any cut of an ad far above it looks good, even one that ends its sales
            const T2 = aimFor(before.m.acos || 0, T1); const z = (raise ? dSales : dSales * T2 - dSpend) / Math.max(raise ? noise : noise * T2, 1e-9);
            o.v = r2((raise ? dSales : dSales * T2 - dSpend) * 7); o.up = raise;
            if (raise) { const cost = after.m.clicks ? 1 - poissonCdf(Math.floor(after.m.orders + 1e-9), after.m.spend / (aov * T1)) : 0; o.r = after.m.acos > T1 * 1.1 && cost >= 0.8 ? 'worse' : z >= 0.84 && after.m.acos <= T1 * 1.1 ? 'worked' : z <= -0.84 && dSpend >= 0 ? 'worse' : ''; } else if (before.m.acos <= T1 * 1.1) o.r = dSales / Math.max(noise, 1e-9) <= -0.84 ? 'worse' : ''; // was within target already: a cut can only cost sales
            else o.r = z >= 0.84 ? 'worked' : z <= -0.84 ? 'worse' : '';
            if (!o.r) o.r = closed ? 'flat' : 'early';
          }
          o.final = o.r !== 'split' && o.r !== 'early' && !!closed;
        }
        // a lower bid that ended the traffic of something that sold is no saving, whatever its ACOS was
        if (/^(bid|sbBid)$/.test(x.y) && +x.v < +x.f && o.a && o.b && o.b.orders >= 2 && o.a.d >= 5 && o.b.d >= 5 && o.a.spend / o.a.d < o.b.spend / o.b.d * 0.2 && o.r !== 'split') o.r = 'worse';
        o.id = x.id; o.k = x.k; out.push(o); const dir = /^(\$|%)$/.test(x.u || '') && x.f !== null && x.f !== undefined && x.f !== '' ? Math.sign(x.v - x.f) : 0; o.dir = dir; o.y = x.y; last.set(x.k, Object.assign({ change: x }, o));
      });
      // step sizes: how often raises and cuts paid off in this account, starting from "one in two" and only after 5 results
      const step = (dir) => { const l = out.filter((o) => /^(bid|sbBid)$/.test(o.y) && o.dir === dir && (o.r === 'worked' || o.r === 'worse')); const w = l.filter((o) => o.r === 'worked').length; return { n: l.length, w, f: l.length < 5 ? 1 : clamp(2 * (w + 2) / (l.length + 4), 0.6, dir > 0 ? 1.4 : 1) }; }; // cuts can only get smaller: larger ones end the traffic before their result is known
      const up = step(1); const down = step(-1);
      return { outcomes: out, last, steps: { up: up.f, down: down.f, nUp: up.n, wUp: up.w, nDown: down.n, wDown: down.w } };
    }
    /**
     * Sold before, hardly any clicks now, and its bid is under what its clicks used to cost: the bid is why. Gives the
     * bid that brings part of it back (nb). Without nb the clicks are gone but there is nothing to restore: a cut would save
     * nothing and bury it deeper. Null = it still gets clicks, or can't tell. 14 days against up to 42 before them.
     */
    const revive = (rows, end, dayset, cur, aim, aovOf) => {
      if (!rows || !end) return null; const cut = addDays(end, -13); const from = addDays(end, -55);
      const part = (a, b) => { const m = emptyM(); rows.forEach((r) => { if (r.date >= a && (r.endDate || r.date) <= b) addM(m, r.m); }); return { m: derive(m), n: daysIn(dayset, a, b) }; };
      if (rows.some((r) => r.date < cut && (r.endDate || r.date) >= cut)) return null; // one total for both: can't tell
      const now = part(cut, end); const old = part(from, addDays(cut, -1));
      if (now.n < 10 || old.n < 10 || old.m.clicks < 12 || now.m.clicks / now.n > old.m.clicks / old.n * 0.25) return null;
      if (old.m.orders < 2 || cur > old.m.cpc * 0.9) return {};
      const worth = (old.m.orders >= 2 ? old.m.aov : aovOf) * old.m.cvr * aim; // a click at this round's step
      const nb = Math.min(old.m.cpc * 0.95, worth, cur * 1.5); return nb < cur * 1.12 ? {} : { nb, now, old };
    };
    /**
     * A whole campaign that sold and has all but stopped (under 30% of its spend per day before): its keywords come back at
     * about 10% under the ACOS it had, and go down in steps from there. What is still running says little about the rest.
     */
    const stops = []; const stopCache = new Map();
    const aimBack = (name, rows, end, dayset, aim, goal, isSb) => {
      const k = (isSb ? 'sb|' : '') + nk(name); if (stopCache.has(k)) return Math.max(aim, stopCache.get(k)); let v = 0; const cut = end ? addDays(end, -13) : '';
      if (end && rows && rows.length && !rows.some((r) => r.date < cut && (r.endDate || r.date) >= cut)) {
        const part = (a, b) => { const m = emptyM(); rows.forEach((r) => { if (r.date >= a && (r.endDate || r.date) <= b) addM(m, r.m); }); return { m: derive(m), n: daysIn(dayset, a, b) }; };
        const now = part(cut, end); const old = part(addDays(end, -55), addDays(cut, -1));
        if (now.n >= 10 && old.n >= 10 && old.m.orders >= 5 && now.m.spend / now.n < old.m.spend / old.n * 0.3) { v = aimFor(old.m.acos, goal); stops.push({ campaign: name, sb: !!isSb, before: old.m.spend / old.n * 7, now: now.m.spend / now.n * 7, acos: old.m.acos }); }
      }
      stopCache.set(k, v); return Math.max(aim, v);
    };
    /** The last change of this item went the same way and did worse: don't push further on our own. */
    const failedBefore = (key, cur, next) => { const o = learned.last.get(key) || learned.last.get(key.replace(/\|#[^|]*$/, '')); return o && o.r === 'worse' && o.dir && o.dir === Math.sign(next - cur) ? ` The last ${o.dir > 0 ? 'raise' : 'cut'} (${niceDay(o.change.d)}) did worse than before, so this one is not ticked.` : ''; };

    // ---- 1. Harvest converting search terms
    // Needs harvestMinOrders orders (default 2). One sale says nothing yet: in two accounts, searches with one order
    // from a few clicks went on to convert at 5%, half of the account's rate.
    // One search gets one new keyword, however many campaigns it sold in: the best one is the source, and the
    // orders of campaigns that advertise the same products count together.
    const fits = (t, words) => { const x = kwText(t); return !!x && x.length <= 80 && x.split(/\s+/).length <= words; }; // Amazon's limits for keywords and negatives
    const skusOf = (gid) => { const g = model.adGroups.get(gid); return new Set(g ? g.ads.filter((a) => a.state === 'enabled').map((a) => a.sku || a.asin) : []); };
    const bySearch = new Map();
    decisionTerms.forEach((t) => {
      if (!t.live || !t.m.clicks) return;
      const asin = isAsin(t.term);
      if (asin && ownAsins.has(t.term)) return; // own product pages: keep them in the auto campaign
      if (asin ? asinTargets.has(t.term) : exactKeywords.has(t.term) || exactKeywords.has(kwText(t.term)) || !fits(t.term, 10)) return;
      if (!model.adGroups.get(t.adGroupId)) return;
      const c = campById.get(t.campaignId);
      if (c && /manual/i.test(c.targetingType) && t.targetings.some((x) => x.toLowerCase() === t.term)) return; // already a keyword there
      put(bySearch, t.term, t);
    });
    bySearch.forEach((list) => {
      const t = list.slice().sort((a, b) => b.m.orders - a.m.orders || a.m.acos - b.m.acos)[0]; if (t.m.orders < 1) return;
      const asin = isAsin(t.term); const mine = skusOf(t.adGroupId);
      const sources = list.filter((x) => x === t || [...skusOf(x.adGroupId)].some((k) => mine.has(k)));
      const m = sources.length > 1 ? derive(sources.reduce((a, x) => addM(a, x.m), emptyM())) : t.m; const T1 = tOf(t.campaignName);
      if (m.acos > T1 * S.harvestMaxAcosMultiple) return;
      const g = model.adGroups.get(t.adGroupId); const c = campById.get(t.campaignId);
      if (m.orders < S.harvestMinOrders - 0.05) return;
      // value-based starting bid: order value x (smoothed) conversion rate x target ACOS
      const aov = m.sales / m.orders;
      const ideal = aov * estCvr(m, t.campaignName) * aimOf(t.campaignName);
      const cap = m.acos > T1 && m.cpc ? m.cpc : Math.max(m.cpc || 0, (c && c.m.cpc) || 0, g.defaultBid || 0) * 1.3 || S.maxBid;
      const bid = r2(clamp(Math.min(ideal, cap), S.minBid, S.maxBid));
      const pr = m.orders >= 3 ? 'high' : 'medium';
      const also = sources.length > 1 ? ` across ${new Set(sources.map((x) => x.campaignName)).size > 1 ? `${new Set(sources.map((x) => x.campaignName)).size} campaigns` : `${sources.length} ad groups`}` : '';
      const h = add({
        category: 'harvest', priority: pr, selected: true,
        campaignName: t.campaignName, adGroupName: t.adGroupName, campaignId: t.campaignId, adGroupId: t.adGroupId,
        target: t.term, targetType: asin ? 'ASIN' : 'Exact keyword',
        current: null, proposed: bid, unit: '$', field: 'Bid',
        action: asin ? 'Target ASIN in manual campaign' : 'Add as Exact keyword in manual campaign',
        reason: `${cnt(m.orders)} orders${also}, ${fmt$(m.sales)} sales at ${fmtP(m.acos)} ACOS${useWin ? ` in the ${wl}` : ''}. Move it into a manual Exact campaign to control its bid directly. Starting bid = order value ${fmt$(aov)} x expected conversion ${fmtP(estCvr(m, t.campaignName))} x ${pOf(t.campaignName)}%${bid < r2(ideal) ? ', limited to 1.3x what a click costs today' : bid > r2(ideal) ? ', raised to your minimum bid' : ''}.`,
        impact: { type: 'growth', value: m.sales },
        m, sourceSkus: g.ads.filter((a) => a.state === 'enabled').map((a) => ({ sku: a.sku, asin: a.asin })),
      });
      const brandHit = brandOf(t.term);
      sources.forEach((x) => {
        // a source that already is a PrimeAMZ Exact campaign gets the keyword itself: nothing to isolate
        if (isHarvestCampaign(x.campaignName) || !S.harvestNegateSource) return;
        if (brandHit) {
          // brand searches are never negated, not even to isolate them: the source campaign keeps them too
          protectedTerms.push({ term: x.term, campaignName: x.campaignName, brand: brandHit, m: x.m, isolation: true });
          if (x === t) h.reason += ` Brand term ("${brandHit}"): no negative is added to the source campaign, so it keeps serving this search alongside the new keyword.`;
        } else if (!isNegated(x.campaignId, x.adGroupId, x.term)) {
          add({
            category: 'negative', priority: pr, selected: true, linked: h.key, isolation: true,
            campaignName: x.campaignName, adGroupName: x.adGroupName, campaignId: x.campaignId, adGroupId: x.adGroupId,
            target: x.term, targetType: asin ? 'Negative ASIN' : 'Negative Exact',
            current: null, proposed: asin ? 'Negative ASIN' : 'Negative Exact', unit: '', field: 'Match Type',
            action: 'Isolate: negate in source campaign',
            reason: 'Goes with the harvest of this term and is only applied when that harvest is ticked. It stops the source campaign bidding against the new Exact keyword. This is not a "bad term" negative.',
            impact: { type: 'neutral', value: 0 }, m: x.m,
          });
        }
      });
    });
    // Searches that move into an Exact campaign bring their cost along: its budget has to hold them (see the budgets)
    const moving = new Map();
    recs.forEach((r) => {
      if (r.category !== 'harvest') return;
      r.perDay = Math.max(r.m.spend, r.m.clicks * r.proposed * 0.85) / Math.max(1, termDays); if (!r.selected) return;
      const home = harvestHome(model, r.campaignName, HARVEST_SUFFIX); if (!home.campaign) return;
      const x = moving.get(home.campaign.id) || { n: 0, cost: 0, sales: 0 }; x.n++; x.cost += r.perDay; x.sales += r.m.sales / Math.max(1, termDays); moving.set(home.campaign.id, x);
    });
    const harvested = new Set(recs.filter((r) => r.isolation).map((r) => `${r.adGroupId}|${r.target}`));

    // ---- 2. Negate wasted search terms
    // Statistical test, not a flat click count: how sure are we the term converts below the rate
    // needed for target ACOS at its own CPC? (Poisson, conversion needed = CPC / (AOV x target ACOS))
    decisionTerms.forEach((t) => {
      if (t.m.orders > 1 || t.m.clicks < S.negMinClicks || !t.live) return;
      const conf = belowBreakEven(t.m, t.campaignName);
      const need = S.negConfidence / 100;
      if (t.m.orders === 0 ? conf < need : conf < Math.max(0.95, need)) return;
      if (!t.adGroupId || isNegated(t.campaignId, t.adGroupId, t.term) || harvested.has(`${t.adGroupId}|${t.term}`)) return;
      if (!isAsin(t.term) && !fits(t.term, 10)) return; // longer than Amazon accepts: the bids handle it
      if ((ownKeywords.get(t.adGroupId) || new Set()).has(t.sg)) return;
      const pool = twins.get(`${t.adGroupId}|${t.sg}`); const twinOrders = pool.orders - t.m.orders;
      if (twinOrders > 0 && (pool.orders > 1 || belowBreakEven(pool, t.campaignName) < Math.max(0.95, need))) return;
      const brand = brandOf(t.term);
      if (brand) { protectedTerms.push({ term: t.term, campaignName: t.campaignName, brand, m: t.m }); return; }
      const cpa = cpaAim(t.campaignName); const asin = isAsin(t.term);
      const strong = pool.orders === 0 && conf >= 0.9;
      add({
        category: 'negative', priority: pool.orders ? 'low' : strong ? 'high' : 'medium', selected: pool.orders ? false : undefined,
        campaignName: t.campaignName, adGroupName: t.adGroupName, campaignId: t.campaignId, adGroupId: t.adGroupId,
        target: t.term, targetType: asin ? 'Negative ASIN' : 'Negative Exact',
        current: null, proposed: asin ? 'Negative ASIN' : 'Negative Exact', unit: '', field: 'Match Type',
        action: asin ? 'Add negative ASIN target' : 'Add negative exact keyword',
        reason: `${cnt(t.m.clicks)} clicks, ${fmt$(t.m.spend)} spent, ${t.m.orders ? '1 order' : 'no orders'}${useWin ? ` in the ${wl}` : ''}. At ${fmt$(t.m.cpc)} a click it needs ${fmtP(Math.min(0.95, t.m.cpc / cpaAim(t.campaignName)))} conversion to reach ${aimTxt(t.campaignName)}; ${Math.round(conf * 100)}% likely it converts below that (spend = ${(t.m.spend / cpa).toFixed(1)}x one allowed sale, ${fmt$(cpa)}).${twinOrders > 0 ? ' Its singular / plural form has an order, and this negative blocks that too.' : ''}`,
        impact: { type: 'savings', value: t.m.spend * 14 / termDays },
        m: t.m, confidence: conf, cut: t.m.spend / termDays,
      });
    });

    // ---- 3. N-gram negative phrase candidates (low priority, opt-in)
    const grams = { 1: ngrams(decisionTerms, 1), 2: ngrams(decisionTerms, 2), 3: ngrams(decisionTerms, 3) };
    const liveTerms = decisionTerms.filter((t) => t.live);
    [2, 3, 1].forEach((n) => {
      const sold = new Set(grams[n].filter((g) => g.m.orders > 0).map((g) => g.gram)); // anywhere, live or not
      (liveTerms.length === decisionTerms.length ? grams[n] : ngrams(liveTerms, n)).forEach((g) => {
        if (sold.has(g.gram) || g.terms < 2) return;
        const thr = accountAov * aimOf('') * (n === 1 ? 3 : 1.5);
        if (g.m.spend < thr || g.m.clicks < S.negMinClicks * (n === 1 ? 2 : 1.5)) return;
        if (brandOf(g.gram) || g.gram.length < 3 || belowBreakEven(g.m, '') < 0.9) return;
        // apply per ad group where it spent
        const groups = new Map();
        liveTerms.filter((t) => (' ' + t.term + ' ').includes(' ' + g.gram + ' ')).forEach((t) => { if (t.adGroupId) groups.set(t.adGroupId, t); });
        const sg = ` ${singular(g.gram)} `; const holds = (x) => ` ${x} `.includes(sg);
        groups.forEach((t) => {
          if (isNegated(t.campaignId, t.adGroupId, g.gram)) return;
          // a phrase the ad group bids on, or that sells in its singular / plural form, stays
          if ([...(ownKeywords.get(t.adGroupId) || [])].some(holds) || decisionTerms.some((x) => x.adGroupId === t.adGroupId && x.m.orders > 0 && holds(x.sg))) return;
          add({
            category: 'ngram', priority: 'low', selected: false,
            campaignName: t.campaignName, adGroupName: t.adGroupName, campaignId: t.campaignId, adGroupId: t.adGroupId,
            target: g.gram, targetType: 'Negative Phrase', current: null, proposed: 'Negative Phrase', unit: '', field: 'Match Type',
            action: 'Add negative phrase (n-gram)',
            reason: `"${g.gram}" appears in ${g.terms} search terms: ${cnt(g.m.clicks)} clicks, ${fmt$(g.m.spend)} spend and 0 orders. Check that it is irrelevant before negating.`,
            impact: { type: 'savings', value: g.m.spend / groups.size * 14 / termDays }, m: g.m,
          });
        });
      });
    });

    // ---- 4. Bid optimisation on targets / keywords
    model.targets.forEach((t) => {
      if (t.state !== 'enabled') return;
      const c = spC.find((x) => x.id === t.campaignId); if (!c || c.state !== 'enabled') return;
      const own = model.adGroups.get(t.adGroupId); if (own && own.state !== 'enabled') return;
      const cur = t.effBid; if (!cur) return;
      // with a rolling window, judge the target on its search-term history for those days
      const tk = tKey(c.name, t.adGroupName, t.text, t.kind === 'keyword' ? t.matchType : '-');
      const winM = useTg && tgCamps.has(nk(c.name)) ? (tgById.get(t.keywordId || t.targetId) || tgByKey.get(tk) || derive(emptyM()))
        : useWin && winCamp.has(nk(c.name)) && !noTgtCamps.has(nk(c.name)) ? (winT.get(tk) || derive(emptyM())) : null;
      const cpa = cpaAim(c.name); const T1 = tOf(c.name); const W = aimOf(c.name); const kind = { category: 'bid', campaignName: c.name, adGroupName: t.adGroupName, campaignId: t.campaignId, adGroupId: t.adGroupId, target: t.text, targetType: t.kind === 'keyword' ? `Keyword (${t.matchType})` : 'Auto target' };
      // The plan judges a bid on its own dates and on the bid that was in force then, so a bid that was just
      // changed is not changed again for the same clicks.
      const key = keyOf('bid', t.campaignId, t.adGroupId, t.text, 'Bid', t.keywordId || t.targetId); const line = lineOf(key, cur); const rows = P && P.kw ? targetRows(t, c.name) : null;
      const low = floorOf(t.campaignId, cur); const high = Math.max(S.maxBid, cur);
      // far more than one round's step up, and too expensive since: put it back at once
      if (rows && line.last && +line.last.f > 0 && cur > +line.last.f * 1.6) {
        const since = between(rows.filter((r) => r.date >= line.last.d), line.last.d, P.kwFresh); const was = r2(+line.last.f);
        if (since.m.clicks >= 5 && (since.m.sales ? since.m.acos > T1 : belowBreakEven(since.m, c.name, T1) >= 0.6)) {
          const n = Math.max(1, daysIn(kwDays, since.from, P.kwFresh));
          add(Object.assign({}, kind, { priority: 'high', entityRef: t, current: r2(cur), proposed: was, unit: '$', field: 'Bid', action: 'Undo raise', m: since.m, cut: since.m.spend / n * 0.5, undo: true,
            reason: `The bid went from ${fmt$(was)} to ${fmt$(cur)} on ${niceDay(line.last.d)}. Since then a click costs ${fmt$(since.m.cpc)} and ${since.m.sales ? `ACOS is ${fmtP(since.m.acos)}` : `${cnt(since.m.clicks)} clicks brought no orders`}. This puts the old bid back.`, impact: { type: 'savings', value: since.m.spend / n * 7 } }));
          return;
        }
      }
      if (rows && tooNew(line, rows, P.kwFresh, kwDays, {}, kind)) return;
      const ev = rows ? evidence(rows, line, cur, P.kwStart, P.kwEnd, kwDays) : null;
      const m = ev ? ev.m : winM || t.m; const setting = ev ? ev.setting : cur; const long = ev ? ev.all.m : m;
      const mDays = ev ? ev.days : !winM ? (useWin && win && win.bulkDays) || Math.max(days, 1) : useTg && tgCamps.has(nk(c.name)) ? covered(tg.coveredDays) : campDays;
      let nb = null; let reason = ''; let pr = 'medium'; let impact = { type: 'neutral', value: 0 }; let newest = null;
      // Value-based bid: what a click is worth at target ACOS = order value x expected conversion x target ACOS.
      // Expected conversion blends the target's own data with its campaign's (K pseudo-clicks), so a target
      // with few clicks moves a little and one with many clicks moves to its own economics. Capped per cycle.
      const judge = m.clicks >= 5 || m.spend >= cpa * 0.5;
      if (long.orders === 0 && long.clicks >= Math.max(20, S.negMinClicks) && belowBreakEven(long, c.name) >= 0.95 && long.spend >= cpa * 3) {
        add(Object.assign({}, kind, { priority: 'high', entityRef: t, current: 'enabled', proposed: 'paused', unit: '', field: 'State',
          action: 'Pause target', reason: `${cnt(long.clicks)} clicks and ${fmt$(long.spend)} spent with 0 orders${ev ? ` in the ${ev.allLabel}` : winM ? ` in the ${wl}` : useWin ? ' (bulk file dates)' : ''} (${(long.spend / cpa).toFixed(1)}x the cost of one sale at target). 95%+ likely it converts below break-even.`, impact: { type: 'savings', value: long.spend * 14 / (ev ? ev.allDays : mDays) }, m: long, cut: long.spend / (ev ? ev.allDays : mDays) }));
        return;
      }
      if (judge) {
        const aov = m.orders >= 2 ? m.sales / m.orders : campAov(c.name);
        const cvr = estCvr(m, c.name);
        const idealCpc = aov * cvr * T1; const stepCpc = aov * cvr * W; // what a click is worth at the target, and at this round's step
        // what a click cost against the bid of those days: usually less, more with placement boosts or "up and down"
        // clicks got dearer or cheaper lately (a new bid, boost or competitor): the new price counts
        const now = ev && lately(rows, P.kwEnd, line, cur); const price = now && m.cpc && Math.abs(now.m.cpc / m.cpc - 1) > 0.3 ? now : null; const pay = price ? price.m.cpc : m.cpc;
        const most = Math.max(2, (1 + boostOf(t.campaignId).high / 100) * (/up and down/i.test(c.strategy) ? 2 : 1));
        const ratio = m.clicks >= 5 && pay ? clamp(pay / (price ? price.setting : setting), 0.4, most) : 0.85;
        let ideal = idealCpc / ratio; const gap = Math.abs(ideal / cur - 1); // how sure: against the target. How far: cuts go to the step, raises need the target
        if (W > T1 && ideal < cur) ideal = Math.min(cur, stepCpc / ratio);
        const isBrand = t.kind === 'keyword' && brandOf(t.text) && brandOf(t.text) !== 'own ASIN';
        const down = isBrand ? Math.min(10, downCap) : downCap; // defend own-brand searches
        const capped = clamp(clamp(ideal, low, S.maxBid), cur * (1 - down / 100), cur * (1 + upCap / 100));
        const chg = capped / cur - 1;
        // no raise while its own ACOS is above target, whatever the campaign's conversion suggests; without sales, none
        // when the clicks cost over twice the bid either (they were paid at an older, higher bid)
        const worse = now && (aboveTarget(now.m, T1) || !now.m.sales) && belowBreakEven(now.m, c.name, T1) >= 0.6; // good on average, but not in the newest two weeks
        const noRaise = chg > 0 && (aboveTarget(m, T1) || worse || (!m.sales && m.clicks >= 5 && m.cpc > setting * 2));
        if (!noRaise && Math.abs(chg) >= 0.08 && (!ev || gap >= chance(m.orders + K * cvrPrior(c.name)))) {
          nb = capped;
          const basis = `${cnt(m.clicks)} clicks, ${cnt(m.orders)} order${m.orders >= 0.95 && m.orders < 1.05 ? '' : 's'}${m.sales ? `, ${fmtP(m.acos)} ACOS` : ''}${ev ? ` (${ev.label})` : winM ? ` (${wl})` : useWin ? ' (bulk file dates: the search term report has no keyword column)' : ''}. A click is worth about ${fmt$(chg < 0 ? stepCpc : idealCpc)} at ${chg < 0 ? aimTxt(c.name) : pOf(c.name) + '% ACOS'} (order value ${fmt$(aov)} x expected conversion ${fmtP(cvr)}), you pay ${fmt$(pay)}${price ? ` in the newest 14 days, ${price.m.sales ? `at ${fmtP(price.m.acos)} ACOS` : 'without a sale'}` : ''}.`;
          if (price && chg < 0) newest = { m: price.m, days: Math.max(1, daysIn(kwDays, price.from, P.kwEnd)) };
          if (chg > 0) { reason = `Under-bid: ${basis} Raise the bid to win more of this traffic.`; pr = m.orders >= 2 ? 'high' : 'medium'; impact = { type: 'growth', value: m.sales * chg * 14 / mDays }; }
          else { reason = `Over-paying: ${basis} Lower the bid toward that value.`; pr = m.spend >= cpa * 2 ? 'high' : 'medium'; const x = newest || { m, days: mDays }; impact = { type: 'savings', value: x.m.spend * -chg * 14 / x.days }; }
          if (Math.abs(clamp(ideal, low, S.maxBid) / cur - 1) > Math.abs(chg) + 0.01) reason += ` Capped at ${chg > 0 ? '+' + upCap : '-' + down}% this cycle${isBrand && chg < 0 ? ' (brand keyword: cut gently to keep defending your brand)' : ''}.`;
          else if (ideal > S.maxBid * 1.01 || ideal < low * 0.99) reason += ` Limited by your ${ideal > S.maxBid ? 'maximum' : 'minimum'} bid.`;
        }
      } else if ((ev ? !(P.bulkEnd && P.bulkEnd < addDays(P.kwEnd, -14)) : !winM && !(useWin && winCamp.has(nk(c.name)))) && t.m.impressions < S.lowImpressions && m.clicks < 3 && !aboveTarget(m, T1) && !aboveTarget(t.m, T1) && (c.m.acos <= T1 * 1.2 || c.m.orders === 0)) {
        nb = cur * 1.15;
        reason = `Low visibility: only ${t.m.impressions.toLocaleString()} impressions in ${(win && win.bulkDays) || days} days. A modest raise tests whether this target can get traction.`;
        pr = 'low'; impact = { type: 'growth', value: 0 };
      }
      if (nb === null || nb < cur) {
        const back = rows && revive(rows, P.kwEnd, kwDays, cur, aimBack(c.name, campRows.get(nk(c.name)), periodEnd, stDaysSet, W, T1), campAov(c.name));
        if (back && !back.nb) return;
        if (back) {
          const { now, old } = back; nb = back.nb; pr = 'high'; impact = { type: 'growth', value: (old.m.sales / old.n - now.m.sales / now.n) * 14 * 0.5 };
          reason = stoppedText(old, now, cur);
          add(Object.assign({}, kind, { priority: pr, entityRef: t, current: r2(cur), proposed: r2(clamp(nb, low, high)), unit: '$', field: 'Bid', action: 'Restore bid', restore: true, reason, impact, m: now.m })); return;
        }
      }
      if (nb === null) return;
      nb = r2(clamp(nb, low, high));
      if (Math.abs(nb - cur) < Math.min(0.02, cur * 0.1)) return;
      const failed = failedBefore(key, cur, nb);
      add(Object.assign({}, kind, { priority: failed ? 'low' : pr, entityRef: t, current: r2(cur), proposed: nb, unit: '$', field: 'Bid', action: nb > cur ? 'Increase bid' : 'Decrease bid', reason: reason + failed, impact, m: newest ? newest.m : m, cut: newest ? lossOf(newest.m.spend / newest.days, cur, nb) : lossOf(m.spend / mDays, cur, nb) }));
    });

    const bulkN = Math.max(1, P && P.bulkEnd ? daysBetween(P.bulkStart, P.bulkEnd) : (win && win.bulkDays) || bulkDays || days); // days behind the bulk file's own numbers
    // ---- 5. Placements
    model.placements.forEach((pl) => {
      const c = spC.find((x) => x.id === pl.campaignId); if (!c || c.state !== 'enabled') return;
      if (/amazon business/i.test(pl.placement)) return;
      const m = pl.m; const cur = pl.percentage; const cpa = cpaAim(c.name); const cm = c.mBulk || c.m; const T1 = tOf(c.name); const W = aimOf(c.name);
      if (m.clicks < 8) return;
      const label = pl.placement.replace(/^Placement\s*/i, ''); const what = { category: 'placement', campaignName: c.name, adGroupName: '', campaignId: c.id, target: label, targetType: 'Placement' };
      const line = lineOf(keyOf('placement', c.id, '', label, 'Percentage'), cur); const b = P && P.bulkEnd ? [P.bulkStart, P.bulkEnd] : null;
      if (b && line.last) { const span = new Set(); mark(span, { date: b[0], endDate: b[1] }); if (tooNew(line, null, b[1], span, { days: 7 }, what)) return; }
      const setting = b ? line.avg(b[0], b[1]) : cur; // the % in force while these clicks came in
      // clicks here are worth (conversion / cost per click) against the campaign's own: that sets the right boost
      const cvC = cm.clicks ? Math.max(cm.orders, 0.5) / cm.clicks : accountCvr; const cvP = (m.orders + K * cvC) / (m.clicks + K);
      const right = Math.round((100 + setting) * clamp(m.cpc && cm.cpc ? (cvP / m.cpc) / (cvC / cm.cpc) : 1, 0.3, 3) - 100);
      let np = null; let reason = ''; let pr = 'medium'; let impact = { type: 'neutral', value: 0 };
      if (m.orders >= 1 && m.acos <= T1 * 0.8 && m.acos < cm.acos && right >= cur + 5) {
        if (bulkN < 7 || cur >= S.placementMaxPct) return; // a few days are chance; a boost over the maximum stays as it is
        np = Math.min(S.placementMaxPct, cur + 25, right);
        reason = `${label} converts at ${fmtP(m.acos)} ACOS (campaign: ${fmtP(cm.acos)}). Bid up on this placement.`;
        pr = m.orders >= 2 ? 'high' : 'medium'; impact = { type: 'growth', value: m.sales * 0.15 * 14 / bulkN };
      } else if (cur > 0 && ((m.orders >= 1 && m.acos > W * 1.3) || (m.orders === 0 && m.spend >= cpa)) && right <= cur - 5) {
        np = Math.max(0, cur - 20, right);
        reason = m.orders ? `${label} runs at ${fmtP(m.acos)} ACOS on ${fmt$(m.spend)} spend (campaign: ${fmtP(cm.acos)}). Its +${cur}% boost is overpaying.` : `${label}: ${fmt$(m.spend)} spent, 0 orders. Lower the +${cur}% boost.`;
        pr = m.spend >= cpa * 2 ? 'high' : 'medium'; impact = { type: 'savings', value: m.spend * (cur - np) / (100 + cur) * 14 / bulkN };
      }
      if (np === null || np === cur) return;
      const failed = failedBefore(keyOf('placement', c.id, '', label, 'Percentage'), cur, np); if (failed) { pr = 'low'; reason += failed; }
      add({ ...what, priority: pr, entityRef: pl, current: cur, proposed: np, unit: '%', field: 'Percentage',
        action: np > cur ? 'Increase placement adjustment' : 'Decrease placement adjustment', reason, impact, m, cut: lossOf(m.spend / bulkN, 100 + cur, 100 + np) });
    });

    // ---- 6. Budgets & strategy
    const useCampRows = P && useWin && stDaysSet.size >= (P.bulkEnd ? Math.min(14, daysBetween(P.bulkStart, P.bulkEnd)) : 1);
    // a campaign that started last week is judged on its own days, not on 30 of them
    const startOf = (c) => { const raw = c.row && c.row.raw ? c.row.raw : {}; const k = Object.keys(raw).find((x) => /^start date$/i.test(x)); const d = k ? toDateStr(raw[k]) : ''; return /^\d{4}-\d\d-\d\d$/.test(d) ? d : ''; };
    const campaignStats = spC.map((c) => {
      const born = startOf(c);
      const line = lineOf(keyOf('budget', c.id, '', 'Daily budget', 'Daily Budget'), c.budget); let m = c.m; let n = campDays; let from = '';
      if (useCampRows) {
        from = line.last ? addDays(line.last.d, 1) : addDays(periodEnd, -(S.planBidDays - 1)); if (born > from && born <= periodEnd) from = born; const w = between(campRows.get(nk(c.name)) || [], from, periodEnd); m = w.m; n = Math.max(1, daysIn(stDaysSet, from, periodEnd));
      } else if (P && !useWin) n = Math.max(1, (P.bulkEnd && daysBetween(born > P.bulkStart && born <= P.bulkEnd ? born : P.bulkStart, P.bulkEnd)) || campDays);
      const avg = m.spend / n;
      const util = c.budget ? avg / c.budget : 0;
      const dmap = campDaily.get(nk(c.name));
      const cappedDays = dmap ? [...dmap.entries()].filter(([d, v]) => d >= from && c.budget && v >= c.budget * 0.9).length : null;
      return { id: c.id, avgDaily: avg, util, cappedDays, m, days: n, line };
    });
    spC.forEach((c) => {
      if (c.state !== 'enabled') return;
      const cs = campaignStats.find((x) => x.id === c.id); const T1 = tOf(c.name); const bm = cs.m;
      const what = { category: 'budget', campaignName: c.name, campaignId: c.id, target: 'Daily budget', targetType: 'Campaign' };
      const mv = moving.get(c.id); const room = mv ? Math.ceil((cs.avgDaily + mv.cost) * 1.2) : 0;
      const early = !(room > c.budget) && P && useCampRows && cs.util >= S.budgetCapUtil / 100 && tooNew(cs.line, null, P.stFresh, stDaysSet, { days: 7 }, what);
      const lw = P && useCampRows ? lately(campRows.get(nk(c.name)) || [], periodEnd) : null; const turned = lw && (aboveTarget(lw.m, T1) || !lw.m.sales) && belowBreakEven(lw.m, c.name, T1) >= 0.6; // good on average, but not in the newest two weeks
      if (room > c.budget) {
        add({ category: 'budget', priority: 'high', campaignName: c.name, campaignId: c.id, entityRef: c, target: 'Daily budget', targetType: 'Campaign',
          current: c.budget, proposed: room, unit: '$', field: 'Daily Budget', action: 'Increase daily budget',
          reason: `${mv.n === 1 ? 'One search that costs' : `${mv.n} searches that cost`} about ${fmt$(mv.cost)} a day ${mv.n === 1 ? 'moves' : 'move'} into this campaign, and it already spends ${fmt$(cs.avgDaily)} a day. With the old budget it would stop during the day.`,
          impact: { type: 'growth', value: mv.sales * 14 * clamp((cs.avgDaily + mv.cost - c.budget) / Math.max(0.01, mv.cost), 0, 1) }, m: bm });
      } else if (early || (P && cs.line.last && (P.stFresh || P.bulkEnd || '') < addDays(cs.line.last.d, 7))) { /* the last budget change is still being tested */ } else if (cs.util >= S.budgetCapUtil / 100 && bm.orders >= 1 && bm.acos <= T1 && !turned && cs.days >= Math.min(days, 3)) { // one or two days are no average
        const nbud = Math.ceil(c.budget * (bm.acos <= T1 * 0.6 ? 1.5 : 1.25));
        add({ category: 'budget', priority: 'high', campaignName: c.name, campaignId: c.id, entityRef: c, target: 'Daily budget', targetType: 'Campaign',
          current: c.budget, proposed: nbud, unit: '$', field: 'Daily Budget', action: 'Increase daily budget',
          reason: `Spending ${fmtP(cs.util)} of budget on average${cs.cappedDays !== null ? ` (${cs.cappedDays} of ${cs.days} days at or near the cap)` : ''} at a profitable ${fmtP(bm.acos)} ACOS. It is losing sales when the budget runs out.`,
          impact: { type: 'growth', value: bm.sales * (nbud / c.budget - 1) * 0.6 * 14 / Math.max(1, cs.days) }, m: bm });
      } else if (cs.util >= S.budgetCapUtil / 100 && turned && bm.acos <= T1 * 1.5) {
        add({ category: 'budget', priority: 'low', selected: false, campaignName: c.name, campaignId: c.id, entityRef: c, target: 'Daily budget', targetType: 'Campaign',
          current: c.budget, proposed: c.budget, unit: '$', field: 'Daily Budget', action: 'Hold budget, fix efficiency first',
          reason: `The budget runs out, but the last 14 days ${lw.m.sales ? `run at ${fmtP(lw.m.acos)} ACOS` : 'brought no sales'}. Don't add budget until that is back within the target.`,
          impact: { type: 'neutral', value: 0 }, m: bm, infoOnly: true });
      } else if (cs.util >= S.budgetCapUtil / 100 && bm.acos > T1 * 1.5) {
        add({ category: 'budget', priority: 'low', selected: false, campaignName: c.name, campaignId: c.id, entityRef: c, target: 'Daily budget', targetType: 'Campaign',
          current: c.budget, proposed: c.budget, unit: '$', field: 'Daily Budget', action: 'Hold budget, fix efficiency first',
          reason: `Budget-capped (${fmtP(cs.util)} utilisation) but ACOS is ${fmtP(bm.acos)}. Don't add budget until the bid and negative changes bring ACOS down.`,
          impact: { type: 'neutral', value: 0 }, m: bm, infoOnly: true });
      } else if (bm.orders === 0 && bm.spend >= cpaAim(c.name) * 2 && c.budget > 5) {
        const nbud = Math.max(5, Math.floor(c.budget * 0.6));
        add({ category: 'budget', priority: 'medium', campaignName: c.name, campaignId: c.id, entityRef: c, target: 'Daily budget', targetType: 'Campaign',
          current: c.budget, proposed: nbud, unit: '$', field: 'Daily Budget', action: 'Reduce daily budget',
          reason: `${fmt$(bm.spend)} spent with no orders. Limit the downside while the bid changes take effect.`, impact: { type: 'savings', value: Math.max(0, cs.avgDaily - nbud) * 14 }, m: bm });
      }
      if (/down only/i.test(c.strategy) && c.m.orders >= 3 && c.m.acos <= T1 * 0.6) {
        add({ category: 'strategy', priority: 'low', selected: false, campaignName: c.name, campaignId: c.id, entityRef: c, target: 'Bidding strategy', targetType: 'Campaign',
          current: c.strategy, proposed: 'Dynamic bids - up and down', unit: '', field: 'Bidding Strategy', action: 'Switch to up and down',
          reason: `Consistently profitable (${fmtP(c.m.acos)} ACOS, ${cnt(c.m.orders)} orders). Letting Amazon raise bids where a sale is likely can add volume.`, impact: { type: 'growth', value: c.m.sales * 0.1 * 14 / Math.max(1, campDays) }, m: c.m });
      }
      if (/fixed/i.test(c.strategy) && c.m.impressions < S.lowImpressions * 4) {
        add({ category: 'strategy', priority: 'low', selected: false, campaignName: c.name, campaignId: c.id, entityRef: c, target: 'Bidding strategy', targetType: 'Campaign',
          current: c.strategy, proposed: 'Dynamic bids - down only', unit: '', field: 'Bidding Strategy', action: 'Switch to down only',
          reason: `Low volume on fixed bids (${c.m.impressions.toLocaleString()} impressions). "Down only" protects spend while bids are raised to find traffic.`, impact: { type: 'neutral', value: 0 }, m: c.m });
      }
    });

    // ---- 7. Product ads in shared ad groups bleeding spend
    // A product spread over many campaigns never spends enough in one of them to be judged there, so the same product
    // counts together (by ASIN, whatever the SKU).
    const prodKey = (a) => String(a.asin || a.sku).toUpperCase();
    const prods = new Map(); model.ads.forEach((a) => { const k = prodKey(a); if (!prods.has(k)) prods.set(k, { m: emptyM(), groups: 0 }); const x = prods.get(k); addM(x.m, a.m); if (a.m.clicks) x.groups++; }); prods.forEach((x) => derive(x.m));
    const noSale = (x) => !x.m.orders && x.groups > 1 && x.m.spend >= accountAov * aimOf('') * 2 && belowBreakEven(x.m, '') >= 0.95;
    const adsOff = new Map(); const pausedAds = new Set(); // ad group -> product ads this plan pauses: one always stays on
    model.ads.slice().sort((a, b) => b.m.spend - a.m.spend).forEach((a) => {
      if (a.state !== 'enabled') return;
      const ac = spC.find((x) => x.id === a.campaignId); if (ac && ac.state !== 'enabled') return;
      const g = model.adGroups.get(a.adGroupId); if (!g || g.state !== 'enabled' || g.ads.filter((x) => x.state === 'enabled').length < 2) return;
      const T1 = tOf(a.campaignName); const W = aimOf(a.campaignName); const cpa = a.m.orders ? a.m.aov * W : accountAov * W;
      const bad = (a.m.orders === 0 && a.m.spend >= cpa * 2) || (a.m.orders > 0 && a.m.acos > Math.max(T1 * 2.5, W * 1.5) && a.m.spend >= cpa * 3);
      const all = prods.get(prodKey(a)); const nowhere = !bad && a.m.clicks > 0 && noSale(all);
      if (!bad && !nowhere) return;
      const off = adsOff.get(g.id) || 0; if (off + 1 >= g.ads.filter((x) => x.state === 'enabled').length) return; adsOff.set(g.id, off + 1); pausedAds.add(a);
      add({ category: 'productAd', priority: a.m.spend >= cpa * 4 ? 'high' : 'medium', campaignName: a.campaignName, adGroupName: a.adGroupName, campaignId: a.campaignId, adGroupId: a.adGroupId, entityRef: a,
        target: `${a.sku}${a.asin ? ' · ' + a.asin : ''}`, targetType: 'Product ad', current: 'enabled', proposed: 'paused', unit: '', field: 'State',
        action: 'Pause product ad in this ad group',
        reason: nowhere ? `No orders anywhere: this product spent ${fmt$(all.m.spend)} on ${cnt(all.m.clicks)} clicks in ${all.groups} ad groups. Its budget goes to the products that sell here.` : a.m.orders ? `ACOS ${fmtP(a.m.acos)} on ${fmt$(a.m.spend)} spend in a shared ad group. It takes budget from the products that convert profitably here.` : `${fmt$(a.m.spend)} spend with no orders in a shared ad group.`,
        impact: { type: 'savings', value: (a.m.spend - a.m.sales * T1) * 14 / bulkN }, m: a.m, cut: a.m.spend / bulkN });
    });

    const runsOutOf = (cs) => { const n = Math.max(1, cs.days); return n >= 7 && (cs.util >= S.budgetCapUtil / 100 || (cs.cappedDays !== null && cs.cappedDays >= 5 && cs.cappedDays >= n * 0.3)); };
    // ---- 7b. New campaigns: a budget belongs to a campaign, so one keyword or product can take nearly all of it.
    // Keywords go short when that budget runs out (when it doesn't, their bid is the reason: see the bid rules). Products
    // go short in a shared ad group whatever the budget, because Amazon picks one of them for each search. The ones that
    // go short move out; what sells stays where it is and keeps its history.
    if (P || !useWin) {
      const daily = Math.max(1, spC.reduce((a, c) => a + ((campaignStats.find((x) => x.id === c.id) || {}).avgDaily || 0), 0));
      const on = (id) => { const c = campById.get(id); return !!c && c.state === 'enabled'; }; const liveGroup = (id) => { const g = model.adGroups.get(id); return !!g && g.state === 'enabled' && on(g.campaignId); };
      const liveAds = model.ads.filter((a) => a.state === 'enabled' && !pausedAds.has(a) && liveGroup(a.adGroupId)); const nameOf = (a) => a.sku || a.asin;
      const canShow = (a) => !a.eligibility || !/ineligible|not eligible/i.test(a.eligibility);
      const alone = liveAds.filter((a) => model.adGroups.get(a.adGroupId).ads.filter((x) => x.state === 'enabled').length === 1); // products with a place of their own
      const homeOf = (a) => { const l = alone.filter((x) => nameOf(x) === nameOf(a) || (a.asin && x.asin === a.asin)); return l.find((x) => x.m.impressions || nameOf(x) === nameOf(a)) || l[0] || null; };
      const had = (a) => (prods.get(prodKey(a)) || { m: a.m }).m.clicks; const given = new Set(); // products that got a campaign of their own in this plan
      const waits = new Set(waiting.map((w) => `${w.adGroupId || ''}|${w.target}`));
      const seen = (t, c) => (P && P.kw ? between(targetRows(t, c.name), addDays(P.kwEnd, -(S.planBidDays - 1)), P.kwEnd).m : (useTg && tgCamps.has(nk(c.name)) && (tgById.get(t.keywordId || t.targetId) || tgByKey.get(tKey(c.name, t.adGroupName, t.text, t.kind === 'keyword' ? t.matchType : '-')))) || t.m);
      const adsOf = (g) => g.ads.filter((a) => a.state === 'enabled' && !pausedAds.has(a)).map((a) => ({ sku: a.sku, asin: a.asin }));
      const itemOf = (t, bid) => (t.kind === 'keyword' ? { text: t.keywordText, match: t.matchType.toLowerCase(), bid } : { text: t.text, expression: t.expression, bid });
      const sumM = (l) => derive(l.reduce((a, m) => addM(a, m), emptyM())); const quote = (l) => [...new Set(l)].map((x) => `"${x}"`).join(', ');
      const ideas = [];
      const propose = (c, suffix, o) => {
        const home = harvestHome(model, c.name.replace(/ \| (exact|test|products|top) \| pamz( \d+)?$/i, '').slice(0, 125 - suffix.length), suffix);
        if (home.campaign) { const n = Math.max(model.targets.filter((t) => t.campaignId === home.campaign.id && t.state === 'enabled').length, 1); if (home.campaign.m.clicks < 10 * n) return; } // still testing what it got last time
        const hm = home.campaign && o.type !== 'top' ? home.campaign.m : null; const poor = hm && hm.clicks >= 40 && (!hm.sales || hm.acos > Math.max(tOf(c.name) * 1.5, aimOf(c.name))) ? ` The keywords and products it tested before ${hm.sales ? `run at ${fmtP(hm.acos)} ACOS` : 'did not sell'}, so this one is not ticked.` : '';
        const spec = { name: home.name, campaignId: home.campaign ? home.campaign.id : '', targeting: o.targeting, budget: home.campaign ? home.campaign.budget : o.budget, strategy: 'down', portfolioId: (c.row && c.row.portfolioId) || '', groups: o.groups, pause: o.pause || [] };
        ideas.push({ c, o, spec, poor });
      };
      spC.slice().sort((a, b) => b.m.spend - a.m.spend).forEach((c) => {
        if (c.state !== 'enabled' || /\| (test|products|top) \| pamz( \d+)?$/i.test(c.name)) return;
        const cs = campaignStats.find((x) => x.id === c.id); const T1 = tOf(c.name); const n = Math.max(1, cs.days);
        const full = runsOutOf(cs);
        const runsOut = cs.cappedDays ? `its budget runs out (${cs.cappedDays} of ${n} days)` : `its budget is used up (${fmtP(Math.min(1, cs.util)).replace('.0%', '%')})`;
        const worthClick = campAov(c.name) * cvrPrior(c.name) * aimOf(c.name) / 0.85; const start = (cur) => r2(clamp(clamp(worthClick, cur * 0.6, cur), S.minBid, S.maxBid)); // not above what it bids now, and lower when a click isn't worth that
        const testBudget = (items) => Math.max(Math.min(5, S.harvestBudget), Math.min(S.harvestBudget, Math.ceil(items.reduce((a, x) => a + x, 0) * 0.85 * 2.5))); // about 2-3 clicks a day for each
        const groupsOf = (list, bidOf) => { const by = new Map(); list.forEach((x) => put(by, `${x.t.adGroupId}|${x.t.kind}`, x)); return [...by.values()].map((l) => { const g = model.adGroups.get(l[0].t.adGroupId); return { name: g.name, products: adsOf(g), items: l.map((x) => itemOf(x.t, bidOf(x))), negatives: [] }; }); };

        // -- keywords
        if (full && /manual/i.test(c.targetingType)) {
          const list = model.targets.filter((t) => t.campaignId === c.id && t.state === 'enabled' && liveGroup(t.adGroupId) && t.effBid).map((t) => ({ t, m: seen(t, c) })).sort((a, b) => b.m.spend - a.m.spend);
          const spend = list.reduce((a, x) => a + x.m.spend, 0); const clicks = list.reduce((a, x) => a + x.m.clicks, 0); const lead = Math.max(1, Math.min(3, Math.floor(list.length / 4)));
          const share = spend ? list.slice(0, lead).reduce((a, x) => a + x.m.spend, 0) / spend : 0;
          if (list.length >= 3 && clicks >= 40 && share >= 0.6) {
            const sold = new Set(decisionTerms.filter((t) => t.m.orders > 0).flatMap((t) => t.term.split(/\s+/)).filter((w) => w.length > 2));
            const fit = (x) => { const w = String(x.t.keywordText || '').toLowerCase().split(/\s+/).filter((y) => y.length > 2); return w.length ? w.filter((y) => sold.has(y)).length / w.length : 0; };
            const short = list.slice(lead).filter((x) => x.m.clicks < 5 && !waits.has(`${x.t.adGroupId}|${x.t.text}`)).sort((a, b) => b.m.orders - a.m.orders || fit(b) - fit(a) || b.m.impressions - a.m.impressions);
            const move = short.slice(0, 5);
            if (move.length >= 2) propose(c, 'Test | PAMZ', { type: 'keywords', targeting: 'manual', groups: groupsOf(move, (x) => start(x.t.effBid)), budget: testBudget(move.map((x) => start(x.t.effBid))), pause: move.map((x) => ({ kind: 'target', id: x.t.keywordId || x.t.targetId, text: x.t.text })), m: sumM(move.map((x) => x.m)),
              value: testBudget(move.map((x) => start(x.t.effBid))) * 14 / Math.max(0.1, start(move[0].t.effBid)) * cvrPrior(c.name) * campAov(c.name) * 0.5,
              reason: `${quote(list.slice(0, lead).map((x) => x.t.text))} ${lead > 1 ? 'take' : 'takes'} ${fmtP(share).replace('.0%', '%')} of this campaign's spend and ${runsOut}, so ${short.length} keywords hardly get clicks. ${short.length > move.length ? `The ${move.length} most promising` : 'They'} move to a campaign with its own budget; what sells stays where it is.` });
          }
          // a keyword that sells within target in a campaign that can't get more budget because the rest is too expensive
          if (c.m.acos > T1) {
            const win = list.filter((x) => x.m.orders >= 5 && x.m.sales && x.m.acos <= T1 && x.m.spend < spend * 0.8 && !model.targets.some((y) => y !== x.t && y.state === 'enabled' && liveGroup(y.adGroupId) && y.campaignId !== c.id && nk(y.text) === nk(x.t.text) && nk(y.matchType) === nk(x.t.matchType))).sort((a, b) => b.m.sales - a.m.sales).slice(0, 5);
            const kd = Math.max(1, P && P.kw ? daysIn(kwDays, addDays(P.kwEnd, -(S.planBidDays - 1)), P.kwEnd) : n); const m = win.length ? sumM(win.map((x) => x.m)) : null;
            if (win.length) propose(c, 'Top | PAMZ', { type: 'top', targeting: 'manual', groups: groupsOf(win, (x) => r2(x.t.effBid)), budget: Math.max(5, Math.ceil(m.spend / kd * 1.5)), m, value: m.sales / kd * 14 * 0.3,
              reason: `${quote(win.map((x) => x.t.text))} ${win.length > 1 ? 'sell' : 'sells'} at ${fmtP(m.acos)} ACOS, but ${runsOut} on keywords above target. With a budget of ${win.length > 1 ? 'their' : 'its'} own ${win.length > 1 ? 'they keep' : 'it keeps'} running all day. The old keyword${win.length > 1 ? 's stay' : ' stays'} on, so no sales are lost.` });
          }
        }

        // -- products that share an ad group
        const few = []; const best = []; let from = null;
        // its own campaign is there, but advertises the same product under a SKU that is never shown (out of stock, or an old offer)
        const asleep = (a, g, own, why, pause) => {
          const og = model.adGroups.get(own.adGroupId); const oc = campById.get(own.campaignId); if (og.ads.some((x) => nameOf(x) === nameOf(a) && x.state !== 'archived')) return;
          ideas.push({ c, o: { type: 'product', m: a.m, value: a.m.orders ? a.m.sales / bulkN * 14 * 0.3 : 0, reason: `${why} Its own campaign advertises ${nameOf(own)}, the same product under another SKU, and that one gets no impressions. Add ${nameOf(a)} there.` },
            spec: { name: oc.name, campaignId: oc.id, targeting: /auto/i.test(oc.targetingType) ? 'auto' : 'manual', budget: oc.budget, groups: [{ adGroupId: og.id, name: og.name, products: [{ sku: a.sku, asin: a.asin }], items: [], negatives: [] }], pause: pause ? [{ kind: 'ad', id: a.adId, text: nameOf(a) }] : [] } });
        };
        c.adGroups.filter((g) => g.state === 'enabled').forEach((g) => {
          const ads = g.ads.filter((a) => a.state === 'enabled'); if (ads.length < 2) return; const clicks = ads.reduce((a, x) => a + x.m.clicks, 0); const spend = ads.reduce((a, x) => a + x.m.spend, 0); if (clicks < 40 || bulkN < 7) return;
          const top = ads.slice().sort((a, b) => b.m.spend - a.m.spend)[0];
          ads.forEach((a) => {
            if (!canShow(a)) return; const own = homeOf(a); if (own && (own.m.impressions || nameOf(own) === nameOf(a))) return; // it has its own ad group already: its bids decide there
            if (a !== top && had(a) < 5 && !given.has(prodKey(a)) && a.m.clicks < clicks / ads.length * 0.25) {
              if (own) { asleep(a, g, own, `${nameOf(a)} hardly shows here: ${nameOf(top)} takes ${fmtP(spend ? top.m.spend / spend : 0).replace('.0%', '%')} of the spend.`, true); return; }
              few.push({ a, g }); from = from || { top, share: spend ? top.m.spend / spend : 0, n: ads.length };
            } else if (full && c.m.acos > T1 && a.m.orders >= 5 && a.m.acos <= Math.min(T1, skuTarget(a.sku) / 100) && a.m.spend < spend * 0.8) {
              if (own) asleep(a, g, own, `${nameOf(a)} sells at ${fmtP(a.m.acos)} ACOS, but ${runsOut} on products above target.`); else best.push({ a, g });
            }
          });
        });
        const bidIn = (g) => { const l = model.targets.filter((t) => t.adGroupId === g.id && t.state === 'enabled' && t.effBid).map((t) => t.effBid); const mid = l.length ? l.reduce((a, x) => a + x, 0) / l.length : g.defaultBid; return Math.min(mid || c.m.cpc || S.minBid, c.m.cpc ? c.m.cpc / 0.85 : Infinity); };
        const groupFor = (x, bid) => ({ name: nameOf(x.a), products: [{ sku: x.a.sku, asin: x.a.asin }], bid, items: [], negatives: [] });
        if (few.length) {
          const l = [...new Map(few.map((x) => [prodKey(x.a), x])).values()].sort((a, b) => b.a.m.orders - a.a.m.orders || b.a.m.impressions - a.a.m.impressions).slice(0, 5); l.forEach((x) => given.add(prodKey(x.a))); const bids = l.map((x) => start(bidIn(x.g)));
          propose(c, 'Products | PAMZ', { type: 'products', targeting: 'auto', groups: l.map((x, i) => groupFor(x, bids[i])), budget: testBudget(bids), pause: few.filter((x) => l.some((y) => nameOf(y.a) === nameOf(x.a))).map((x) => ({ kind: 'ad', id: x.a.adId, text: nameOf(x.a) })), m: sumM(l.map((x) => x.a.m)),
            value: testBudget(bids) * 14 / Math.max(0.1, bids[0]) * cvrPrior(c.name) * accountAov * 0.5,
            reason: `${from.n} products share one ad group. ${nameOf(from.top)} takes ${fmtP(from.share).replace('.0%', '%')} of the spend and ${l.map((x) => nameOf(x.a)).join(', ')} hardly ${l.length > 1 ? 'show' : 'shows'}. An Auto campaign with an ad group for each product gives ${l.length > 1 ? 'them' : 'it'} a chance.` });
        }
        if (best.length) {
          const l = [...new Map(best.map((x) => [nameOf(x.a), x])).values()].sort((a, b) => b.a.m.sales - a.a.m.sales).slice(0, 5); const m = sumM(l.map((x) => x.a.m));
          propose(c, 'Top | PAMZ', { type: 'top', targeting: 'auto', groups: l.map((x) => groupFor(x, r2(clamp(bidIn(x.g), S.minBid, S.maxBid)))), budget: Math.max(5, Math.ceil(m.spend / bulkN * 1.5)), m, value: m.sales / bulkN * 14 * 0.3,
            reason: `${l.map((x) => nameOf(x.a)).join(', ')} ${l.length > 1 ? 'sell' : 'sells'} at ${fmtP(m.acos)} ACOS, but ${runsOut} on products above target. With a budget of ${l.length > 1 ? 'their' : 'its'} own ${l.length > 1 ? 'they keep' : 'it keeps'} running all day. The old ad${l.length > 1 ? 's stay' : ' stays'} on, so no sales are lost.` });
        }
      });
      // not everything at once: at most 3 new campaigns, and their budgets add at most a quarter to what the account
      // spends a day (a tenth while its ACOS is far above target: a test costs money before it sells)
      let extra = 0; let made = 0; let left = 0; const room = Math.max(20, daily * (acosNow('') > T * 1.5 ? 0.1 : 0.25));
      ideas.sort((a, b) => b.o.value - a.o.value).forEach(({ c, o, spec, poor }) => {
        const nItems = spec.groups.reduce((a, g) => a + g.items.length, 0); const key = ['create', c.id, '', spec.name, spec.campaignId ? 'Items' : 'Daily Budget'].join('|');
        const old = learned.last.get(key); const lost = poor || (old && old.r === 'worse'); const cost = spec.campaignId ? 0 : spec.budget; const later = !lost && !!cost && (made >= 3 || (extra > 0 && extra + cost > room)); if (later && ++left > 3) return; if (!later && !lost && cost) { extra += cost; made++; }
        add(Object.assign(createBase(spec), { priority: lost ? 'low' : 'medium', selected: !later && !lost, later, campaignName: c.name, campaignId: c.id, create: o.type, m: o.m, impact: { type: 'growth', value: o.value },
          reason: o.reason + (lost ? poor || ' The last campaign made from here did not sell, so this one is not ticked.' : later ? ' Kept for the next round: other new campaigns go first.' : ''), items: nItems }));
        if (!later && !lost) spec.pause.forEach((x) => { const r = x.kind === 'target' && recs.find((y) => y.category === 'bid' && y.entityRef && (y.entityRef.keywordId || y.entityRef.targetId) === x.id); if (r) { r.selected = r.defaultSelected = false; r.later = true; r.reason += ' Not needed now: it moves to a campaign of its own.'; } });
      });
    }
    // added by hand; what this bulk file already has is in Amazon by now
    const inAmazon = (sp) => {
      if (!sp.campaignId) return model.campaigns.some((c) => c.state !== 'archived' && nk(c.name) === nk(sp.name));
      const c = campById.get(sp.campaignId); return !!c && (sp.groups || []).every((g) => {
        const ag = g.adGroupId ? model.adGroups.get(g.adGroupId) : c.adGroups.find((x) => nk(x.name) === nk(g.name)); const ps = g.products || []; const is = g.items || [];
        return !!ag && ps.length + is.length > 0 && ps.every((x) => ag.ads.some((a) => a.state !== 'archived' && (x.sku ? a.sku === x.sku : a.asin === x.asin)))
          && is.every((x) => ag.targets.some((t) => t.state !== 'archived' && (isTarget(x) ? asinOf({ expression: t.expression }) === asinOf(x) : t.kind === 'keyword' && nk(t.keywordText) === nk(kwText(x.text)) && nk(t.matchType) === nk(x.match))));
      });
    };
    (custom || []).filter((sp) => !inAmazon(sp)).forEach((spec) => { const r = add(Object.assign(createBase(spec), { priority: 'medium', selected: true, custom: spec.id, m: emptyM(), impact: { type: 'growth', value: 0 }, reason: spec.note || 'Added by hand.' })); r.key = `create|custom|${spec.id}||${r.field}`; });

    // ---- 8. Sponsored Brands (from the SB keyword / search term report)
    // Sponsored Brands keywords: from an SB keyword report if there is one, else from the Targeting report
    const tgSB = tg && tg.rows ? tg.rows.filter((r) => r.sb) : [];
    let sbIn = sb && sb.rows && sb.rows.length ? sb : null;
    if (!sbIn && tgSB.length) sbIn = { rows: tgSB, startDate: tg.startDate, endDate: tg.endDate, fromTargeting: true };
    const sbKw = sbKwHistory && sbKwHistory.rows.length ? sbKwHistory.rows : sbIn && !sbIn.fromTargeting && !sbIn.rows.some((r) => r.targeting) && tgSB.length ? tgSB : null;
    const sbRes = sbIn ? analyzeSB(sbIn, bulk.sb, { S, tOf: sbTarget, T, aimFor, lossOf, add, accountAov, accountCvr, brandOf, protectedTerms, fits, upCap, downCap, own: P && sbKw ? { lately, chance, keyOf, lineOf, tooNew, evidence, failedBefore, revive, aimBack, start: (sbKwHistory && sbIn.startDate) || '', end: P.sbEnd, fresh: P.sbFresh, days: sbDaysSet } : null, kwRows: sbKw, kwDays: sbKwHistory ? sbKwHistory.coveredDays : 0, dataDays: sbIn.fromTargeting ? tg.coveredDays : sbIn.coveredDays }) : null;

    // ---- 9. Slowly toward the target: while a campaign is above it, one round takes out at most roundCut % of its spend,
    // the worst first. What doesn't fit is listed, not ticked, and comes back with the next bulk file.
    // A round is 7 days: cuts applied in the days before this bulk file count, so uploading every day doesn't cut faster.
    const usedBefore = new Map();
    if (P && P.uploaded) {
      const res = new Map(learned.outcomes.map((o) => [o.id, o]));
      (P.changes || []).forEach((x) => {
        if (!x.before || x.iso || notTaken.has(x.id) || x.d <= addDays(P.uploaded, -7) || !/^(bid|sbBid|sbPause|negative|sbNegative)$/.test(x.y)) return;
        const o = res.get(x.id); if (!o || !o.b || !o.b.d) return; const day = o.b.spend / o.b.d;
        const lost = /^(\$|%)$/.test(x.u || '') ? lossOf(day, +x.f, +x.v) : day; const k = (/^sb/.test(x.y) ? 'sb|' : 'sp|') + nk(x.c); usedBefore.set(k, (usedBefore.get(k) || 0) + lost);
      });
    }
    // Spend and sales went down but ACOS didn't: lower bids are not what this campaign needs. What sells is left alone.
    const holds = [];
    const noGain = (rows, name, goal, isSb) => {
      if (!rows || !rows.length || !periodEnd) return false; const end = isSb ? rows.reduce((a, r) => ((r.endDate || r.date) > a ? r.endDate || r.date : a), '') : periodEnd; const cut = addDays(end, -13);
      if (rows.some((r) => r.date < cut && (r.endDate || r.date) >= cut)) return false; // one total for both: can't tell
      const part = (a, b) => { const m = emptyM(); rows.forEach((r) => { if (r.date >= a && (r.endDate || r.date) <= b) addM(m, r.m); }); return { m: derive(m), n: Math.max(1, daysIn(isSb ? sbDaysSet : stDaysSet, a, b)) }; };
      const now = part(cut, end); const old = part(addDays(cut, -28), addDays(cut, -1)); if (now.n < 10 || old.n < 14 || old.m.orders < 8) return false;
      const spend = now.m.spend / now.n / (old.m.spend / old.n); const sales = now.m.sales / now.n / (old.m.sales / old.n);
      if (!(spend < 0.8 && sales < 0.75 && (!now.m.sales || now.m.acos > Math.max(old.m.acos * 0.92, goal * 1.1)))) return false;
      holds.push({ campaign: name, sb: isSb, spend, sales, before: old.m.acos, now: now.m.sales ? now.m.acos : null }); return true;
    };
    /** The whole account in one line for the plan page: Sponsored Products and Brands together. */
    const stepAll = () => {
      const a = stRows && useWin && periodEnd ? recentOf(stRows) : total; const b = sbRes ? sbRes.recent() : emptyM(); const m = { spend: a.spend + b.spend, sales: a.sales + b.sales };
      const now = m.sales ? m.spend / m.sales : m.spend ? Infinity : 0; return { now, aim: aimFor(now, T), goal: T };
    };
    const byCamp = new Map(); recs.forEach((r) => { if (r.cut > 0 && r.selected && !r.infoOnly && !r.undo) put(byCamp, (r.sb ? 'sb|' : 'sp|') + nk(r.campaignName), r); });
    byCamp.forEach((l, k) => {
      const isSb = k.startsWith('sb|'); const name = l[0].campaignName; let perDay = 0;
      if (isSb) { const c = sbRes && sbRes.campaigns.find((x) => nk(x.name) === nk(name)); if (!c || !(sbRes.aimOf(name) > sbTarget(name) + 1e-9)) return; perDay = c.m.spend / Math.max(sbRes.dataDays, 1); } else { if (!(aimOf(name) > tOf(name) + 1e-9)) return; const cs = campaignStats.find((x) => nk((campById.get(x.id) || {}).name) === nk(name)); perDay = cs ? cs.avgDaily : 0; }
      const max = perDay * clamp((+S.roundCut || 100) / 100, 0.05, 1); let used = usedBefore.get(k) || 0; if (!max) return;
      const hold = P && noGain(isSb ? (sbKw || sbIn.rows).filter((r) => nk(r.campaignName) === nk(name)) : campRows.get(nk(name)), name, isSb ? sbTarget(name) : tOf(name), isSb);
      const bad = (r) => (r.m.sales ? r.m.spend / r.m.sales : 50 + r.m.spend / 1e6);
      l.sort((a, b) => bad(b) - bad(a) || b.cut - a.cut).forEach((r) => {
        if (hold && r.m.orders) { r.selected = r.defaultSelected = false; r.later = true; r.reason += ' On hold: spend and sales of this campaign fell, but its ACOS did not.'; return; }
        if (!used || used + r.cut <= max) { used += r.cut; return; }
        r.selected = r.defaultSelected = false; r.later = true; r.reason += ` Kept for the next round: about ${Math.min(100, Math.round(used / perDay * 100))}% of the campaign's spend is already being cut within 7 days.`;
      });
    });

    // Raises one after the other: where the budget runs out it comes first, because dearer clicks only use it up sooner
    // (keywords far better than the rest still go up, they get a larger part of it). Bids and a placement boost on top
    // of each other would lift the price of a click twice.
    const wait = (r, why) => { r.selected = r.defaultSelected = false; r.later = true; r.reason += ` Kept for the next round: ${why}`; };
    const isRaise = (r) => !r.sb && r.selected && !r.restore && !r.infoOnly && typeof r.current === 'number' && +r.proposed > r.current;
    const raises = new Map(); recs.forEach((r) => { if (/^(bid|placement)$/.test(r.category) && isRaise(r)) put(raises, r.campaignId, r); });
    raises.forEach((l, cid) => {
      const cs = campaignStats.find((x) => x.id === cid); if (!cs) return; const own = cs.m.acos;
      if (runsOutOf(cs)) l.filter((r) => !(r.m.orders >= 1 && r.m.acos <= own * 0.6)).forEach((r) => wait(r, 'the budget of this campaign runs out, so a higher bid would buy fewer clicks.'));
      const bids = l.filter((r) => r.category === 'bid' && r.selected); const all = model.targets.filter((t) => t.campaignId === cid).reduce((a, t) => a + t.m.spend, 0);
      const part = bids.reduce((a, r) => a + ((r.entityRef && r.entityRef.m.spend) || 0), 0);
      if (all && part >= all * 0.25) l.filter((r) => r.category === 'placement' && r.selected).forEach((r) => wait(r, 'the bids go up first. Both at once would raise the price of a click twice.'));
    });

    // campaigns that stopped are named on the plan page, also when no bid explains it
    if (P) spC.forEach((c) => { if (c.state === 'enabled') aimBack(c.name, campRows.get(nk(c.name)), periodEnd, stDaysSet, 0, tOf(c.name)); });

    // ---- 10. Priority: how much money a change moves in 14 days, not how sure it is (that decides the tick).
    // High = the few changes that make up half of the total, medium = the next 40%, low = the rest and everything unsure.
    const goalOf = (r) => (r.sb ? sbTarget(r.campaignName) : r.campaignName ? tOf(r.campaignName) : T);
    recs.forEach((r) => {
      const g = goalOf(r); const v = r.category === 'harvest' ? r.m.sales * 14 / termDays * 0.25 : Math.max(0, r.impact.value || 0); // a search moved to its own keyword: about what a +25% bid brings
      r.stake = r2(r.cut > 0 ? r.cut * 14 * clamp(1 - (r.m.spend ? r.m.sales * g / r.m.spend : 0), 0.1, 1) : r.impact.type === 'growth' ? v * g : v);
    });
    const ranked = recs.filter((r) => r.priority !== 'low' && !r.later && !r.isolation && !r.custom).sort((a, b) => b.stake - a.stake); const sumStake = ranked.reduce((a, r) => a + r.stake, 0); let run = 0;
    ranked.forEach((r, i) => { r.priority = r.restore || r.undo || (run < sumStake * 0.5 && i < Math.max(1, ranked.length * 0.25)) ? 'high' : run < sumStake * 0.9 ? 'medium' : 'low'; run += r.stake; });
    recs.forEach((r) => { if (r.later) r.priority = 'low'; else if (r.isolation) { const h = recs.find((x) => x.key === r.linked); if (h) { r.priority = h.priority; r.stake = 0; } } });

    // ---------------------------------------------- summaries
    const sevOrder = { high: 0, medium: 1, low: 2 };
    recs.sort((a, b) => !!b.custom - !!a.custom || sevOrder[a.priority] - sevOrder[b.priority] || b.stake - a.stake || (b.impact.value || 0) - (a.impact.value || 0));

    const termsTagged = terms.map((t) => {
      return Object.assign(t, { tag: termTag(t.m, tOf(t.campaignName), cpaFor(t.campaignName), S.negMinClicks), isAsin: isAsin(t.term) });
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
      p.target = skuTarget(p.sku) / 100; p.breakEvenCpc = p.m.orders ? p.m.aov * p.target * p.m.cvr : 0;
      const mg = +(S.productMargins || {})[p.sku]; p.margin = mg > 0 ? mg / 100 : null; p.profit = p.margin ? p.m.sales * p.margin - p.m.spend : null;
      return p;
    }).sort((a, b) => b.m.spend - a.m.spend);

    const campaigns = spC.map((c) => {
      const cs = campaignStats.find((x) => x.id === c.id);
      return { id: c.id, name: c.name, state: c.state, targetingType: c.targetingType, budget: c.budget, strategy: c.strategy, portfolio: c.portfolio,
        adGroups: c.adGroups.length, targets: model.targets.filter((t) => t.campaignId === c.id).length, negatives: c.negatives.length,
        skus: [...new Set(model.ads.filter((a) => a.campaignId === c.id).map((a) => a.sku))],
        avgDaily: cs.avgDaily, util: cs.util, cappedDays: cs.cappedDays, m: c.m, mBulk: c.mBulk || c.m,
        placements: c.placements.map((p) => ({ placement: p.placement.replace(/^Placement\s*/i, ''), percentage: p.percentage, m: p.m })),
        target: tOf(c.name), ownTarget: +(S.campaignTargets || {})[c.id] > 0,
        recCount: (planRecs || recs).filter((r) => r.campaignId === c.id).length };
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

    const insights = buildInsights({ account: sbRes ? derive(addM(addM(emptyM(), total), sbRes.total)) : total, total, T, S, campaigns, wastedSpend, stTotal, termsTagged, products, recs: planRecs || recs, manualShare, days, model });
    if (sbRes) insights.push(...sbRes.insights);

    return {
      settings: S, period: { start: periodStart, end: periodEnd, days, coveredDays: campDays }, stSource, targetingHistory: useTg, total, totalBulk, stTotal, daily, sb: sbRes,
      window: Object.assign({ mode: useWin ? 'window' : 'period', days }, win || {}),
      campaigns, terms: termsTagged, ngrams: grams, products, recs: planRecs || recs, health,
      plan: P ? Object.assign({}, P, { kw: undefined, changes: undefined, holds, stops: stops.map((x) => Object.assign(x, { restores: recs.filter((r) => r.restore && !!r.sb === x.sb && nk(r.campaignName) === nk(x.campaign)).length })), step: stepAll(), waiting, outcomes: learned.outcomes, steps: learned.steps, up: upCap, down: downCap }) : null, healthParts, insights,
      diag: diagnose(model, spC, terms, stRows, totalBulk),
      wastedSpend, other: bulk.other || [], protectedTerms, brandCandidates: brandCandidates(model, terms, brandList), brandWarnings: brandWarnings(brandList, terms),
      counts: { campaigns: spC.length, enabled: spC.filter((c) => c.state === 'enabled').length, adGroups: model.adGroups.size, targets: model.targets.length, negatives: model.negatives.length, terms: terms.length, ads: model.ads.length },
      _model: model, _headers: bulk.headers, _config: bulk.config || {}, _sbHeaders: (bulk.sb && bulk.sb.sheets) || {},
    };
  }

  /** What the plan had to work with: explains an empty or thin action plan. */
  function diagnose(model, spC, terms, stRows, totalBulk) {
    const isOn = (x) => !x || !x.state || x.state === 'enabled'; const campOf = new Map(spC.map((c) => [c.id, c]));
    const camps = new Set(spC.map((c) => nk(c.name)));
    const unmatched = new Map();
    terms.filter((t) => !t.adGroupId).forEach((t) => { const k = t.campaignName; unmatched.set(k, (unmatched.get(k) || 0) + t.m.spend); });
    const states = {}; spC.forEach((c) => { const k = c.state || 'blank'; states[k] = (states[k] || 0) + 1; });
    return {
      campaigns: spC.length, campaignStates: states, enabledCampaigns: spC.filter((c) => c.state === 'enabled').length,
      targets: model.targets.length, enabledTargets: model.targets.filter((t) => t.state === 'enabled').length,
      targetsWithBid: model.targets.filter((t) => t.state === 'enabled' && t.effBid).length,
      liveTargets: model.targets.filter((t) => t.state === 'enabled' && isOn(campOf.get(t.campaignId)) && isOn(model.adGroups.get(t.adGroupId))).length,
      reportRows: stRows.length, terms: terms.length, termsMatched: terms.filter((t) => t.adGroupId).length, termsOff: terms.filter((t) => t.adGroupId && !t.live).length,
      termClicks: terms.reduce((a, t) => a + t.m.clicks, 0), bulkClicks: totalBulk.clicks, bulkSpend: totalBulk.spend,
      unmatchedCampaigns: [...unmatched.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, spend]) => ({ name, spend, inBulk: camps.has(nk(name)) })),
      bulkCampaignNames: spC.slice(0, 5).map((c) => c.name),
    };
  }

  /** Brand terms that match a large share of all searches are category words: they switch off most negatives. */
  function brandWarnings(list, terms) {
    if (terms.length < 30) return [];
    const sq = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const all = terms.map((t) => sq(t.term));
    const seen = new Set();
    return list.map((b) => sq(b)).filter((b) => b.length >= 3 && !seen.has(b) && seen.add(b))
      .map((b) => ({ term: b, share: all.filter((t) => t.includes(b)).length / all.length }))
      .filter((x) => x.share >= 0.3);
  }

  // ---------------------------------------------------------------- pre-upload check
  const BULK_IDS = { campaign: 'Campaign ID', 'ad group': 'Ad Group ID', keyword: 'Keyword ID', 'negative keyword': 'Keyword ID', 'campaign negative keyword': 'Keyword ID',
    'product targeting': 'Product Targeting ID', 'negative product targeting': 'Product Targeting ID', 'product ad': 'Ad ID', 'bidding adjustment': 'Campaign ID' };
  /**
   * Check a workbook the way Amazon's bulk upload does, before it is uploaded.
   * returns {ok, kind, title, sheets:[{name, rows, changes, ignored, counts, errors[], warnings[]}], errors[], warnings[]}
   */
  function checkBulkFile(XLSX, wb, fileName) {
    const res = { ok: true, kind: 'bulk', fileName, sheets: [], errors: [], warnings: [] };
    let kind = '';
    try { kind = parseWorkbook(XLSX, wb, fileName).kind; } catch { /* checked below */ }
    wb.SheetNames.forEach((name) => {
      const aoa = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, defval: '', raw: true });
      const headers = (aoa[0] || []).map((h) => String(h).trim());
      const sh = { name, rows: Math.max(0, aoa.length - 1), changes: 0, ignored: 0, counts: {}, errors: [], warnings: [] };
      res.sheets.push(sh);
      if (!aoa.length || (aoa.length === 1 && !headers.some(Boolean))) { sh.warnings.push('Empty sheet: delete it before uploading.'); return; }
      if (headers.slice(0, 3).map((h) => h.toLowerCase()).join('|') !== 'product|entity|operation') {
        sh.errors.push(`Amazon needs the first three columns to be Product, Entity, Operation. This sheet starts with ${headers.slice(0, 3).map((h) => `"${h}"`).join(', ')}.`);
        return;
      }
      const lower = headers.map((h) => h.toLowerCase());
      const col = (h) => lower.indexOf(h.toLowerCase()); // "Campaign Name" and "Campaign name" are both Amazon spellings
      const get = (r, h) => { const i = col(h); return i < 0 ? '' : r[i]; };
      const bad = [];
      aoa.slice(1).forEach((r, i) => {
        const rowNo = i + 2;
        if (!r.some((v) => String(v).trim() !== '')) return;
        const op = String(get(r, 'Operation')).trim().toLowerCase();
        const ent = canonEntity(get(r, 'Entity'));
        if (!op) { sh.ignored++; return; }
        sh.changes++;
        const k = `${ent} · ${op[0].toUpperCase() + op.slice(1)}`; sh.counts[k] = (sh.counts[k] || 0) + 1;
        if (!['create', 'update', 'archive', 'delete'].includes(op)) { bad.push(`row ${rowNo}: Operation "${get(r, 'Operation')}" is not Create, Update or Archive`); return; }
        const idCol = BULK_IDS[ent.toLowerCase()];
        if (op !== 'create' && idCol && col(idCol) >= 0 && !String(get(r, idCol)).trim()) bad.push(`row ${rowNo}: ${ent} ${op} has no ${idCol}`);
        if (op === 'create' && /keyword/i.test(ent) && (!String(get(r, 'Keyword Text')).trim() || !String(get(r, 'Match Type')).trim())) bad.push(`row ${rowNo}: new ${ent} needs Keyword Text and Match Type`);
        if (op === 'create' && /keyword/i.test(ent)) { const kt = String(get(r, 'Keyword Text')).trim(); const max = /negative/i.test(ent) && /phrase/i.test(get(r, 'Match Type')) ? 4 : 10; if (kt.length > 80 || kt.split(/\s+/).length > max) bad.push(`row ${rowNo}: "${kt.slice(0, 60)}" is longer than Amazon accepts (${max} words, 80 characters)`); }
        if (op === 'create' && /^campaign$/i.test(ent) && !String(get(r, 'Campaign Name')).trim()) bad.push(`row ${rowNo}: new Campaign needs a Campaign Name`);
        const bid = get(r, 'Bid');
        if (bid !== '' && bid !== null && (!isFinite(+bid) || +bid < 0.02)) bad.push(`row ${rowNo}: bid "${bid}" is below Amazon's 0.02 minimum`);
        const pct = get(r, 'Percentage');
        if (pct !== '' && pct !== null && (!isFinite(+pct) || +pct < 0 || +pct > 900)) bad.push(`row ${rowNo}: placement percentage "${pct}" must be 0-900`);
        const bud = get(r, 'Daily Budget');
        if (bud !== '' && bud !== null && /^campaign$/i.test(ent) && (!isFinite(+bud) || +bud < 1)) bad.push(`row ${rowNo}: daily budget "${bud}" is below 1`);
      });
      bad.slice(0, 12).forEach((x) => sh.errors.push(x));
      if (bad.length > 12) sh.errors.push(`…and ${bad.length - 12} more rows with problems`);
      if (!sh.changes) sh.warnings.push('No row has an Operation (Create / Update / Archive), so Amazon will change nothing from this sheet.');
      else if (sh.ignored) sh.warnings.push(`${sh.ignored} row${sh.ignored === 1 ? ' has' : 's have'} no Operation and will be skipped (normal for an unedited Amazon download).`);
    });
    res.errors = res.sheets.flatMap((x) => x.errors.map((e) => `${x.name}: ${e}`));
    res.warnings = res.sheets.flatMap((x) => x.warnings.map((e) => `${x.name}: ${e}`));
    if (kind === 'st' || kind === 'sb') {
      res.kind = kind;
      res.errors.unshift(`This is a ${kind === 'st' ? 'Sponsored Products search term' : 'Sponsored Brands'} report, not a bulk file. Amazon's bulk upload rejects it ("Invalid Headers"). Upload the PrimeAMZ_Bulk_… file from the Action Plan instead; this report belongs in Upload Data → Past reports.`);
    } else if (!res.sheets.some((x) => x.changes)) res.kind = 'none';
    res.ok = !res.errors.length && res.sheets.some((x) => x.changes);
    return res;
  }

  /** Words that look like brand names (CamelCase, in campaign names, rarely in searches) for the brand-terms setting. */
  function brandCandidates(model, terms, have) {
    const STOP = new Set('all auto manual exact broad phrase campaign campaigns catch copy test new sp sb sd ads ad group targets target set pack kit mini net balls ball best top selling asins asin category targeting the and for with of ft in cm pcs pc'.split(' '));
    const counts = new Map();
    const names = model.campaigns.map((c) => c.name).concat(model.campaigns.map((c) => c.portfolio || ''));
    names.forEach((n) => String(n).split(/[^A-Za-z0-9]+/).forEach((w) => { if (w.length < 4 || /^\d/.test(w) || STOP.has(w.toLowerCase())) return; const k = w.toLowerCase(); const o = counts.get(k) || { word: k, camel: false, n: 0 }; o.n++; if (/[a-z][A-Z]/.test(w)) o.camel = true; counts.set(k, o); }));
    const termShare = (w) => terms.filter((t) => t.term.includes(w)).length / Math.max(terms.length, 1);
    const haveSq = have.map((h) => h.replace(/[^a-z0-9]/g, ''));
    return [...counts.values()].filter((o) => !haveSq.includes(o.word) && termShare(o.word) < 0.25)
      .sort((a, b) => (b.camel - a.camel) || (b.n - a.n)).slice(0, 6).map((o) => o.word);
  }

  function analyzeSB(sb, sbBulk, { S, T, tOf, aimFor, lossOf, add, accountAov, accountCvr, brandOf, protectedTerms, fits, upCap, downCap, own, kwRows, kwDays, dataDays }) {
    const rows = sb.rows; const days = sb.startDate && sb.endDate ? daysBetween(sb.startDate, sb.endDate) : S.periodDays;
    const zx = () => ({ ntbOrders: 0, ntbSales: 0, dpv: 0, tosW: 0 });
    const addX = (a, x) => { if (x) Object.keys(a).forEach((k) => { a[k] += x[k] || 0; }); return a; };
    const finish = (o) => { derive(o.m); o.ntbPct = o.m.orders ? o.x.ntbOrders / o.m.orders : 0; o.tosIS = o.m.impressions ? o.x.tosW / o.m.impressions : 0; return o; };
    const total = { m: emptyM(), x: zx() }; const camps = new Map(); const kws = new Map(); const terms = new Map();
    const addKw = (r) => {
      const kk = `${r.campaignName}||${r.adGroupName}||${r.targeting.toLowerCase()}||${r.matchType.toLowerCase()}`;
      if (!kws.has(kk)) kws.set(kk, { campaignName: r.campaignName, adGroupName: r.adGroupName, keyword: r.targeting, matchType: r.matchType, targetId: r.targetId || '', rows: [], m: emptyM(), x: zx() });
      const k = kws.get(kk); k.rows.push(r); if (!k.targetId && r.targetId) k.targetId = r.targetId; addM(k.m, r.m); addX(k.x, r.x);
    };
    if (kwRows) kwRows.forEach((r) => { if (r.targeting) addKw(r); }); // keyword stats from the Targeting report
    rows.forEach((r) => {
      addM(total.m, r.m); addX(total.x, r.x);
      if (!camps.has(r.campaignName)) camps.set(r.campaignName, { name: r.campaignName, adGroups: new Set(), m: emptyM(), x: zx() });
      const c = camps.get(r.campaignName); c.adGroups.add(r.adGroupName); addM(c.m, r.m); addX(c.x, r.x);
      if (r.targeting && !kwRows) addKw(r); // the new combined search term report does not say which keyword matched

      if (r.term) {
        const tk = `${r.campaignName}||${r.adGroupName}||${r.term}`;
        if (!terms.has(tk)) terms.set(tk, { campaignName: r.campaignName, adGroupName: r.adGroupName, campaignId: r.campaignId || '', adGroupId: r.adGroupId || '', term: r.term, m: emptyM(), x: zx() });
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
      if (e.keywordId) kwIdx.set('#' + e.keywordId, e); if (e.targetId) kwIdx.set('#' + e.targetId, e);
      if (e.entity === 'Keyword') kwIdx.set(`${lc(e.campaignName)}||${lc(e.keywordText)}||${lc(e.matchType)}`, e);
      else if (e.entity === 'Product Targeting') kwIdx.set(`${lc(e.campaignName)}||${lc(e.expression)}||-`, e);
      else if (e.entity === 'Campaign') { campIdx.set(lc(e.campaignName), e); campIdx.set('#' + e.campaignId, e); }
      else if (e.entity === 'Ad Group') { agIdx.set(`${lc(e.campaignName)}||${lc(e.adGroupName)}`, e); agIdx.set('#' + e.adGroupId, e); }
    });
    const negSet = new Set(ents.filter((e) => /negative/i.test(e.entity)).map((e) => `${e.campaignId}|${lc(e.keywordText)}`));
    const sbAov = total.m.orders >= 2 ? total.m.sales / total.m.orders : accountAov;
    // this round's step toward the target, as for Sponsored Products: from the last 30 days, small campaigns lean on the total
    const lastDay = rows.reduce((a, r) => ((r.endDate || r.date || '') > a ? r.endDate || r.date : a), ''); const nows = new Map();
    const recent = (name) => {
      const mine = name ? rows.filter((r) => r.campaignName === name) : rows; const sum = (l) => l.reduce((a, r) => addM(a, r.m), emptyM());
      const m = sum(lastDay ? mine.filter((r) => (r.endDate || r.date) > addDays(lastDay, -S.planBidDays)) : mine); return m.orders < 5 ? sum(mine) : m;
    };
    const nowOf = (name) => {
      if (nows.has(name)) return nows.get(name); const m = recent(name);
      let a = m.sales ? m.spend / m.sales : m.spend ? Infinity : 0; if (name) { const all = nowOf(''); const few = 3 * sbAov; if (isFinite(all) && all > 0) a = (m.spend + few * all) / (m.sales + few); }
      nows.set(name, a); return a;
    };
    const aimOf = (name) => aimFor(nowOf(name), tOf(name)); const pOf = (name) => String(+(tOf(name) * 100).toFixed(1));
    const cpaOf = (name) => sbAov * aimOf(name); const aimTxt = (name) => (aimOf(name) > tOf(name) + 1e-9 ? `${fmtP(aimOf(name)).replace('.0%', '%')} ACOS (this round's step toward ${pOf(name)}%)` : `${pOf(name)}% ACOS`);
    // same statistics as Sponsored Products: smoothed conversion rate and break-even confidence
    const prior = total.m.clicks >= 40 && total.m.orders ? total.m.orders / total.m.clicks : accountCvr;
    const estCvr = (m) => (m.orders + 15 * prior) / (m.clicks + 15);
    const conf = (m, name) => { if (!m.clicks || !m.spend) return 0; const pBE = Math.min(0.95, (m.spend / m.clicks) / cpaOf(name)); return 1 - poissonCdf(Math.floor(m.orders + 1e-9), m.clicks * pBE); };
    const off = (e) => !!(e && e.state && e.state !== 'enabled'); // paused or archived
    let matched = 0; const recs = [];
    const push = (r) => { const x = add(Object.assign({ sb: true }, r)); recs.push(x); return x; };

    const sbDays = clamp(dataDays || days, 1, Math.max(days, 1)); // days with Sponsored Brands data
    const kd = kwDays || sbDays; // days the keyword history really covers
    keywords.forEach((k) => {
      const e = (k.targetId && kwIdx.get('#' + k.targetId)) || kwIdx.get(`${lc(k.campaignName)}||${lc(k.keyword)}||${lc(k.matchType)}`) || kwIdx.get(`${lc(k.campaignName)}||${lc(k.keyword)}||-`);
      if (e) { matched++; k.bid = e.bid; k.state = e.state; } if (!k.m.spend) return; const cpa = cpaOf(k.campaignName);
      if (e && e.state !== 'enabled') return;
      if (off(e ? campIdx.get('#' + e.campaignId) : campIdx.get(lc(k.campaignName))) || off(e ? agIdx.get('#' + e.adGroupId) : agIdx.get(`${lc(k.campaignName)}||${lc(k.adGroupName)}`))) return;
      // own dates and waiting time per keyword, as for Sponsored Products
      const cur = e && e.bid; let ev = null; let key = '';
      if (own && cur) {
        key = own.keyOf('sbBid', e.campaignId, e.adGroupId, k.keyword, 'Bid', e.keywordId || e.targetId); const line = own.lineOf(key, cur);
        if (own.tooNew(line, k.rows, own.fresh, own.days, {}, { category: 'sbBid', campaignName: k.campaignName, adGroupName: k.adGroupName, target: k.keyword, targetType: `SB keyword (${k.matchType.toLowerCase()})` })) return;
        ev = own.evidence(k.rows, line, cur, own.start, own.end, own.days);
      }
      const m = ev ? ev.m : k.m; const long = ev ? ev.all.m : m;
      let f = null; let reason = ''; let pr = 'medium'; let impact = { type: 'neutral', value: 0 }; let pause = false;
      const tos = k.tosIS ? ` Top-of-search impression share is ${fmtP(k.tosIS)}.` : '';
      if (long.orders === 0 && long.clicks >= Math.max(20, S.negMinClicks) && long.spend >= cpa * 3 && conf(long, k.campaignName) >= 0.95) {
        pause = true; reason = `${cnt(long.clicks)} clicks and ${fmt$(long.spend)} spent with 0 orders over ${ev ? ev.allDays : kd} days (${(long.spend / cpa).toFixed(1)}x the cost of one sale at target). 95%+ likely it converts below break-even.`; pr = 'high'; impact = { type: 'savings', value: long.spend * 14 / (ev ? ev.allDays : kd) };
      } else if (m.clicks >= 5 || m.spend >= cpa * 0.5) {
        const aov = m.orders >= 2 ? m.sales / m.orders : sbAov;
        const cvr = estCvr(m); const goal = tOf(k.campaignName); let worth = aov * cvr * goal; const at = (w) => (m.cpc ? w / m.cpc : 1) * (ev ? ev.setting / cur : 1);
        let raw = at(worth); const gap = Math.abs(raw - 1); if (raw < 1 && aimOf(k.campaignName) > goal) { worth = aov * cvr * aimOf(k.campaignName); raw = Math.min(1, at(worth)); } // cuts go to the step, raises need the target; both against the bid in force when those clicks came in
        const isBrand = !!brandOf(k.keyword.replace(/\+/g, ' '));
        const down = isBrand ? Math.min(10, downCap) : downCap;
        const g = clamp(raw, 1 - down / 100, 1 + upCap / 100);
        const now = ev && own.lately(k.rows, own.end); const worse = now && (aboveTarget(now.m, goal) || !now.m.sales) && 1 - poissonCdf(Math.floor(now.m.orders + 1e-9), now.m.spend / (sbAov * goal)) >= 0.6;
        if (!(g > 1 && (aboveTarget(m, goal) || worse)) && Math.abs(g - 1) >= 0.08 && (!ev || gap >= own.chance(m.orders + 15 * prior))) {
          f = g;
          const basis = `${cnt(m.clicks)} clicks, ${cnt(m.orders)} orders${m.sales ? `, ${fmtP(m.acos)} ACOS` : ''}${k.ntbPct ? `, ${fmtP(k.ntbPct)} new-to-brand` : ''} ${ev ? `(${ev.label})` : `over ${kd} days`}. A click is worth about ${fmt$(worth)} at ${g < 1 ? aimTxt(k.campaignName) : pOf(k.campaignName) + '% ACOS'}, you pay ${fmt$(m.cpc)}.`;
          if (g > 1) { reason = `Under-bid: ${basis}${tos} Raise the bid to win more of this traffic.`; pr = m.orders >= 2 ? 'high' : 'medium'; impact = { type: 'growth', value: m.sales * (g - 1) * 14 / (ev ? ev.days : kd) }; }
          else { reason = `Over-paying: ${basis} Lower the bid toward that value.`; pr = m.spend >= cpa * 2 ? 'high' : 'medium'; impact = { type: 'savings', value: m.spend * (1 - g) * 14 / (ev ? ev.days : kd) }; }
          if (Math.abs(raw - 1) > Math.abs(g - 1) + 0.01) reason += ` Capped at ${g > 1 ? '+' + upCap : '-' + down}% this cycle${isBrand && g < 1 ? ' (brand keyword: cut gently to keep defending your brand)' : ''}.`;
        }
      }
      let back = null;
      if (own && cur && !pause && (f === null || f < 1)) back = own.revive(k.rows, own.end, own.days, cur, own.aimBack(k.campaignName, rows.filter((r) => r.campaignName === k.campaignName), lastDay, own.days, aimOf(k.campaignName), tOf(k.campaignName), true), sbAov);
      if (back && !back.nb) back = f = null;
      if (back) {
        const { now, old } = back; f = back.nb / cur; pr = 'high'; impact = { type: 'growth', value: (old.m.sales / old.n - now.m.sales / now.n) * 7 };
        reason = stoppedText(old, now, cur);
      }
      if (f === null && !pause) return;
      const base = { category: pause ? 'sbPause' : 'sbBid', priority: pr, campaignName: k.campaignName, adGroupName: k.adGroupName, target: k.keyword, targetType: `SB keyword (${k.matchType.toLowerCase()})`, reason, impact, m: pause ? long : m, kw: k, restore: !!back, cut: pause ? long.spend / (ev ? ev.allDays : kd) : f < 1 ? lossOf(m.spend / (ev ? ev.days : kd), 1, f) : 0 };
      if (e) {
        if (pause) push(Object.assign(base, { campaignId: e.campaignId, adGroupId: e.adGroupId, entityRef: e, current: 'enabled', proposed: 'paused', unit: '', field: 'State', action: 'Pause SB keyword' }));
        else {
          if (!cur) return;
          const nb = r2(clamp(cur * f, Math.min(S.minBid, cur), Math.max(S.maxBid, cur))); if (Math.abs(nb - cur) < Math.min(0.02, cur * 0.1)) return;
          const failed = own ? own.failedBefore(key, cur, nb) : ''; if (failed) { base.reason += failed; base.priority = 'low'; }
          push(Object.assign(base, { campaignId: e.campaignId, adGroupId: e.adGroupId, entityRef: e, current: r2(cur), proposed: nb, unit: '$', field: 'Bid', action: back ? 'Restore SB bid' : nb > cur ? 'Increase SB bid' : 'Decrease SB bid' }));
        }
      } else {
        const chg = pause ? 'Pause' : `${f > 1 ? '+' : '−'}${Math.round(Math.abs(f - 1) * 100)}% bid`;
        push(Object.assign(base, { current: null, proposed: chg, unit: '', field: pause ? 'State' : 'Bid', infoOnly: true, selected: false,
          action: pause ? 'Pause SB keyword (manual)' : `${f > 1 ? 'Raise' : 'Lower'} SB bid (manual)`,
          reason: reason + ' Apply this in Amazon Ads: the keyword is not in the bulk file\'s Sponsored Brands sheet.' }));
      }
    });

    // SB search terms: negatives for spend with no orders (only when a search term report was uploaded)
    // same plural rule as Sponsored Products: never block a search whose twin sells or that the campaign bids on
    const sellers = new Set(termList.filter((t) => t.m.orders > 0).map((t) => `${t.campaignName}|${singular(t.term)}`));
    const sbOwn = new Set(ents.filter((e) => e.entity === 'Keyword' && e.state === 'enabled').map((e) => `${e.campaignId}|${singular(e.keywordText)}`));
    const sbOwnNames = new Set(keywords.map((k) => `${k.campaignName}|${singular(k.keyword)}`));
    termList.forEach((t) => {
      const m = t.m; if (m.orders > 0 || m.clicks < S.negMinClicks) return;
      const cf = conf(m, t.campaignName); if (cf < S.negConfidence / 100 || !fits(t.term, 10)) return;
      if (sellers.has(`${t.campaignName}|${singular(t.term)}`) || sbOwnNames.has(`${t.campaignName}|${singular(t.term)}`)) return;
      const brand = brandOf(t.term);
      if (brand) { protectedTerms.push({ term: t.term, campaignName: t.campaignName, brand, m, sb: true }); return; }
      // by ID first (new report), then by name
      const c = (t.campaignId && campIdx.get('#' + t.campaignId)) || campIdx.get(lc(t.campaignName)); const g = (t.adGroupId && agIdx.get('#' + t.adGroupId)) || agIdx.get(`${lc(t.campaignName)}||${lc(t.adGroupName)}`);
      if (off(c) || off(g)) return;
      if (c && (negSet.has(`${c.campaignId}|${t.term}`) || sbOwn.has(`${c.campaignId}|${singular(t.term)}`))) return;
      const base = { category: 'sbNegative', priority: cf >= 0.9 ? 'high' : 'medium', campaignName: t.campaignName, adGroupName: t.adGroupName, target: t.term, targetType: 'SB negative exact', m,
        reason: `${cnt(m.clicks)} clicks and ${fmt$(m.spend)} spent with no orders in Sponsored Brands; ${Math.round(cf * 100)}% likely it converts below break-even for ${aimTxt(t.campaignName)}.`, impact: { type: 'savings', value: m.spend * 14 / sbDays }, cut: m.spend / sbDays };
      if (c) push(Object.assign(base, { campaignId: c.campaignId, adGroupId: g ? g.adGroupId : '', sbSheet: c.sheet, current: null, proposed: 'Negative Exact', unit: '', field: 'Match Type', action: 'Add SB negative exact keyword' }));
      else push(Object.assign(base, { current: null, proposed: 'Negative Exact', unit: '', field: 'Match Type', infoOnly: true, selected: false, action: 'Add SB negative (manual)', reason: base.reason + ' Add it in Amazon Ads: the campaign is not in the bulk file\'s Sponsored Brands sheet.' }));
    });

    // SB searches that sell and are not an Exact keyword yet: add them to the ad group they sold in. A new SB campaign
    // needs a logo, headline and landing page, so nothing is created around them.
    const sbKws = ents.filter((e) => e.entity === 'Keyword' && e.state !== 'archived');
    termList.forEach((t) => {
      const m = t.m; const goal = tOf(t.campaignName); if (m.orders < S.harvestMinOrders || m.acos > goal * S.harvestMaxAcosMultiple || isAsin(t.term) || !fits(t.term, 10)) return;
      const c = (t.campaignId && campIdx.get('#' + t.campaignId)) || campIdx.get(lc(t.campaignName)); if (!c || off(c)) return;
      const mine = sbKws.filter((k) => k.campaignId === c.campaignId); const groups = [...new Set(mine.map((k) => k.adGroupId))];
      const g = (t.adGroupId && agIdx.get('#' + t.adGroupId)) || agIdx.get(`${lc(t.campaignName)}||${lc(t.adGroupName)}`); const gid = g ? g.adGroupId : groups.length === 1 ? groups[0] : null;
      const like = mine.find((k) => k.adGroupId === gid); if (!like || off(g) || mine.length >= 100) return; // only where keywords already run: product targets can't share an ad group with them
      if (mine.some((k) => /exact/i.test(k.matchType) && kwText(lc(k.keywordText)) === kwText(t.term))) return;
      const ideal = m.sales / m.orders * estCvr(m) * aimOf(t.campaignName); const bid = r2(clamp(Math.min(ideal, m.acos > goal ? m.cpc : m.cpc * 1.3), Math.max(0.1, S.minBid), S.maxBid));
      push({ category: 'sbKeyword', priority: 'medium', campaignName: t.campaignName, adGroupName: t.adGroupName, campaignId: c.campaignId, adGroupId: gid, sbSheet: like.sheet, target: t.term, targetType: 'SB exact keyword', current: null, proposed: bid, unit: '$', field: 'Bid', action: 'Add as SB Exact keyword',
        reason: `${cnt(m.orders)} orders, ${fmt$(m.sales)} sales at ${fmtP(m.acos)} ACOS in Sponsored Brands, but it is no keyword of its own yet. As an Exact keyword in the same ad group it gets its own bid.`, impact: { type: 'growth', value: m.sales * 14 / sbDays * 0.25 }, m });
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

    // the same shape as Sponsored Products, so both share the pages
    const bulkCamps = new Map(ents.filter((e) => e.entity === 'Campaign').map((e) => [e.campaignId, e]));
    campaigns.forEach((c) => {
      const e = campIdx.get(lc(c.name)); const b = e && bulkCamps.get(e.campaignId); const raw = (b && b.raw) || {}; const budget = num(raw.Budget);
      Object.assign(c, { sb: true, id: e ? e.campaignId : '', state: b ? b.state : '', budget: /lifetime/i.test(raw['Budget Type']) ? 0 : budget, avgDaily: c.m.spend / sbDays, target: tOf(c.name), recCount: recs.filter((r) => r.campaignName === c.name).length }); c.util = c.budget ? c.avgDaily / c.budget : 0;
    });
    termList.forEach((t) => Object.assign(t, { sb: true, targetings: [], isAsin: isAsin(t.term), tag: termTag(t.m, tOf(t.campaignName), sbAov * tOf(t.campaignName), S.negMinClicks) }));

    return { aimOf, recent, dataDays: sbDays, daily: dailySeries(rows), total: total.m, ntbOrders: total.x.ntbOrders, ntbSales: total.x.ntbSales, ntbPct: total.ntbPct, tosIS: total.tosIS, dpv: total.x.dpv,
      campaigns, keywords, terms: termList, hasTerms: termList.length > 0, days, start: sb.startDate, end: sb.endDate, matched, bulkEntities: ents.length,
      recCount: recs.length, insights, scaled: rows.some((r) => r.scaled) };
  }

  /** The campaign that earns most above its target. A few orders at a tiny ACOS don't make a top performer. */
  function topCampaign(campaigns, T) {
    const t = (c) => c.target || T; const worth = (c) => c.m.sales * t(c) - c.m.spend;
    return campaigns.filter((c) => c.m.orders >= 3 && c.m.acos <= t(c)).sort((x, y) => worth(y) - worth(x))[0] || null;
  }
  function buildInsights({ account, total, T, S, campaigns, wastedSpend, stTotal, termsTagged, products, recs, manualShare, days }) {
    const out = [];
    const a = account.acos; // Sponsored Products and Sponsored Brands together
    out.push({ kind: a <= T ? 'good' : (a <= T * 1.4 ? 'warning' : 'critical'), title: `Account ACOS ${fmtP(a)} against a ${S.targetAcos}% target`,
      text: `${fmt$(account.spend)} ad spend produced ${fmt$(account.sales)} in sales (${account.roas.toFixed(2)}x ROAS) over ${days} days.` });
    const planned = (c, f) => recs.filter((r) => r.campaignName === c.name && r.selected && f(r)).length; const isBid = (r) => r.category === 'bid' && r.field === 'Bid'; const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    const best = topCampaign(campaigns, T);
    if (best) { const up = planned(best, (r) => isBid(r) && r.proposed > r.current); const bud = planned(best, (r) => r.category === 'budget' && r.proposed > r.current);
      out.push({ kind: 'good', title: `Top performer: ${best.name}`, text: `${fmtP(best.m.acos)} ACOS, ${cnt(best.m.orders)} orders, ${fmt$(best.m.sales)} in sales.${up || bud ? ` The plan gives it ${[up && plural(up, 'higher bid'), bud && 'more budget'].filter(Boolean).join(' and ')}.` : ''}` }); }
    const excess = (c) => c.m.spend - c.m.sales * T;
    const worst = campaigns.filter((c) => c.m.spend > 0).sort((x, y) => excess(y) - excess(x))[0];
    if (worst && worst.m.acos > T * 1.3 && excess(worst) > 0) out.push({ kind: 'critical', title: `Biggest drag: ${worst.name}`, text: `${fmt$(worst.m.spend)} spend at ${fmtP(worst.m.acos)} ACOS.${(() => { const d = planned(worst, (r) => (isBid(r) && r.proposed < r.current) || r.proposed === 'paused'); const n = planned(worst, (r) => r.category === 'negative' && !r.isolation); return d || n ? ` The plan has ${[d && plural(d, 'bid cut'), n && plural(n, 'negative')].filter(Boolean).join(' and ')} for it.` : ''; })()}` });
    if (stTotal.spend > 0) out.push({ kind: wastedSpend / stTotal.spend > 0.6 ? 'warning' : 'info', title: `${fmtP(wastedSpend / stTotal.spend)} of search-term spend had no orders`,
      text: `${fmt$(wastedSpend)} went to ${termsTagged.filter((t) => t.m.orders === 0).length.toLocaleString('en-US')} search terms with no orders. Most have too few clicks to judge yet.${(() => { const n = recs.filter((r) => r.category === 'negative' && !r.isolation && r.selected).length; return n ? ` ${n} ${n === 1 ? 'is' : 'are'} in the plan as negative${n === 1 ? '' : 's'}.` : ''; })()}` });
    if (manualShare === 0) out.push({ kind: 'warning', title: 'All campaigns are Auto-targeted', text: `There are no manual Exact campaigns. ${recs.filter((r) => r.category === 'harvest' && r.selected).length} proven search terms are ready to move into new manual campaigns.` });
    const loss = products.filter((p) => p.m.orders > 0 && p.m.acos > T * 2).sort((x, y) => excess(y) - excess(x)); // the most expensive first
    loss.forEach((p) => out.push({ kind: 'critical', title: `${p.sku} is unprofitable to advertise at current CPCs`, text: `Average order value ${fmt$(p.m.aov)} and ${fmtP(p.m.cvr)} conversion rate mean a click is worth at most ${fmt$(p.breakEvenCpc)} at a ${S.targetAcos}% ACOS. It is paying ${fmt$(p.m.cpc)}.` }));
    const capped = campaigns.filter((c) => c.util >= S.budgetCapUtil / 100);
    if (capped.length) out.push({ kind: 'info', title: `${capped.length} campaign${capped.length > 1 ? 's' : ''} running out of budget`, text: capped.map((c) => `${c.name} (${fmtP(c.util)})`).join(', ') });
    return out;
  }

  // ---------------------------------------------------------------- bulk output
  const STANDARD_HEADERS = ['Product', 'Entity', 'Operation', 'Campaign ID', 'Ad Group ID', 'Portfolio ID', 'Ad ID', 'Keyword ID', 'Product Targeting ID', 'Campaign Name', 'Ad Group Name', 'Campaign Name (Informational only)', 'Ad Group Name (Informational only)', 'Portfolio Name (Informational only)', 'Start Date', 'End Date', 'Targeting Type', 'State', 'Campaign State (Informational only)', 'Ad Group State (Informational only)', 'Daily Budget', 'SKU', 'ASIN (Informational only)', 'Eligibility Status (Informational only)', 'Reason for Ineligibility (Informational only)', 'Ad Group Default Bid', 'Ad Group Default Bid (Informational only)', 'Bid', 'Keyword Text', 'Native Language Keyword', 'Native Language Locale', 'Match Type', 'Bidding Strategy', 'Placement', 'Percentage', 'Product Targeting Expression', 'Resolved Product Targeting Expression (Informational only)', 'Audience ID', 'Shopper Cohort Percentage', 'Shopper Cohort Type', 'Segment Name (Informational only)', 'Sites', 'Off-Amazon ad serving', 'Video Asset ID', 'Video Headline', 'Video Description', 'Video Optimized Text', 'Impressions', 'Clicks', 'Click-through Rate', 'Spend', 'Sales', 'Orders', 'Units', 'Conversion Rate', 'ACOS', 'CPC', 'ROAS'];
  const METRIC_COLS = /^(impressions|clicks|click-through rate|spend|sales|orders|units|conversion rate|acos|cpc|roas)$/i;

  // ---------------------------------------------------------------- new campaigns
  // A spec is one thing to create: { name, campaignId ('' = new campaign), targeting: manual | auto, budget, strategy: down | updown | fixed, portfolioId,
  //   groups: [{ adGroupId ('' = new ad group), name, bid, products: [{sku, asin}], items: [{text, match, bid, expression}], negatives: [text] }], pause: [{kind: target | ad, id, text}] }
  const asinOf = (x) => { const t = String(x.expression || x.text || '').trim(); const m = t.match(/^asin(?:-expanded)?="?([a-z0-9]{10})"?$/i); return m ? m[1].toUpperCase() : isAsin(t.toLowerCase()) ? t.toUpperCase() : ''; };
  const isTarget = (x) => !!x.expression || !!asinOf(x);
  /** Ad groups as Amazon wants them: keywords and product targets never share one. */
  function specGroups(spec) {
    const out = [];
    (spec.groups || []).forEach((g) => {
      const kw = (g.items || []).filter((x) => !isTarget(x)); const tg = (g.items || []).filter(isTarget);
      if (g.adGroupId || !kw.length || !tg.length) { out.push(g); return; }
      out.push(Object.assign({}, g, { items: kw })); out.push(Object.assign({}, g, { name: `${g.name} | ASIN`.slice(0, 255), items: tg }));
    });
    return out;
  }
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  function specText(spec) {
    const gs = specGroups(spec); const n = (f) => gs.reduce((a, g) => a + (g[f] || []).length, 0); const kw = gs.reduce((a, g) => a + (g.items || []).filter((x) => !isTarget(x)).length, 0); const tg = n('items') - kw; const fresh = gs.filter((g) => !g.adGroupId).length;
    const ps = new Set(gs.flatMap((g) => (g.products || []).map((x) => x.sku || x.asin))).size;
    return [fresh && plural(fresh, 'ad group'), ps && plural(ps, 'product'), kw && plural(kw, 'keyword'), tg && plural(tg, 'product target'), n('negatives') && plural(n('negatives'), 'negative')].filter(Boolean).join(', ');
  }
  /** The plan row of a spec. New campaigns carry their daily budget as the value that can be edited. */
  function createBase(spec) {
    const inOld = !!spec.campaignId; const newGroup = (spec.groups || []).some((g) => !g.adGroupId); const has = (f) => (spec.groups || []).some((g) => (g[f] || []).length);
    const what = !inOld ? 'New campaign' : newGroup ? 'New ad group' : has('products') && !has('items') ? 'Products' : 'Keywords';
    return { category: 'create', campaignName: spec.name, campaignId: spec.campaignId || '', adGroupName: '', target: spec.name, targetType: what, current: null,
      proposed: inOld ? specText(spec) : +spec.budget, unit: inOld ? '' : '$', field: inOld ? 'Items' : 'Daily Budget',
      action: !inOld ? `Create ${/auto/i.test(spec.targeting) ? 'Auto' : 'manual'} campaign` : newGroup ? 'Create ad group' : has('products') && !has('items') ? 'Add products' : 'Add keywords', spec };
  }
  /** What Amazon would reject, in plain words. others = names of campaigns created in the same file. */
  function checkSpec(spec, model, others = []) {
    const out = []; const say = (m) => { if (!out.includes(m)) out.push(m); }; const name = String(spec.name || '').trim(); const auto = /auto/i.test(spec.targeting); const old = spec.campaignId ? model.campaigns.find((c) => c.id === spec.campaignId) : null;
    const badName = (x) => /[^\p{L}\p{M}\p{N}\s\-$"'&()*+,./:;=?@\\[\]_`~{}|]/u.test(x);
    if (!spec.campaignId) {
      if (!name) say('Give the campaign a name.'); else if (name.length > 128) say('The campaign name can have at most 128 characters.'); else if (badName(name)) say('The campaign name has a character Amazon does not accept (for example % # ! < >).');
      if (name && (model.campaigns.some((c) => nk(c.name) === nk(name)) || others.some((x) => nk(x) === nk(name)))) say('A campaign with this name already exists. Amazon needs a new name.');
      if (!(+spec.budget >= 1)) say('The daily budget must be at least 1.');
    } else if (!old) say('This campaign is not in the bulk file.');
    const groups = spec.groups || []; if (!groups.length) say('Add an ad group.'); const seen = new Set();
    groups.forEach((g) => {
      const ag = g.adGroupId ? model.adGroups.get(g.adGroupId) : null; const items = g.items || []; const products = g.products || [];
      if (!g.adGroupId) {
        const n = String(g.name || '').trim(); if (!n) say('Give the ad group a name.'); else if (n.length > 255 || badName(n)) say('The ad group name is too long or has a character Amazon does not accept.');
        if (seen.has(nk(n)) || (old && old.adGroups.some((x) => nk(x.name) === nk(n)))) say(`This campaign already has an ad group "${n}".`); seen.add(nk(n));
        if (!products.length) say('Pick at least one product.');
        if (!auto && !items.length) say('Add at least one keyword or ASIN.');
      } else if (!products.length && !items.length && !(g.negatives || []).length) say('Pick a product or add a keyword.');
      if (auto && items.length) { say('An Auto campaign finds its searches itself: it takes no keywords.'); return; }
      if (auto || items.some((x) => !(+x.bid > 0))) { if (!(+g.bid >= 0.02) && !(g.adGroupId && !items.length)) say('Set a bid of at least 0.02.'); }
      if (items.some((x) => x.bid && !(+x.bid >= 0.02 && +x.bid <= 1000))) say('Bids must be between 0.02 and 1,000.');
      const have = ag ? model.targets.filter((t) => t.adGroupId === ag.id && t.state !== 'archived') : [];
      if (have.length && items.length) { const kw = have.some((t) => t.kind === 'keyword'); if (items.some((x) => isTarget(x) === kw)) say(kw ? 'This ad group has keywords: ASINs need an ad group of their own.' : 'This ad group has product targets: keywords need an ad group of their own.'); }
      if (ag && items.length && items.some(isTarget) && items.some((x) => !isTarget(x))) say('Keywords and ASINs can\'t share an ad group: add them one after the other.');
      const dup = new Set();
      items.forEach((x) => {
        const t = isTarget(x) ? asinOf(x) || x.expression : kwText(x.text); const k = `${nk(t)}|${isTarget(x) ? '' : nk(x.match)}`; if (!t) { say(`"${x.text}" is not a keyword.`); return; }
        if (!isTarget(x) && (t.length > 80 || t.split(/\s+/).length > 10)) say(`"${t.slice(0, 40)}…" is too long: at most 10 words and 80 characters.`);
        if (dup.has(k)) say(`"${t}" is in the list twice.`); dup.add(k);
        if (have.some((y) => (isTarget(x) ? y.kind !== 'keyword' && (asinOf({ expression: y.expression }) || y.expression) === t : y.kind === 'keyword' && nk(y.keywordText) === nk(t) && nk(y.matchType) === nk(x.match)))) say(`"${t}" is already in this ad group.`);
      });
      (g.negatives || []).forEach((x) => { const t = kwText(x); if (!t || t.length > 80 || t.split(/\s+/).length > 10) say(`"${String(x).slice(0, 40)}" can't be a negative: at most 10 words and 80 characters.`); });
      if (ag) products.forEach((x) => { if (ag.ads.some((a) => a.state !== 'archived' && (x.sku ? a.sku === x.sku : a.asin === x.asin))) say(`${x.sku || x.asin} is already in this ad group.`); });
    });
    return out;
  }

  const HARVEST_SUFFIX = 'Exact | PAMZ';
  const isHarvestCampaign = (name) => /\| exact \| pamz( \d+)?$/i.test(String(name || '').trim());
  /**
   * Where a source campaign's harvests go. Campaign names must be unique in Amazon, so a live campaign from an
   * earlier harvest is used again; if the name belongs to a paused or archived one, the new one gets a number.
   */
  function harvestHome(model, sourceName, suffix) {
    const base = isHarvestCampaign(sourceName) ? sourceName : `${sourceName} | ${suffix}`.slice(0, 128);
    const byN = new Map(); model.campaigns.forEach((c) => { const k = nk(c.name); if (!byN.has(k) || c.state === 'enabled') byN.set(k, c); });
    for (let i = 1; ; i++) {
      const name = i === 1 ? base : `${base.slice(0, 124)} ${i}`; const c = byN.get(nk(name));
      if (!c) return { name, campaign: null };
      if (c.state === 'enabled') return { name, campaign: c };
    }
  }

  /**
   * Build bulk rows (array of objects keyed by header) from selected recommendations.
   * opts: {date: 'YYYYMMDD', namingSuffix}
   */
  function buildBulkRows(result, selectedRecs, opts = {}) {
    const fileHeaders = result._headers && result._headers.length ? result._headers : STANDARD_HEADERS;
    // Rows are built with the standard column names ("Campaign Name"); files that spell them
    // differently ("Campaign name", as in the CA template) get their own spelling back on output.
    const stdByKey = new Map(STANDARD_HEADERS.map((h) => [normKey(h), h]));
    const toStd = (h) => stdByKey.get(normKey(h)) || h;
    const headers = fileHeaders.map(toStd);
    const S = result.settings;
    const has = (h) => headers.includes(h);
    const blank = () => { const o = {}; headers.forEach((h) => { o[h] = ''; }); o.Product = 'Sponsored Products'; return o; };
    const fromRaw = (e) => { const o = {}; fileHeaders.forEach((fh, j) => { const h = headers[j]; o[h] = METRIC_COLS.test(h.trim()) ? '' : (e.raw[fh] === undefined ? '' : e.raw[fh]); }); o.Product = o.Product || 'Sponsored Products'; o.Operation = V.update; if (o.Placement) o.Placement = placementValue(o.Placement); return o; };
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
      downOnly: pick('SponsoredProductsCreateCampaignBidding_strategys', 'Dynamic bids - down only', 'Dynamic bids - down only'),
    };
    const ent = (name) => pick('SponsoredProductsEntityNames', name, name);
    const placementValue = (v) => pick('SponsoredProductsUpdateBiddingAdjustmentPlacements', String(v).replace(/^placement\s*/i, 'placement '), v);
    const suffix = opts.namingSuffix || HARVEST_SUFFIX;

    // Harvest → one manual campaign per source campaign, one ad group per source ad group. An ad group can
    // hold keywords or product targets, not both, so harvested ASINs get their own ad group.
    const harvest = selectedRecs.filter((r) => r.category === 'harvest');
    const groups = new Map();
    harvest.forEach((r) => { const k = `${r.adGroupId}|${isAsin(r.target) ? 'asin' : 'kw'}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
    const portfolioOf = (id) => { const c = result._model.campaigns.find((x) => x.id === id); return (c && c.row && c.row.portfolioId) || ''; };
    const homes = new Map(); let nC = 0; let nG = 0; const written = new Set();
    // products paused in the same upload don't come along; the budget of a new campaign holds the searches that move in
    const pausedIn = new Set(selectedRecs.filter((r) => r.category === 'productAd' && r.proposed === 'paused' && r.entityRef).map((r) => `${r.adGroupId}|${r.entityRef.sku || r.entityRef.asin}`));
    const adsFrom = (r) => { const l = r.sourceSkus || []; const on = l.filter((x) => !pausedIn.has(`${r.adGroupId}|${x.sku || x.asin}`)); return on.length ? on : l; };
    const costOf = (name) => harvest.filter((r) => nk(r.campaignName) === nk(name)).reduce((a, r) => a + (r.perDay || 0), 0);
    groups.forEach((list) => {
      const src = list[0]; const asin = isAsin(src.target); const hk = nk(src.campaignName);
      if (!homes.has(hk)) {
        const h = harvestHome(result._model, src.campaignName, suffix); homes.set(hk, h);
        if (h.campaign) h.id = h.campaign.id;
        else {
          h.id = `PAMZ-C${++nC}-${today}`;
          const c = blank(); Object.assign(c, { Entity: ent('Campaign'), Operation: V.create, 'Campaign ID': h.id, 'Campaign Name': h.name, 'Portfolio ID': portfolioOf(src.campaignId), 'Start Date': today, 'Targeting Type': V.manual, State: 'enabled', 'Daily Budget': Math.max(S.harvestBudget, Math.ceil(costOf(src.campaignName) * 1.2)), 'Bidding Strategy': V.downOnly }); rows.push(c);
        }
      }
      const home = homes.get(hk);
      const agName = isHarvestCampaign(src.campaignName) ? src.adGroupName : `${src.adGroupName} | ${asin ? 'ASIN' : 'Exact'}`.slice(0, 255);
      const holds = (g) => result._model.targets.filter((t) => t.adGroupId === g.id && t.state !== 'archived');
      const fits = (g) => g.state === 'enabled' && holds(g).every((t) => (t.kind === 'keyword') !== asin);
      const old = home.campaign ? home.campaign.adGroups.find((g) => nk(g.name) === nk(agName) && fits(g)) : null;
      let agid = old ? old.id : '';
      if (!old) {
        agid = `PAMZ-AG${++nG}-${today}`;
        const taken = home.campaign && home.campaign.adGroups.some((g) => nk(g.name) === nk(agName));
        const avgBid = r2(list.reduce((x, r) => x + num(r.proposed), 0) / list.length);
        const g = blank(); Object.assign(g, { Entity: ent('Ad Group'), Operation: V.create, 'Campaign ID': home.id, 'Ad Group ID': agid, 'Ad Group Name': taken ? `${agName.slice(0, 240)} ${today}` : agName, State: 'enabled', 'Ad Group Default Bid': avgBid }); rows.push(g);
      }
      if (!old || !old.ads.some((a) => a.state === 'enabled')) adsFrom(src).forEach((x) => { const a = blank(); Object.assign(a, { Entity: ent('Product Ad'), Operation: V.create, 'Campaign ID': home.id, 'Ad Group ID': agid, State: 'enabled', SKU: x.sku }); if (!x.sku && has('ASIN')) a.ASIN = x.asin; rows.push(a); });
      list.forEach((r) => {
        const wk = `${agid}|${nk(r.target)}`; if (written.has(wk)) return; written.add(wk);
        const k = blank();
        if (asin) Object.assign(k, { Entity: ent('Product Targeting'), Operation: V.create, 'Campaign ID': home.id, 'Ad Group ID': agid, State: 'enabled', Bid: num(r.proposed), 'Product Targeting Expression': `asin="${r.target.toUpperCase()}"` });
        else Object.assign(k, { Entity: ent('Keyword'), Operation: V.create, 'Campaign ID': home.id, 'Ad Group ID': agid, State: 'enabled', Bid: num(r.proposed), 'Keyword Text': kwText(r.target), 'Match Type': V.exact });
        rows.push(k);
      });
    });

    // New campaigns, ad groups, products and keywords from the plan's own suggestions and the ones people add
    const only = new Map(); // update row -> the field it changes
    const match = { exact: V.exact, phrase: pick('SponsoredProductsCreateKeywordMatch_types', 'phrase', 'Phrase'), broad: pick('SponsoredProductsCreateKeywordMatch_types', 'broad', 'Broad') };
    const strategies = { down: V.downOnly, updown: pick('SponsoredProductsCreateCampaignBidding_strategys', 'Dynamic bids - up and down', 'Dynamic bids - up and down'), fixed: pick('SponsoredProductsCreateCampaignBidding_strategys', 'Fixed bid', 'Fixed bid') };
    selectedRecs.filter((r) => r.category === 'create' && r.spec).forEach((r) => {
      const sp = r.spec; const auto = /auto/i.test(sp.targeting); let cid = sp.campaignId; const old = cid ? result._model.campaigns.find((c) => c.id === cid) : null;
      if (!cid) {
        cid = `PAMZ-C${++nC}-${today}`; const c = blank();
        Object.assign(c, { Entity: ent('Campaign'), Operation: V.create, 'Campaign ID': cid, 'Campaign Name': String(sp.name).trim(), 'Portfolio ID': sp.portfolioId || '', 'Start Date': today, 'Targeting Type': auto ? pick('SponsoredProductsCreateCampaignTargeting_types', 'auto', 'Auto') : V.manual, State: 'enabled', 'Daily Budget': num(r.proposed) || +sp.budget, 'Bidding Strategy': strategies[sp.strategy] || V.downOnly }); rows.push(c);
      }
      const names = new Set(old ? old.adGroups.map((g) => nk(g.name)) : []);
      specGroups(sp).forEach((g) => {
        let gid = g.adGroupId; const items = g.items || []; const ids = { 'Campaign ID': cid };
        if (!gid) {
          gid = `PAMZ-AG${++nG}-${today}`; let name = String(g.name).trim(); for (let i = 2; names.has(nk(name)); i++) name = `${String(g.name).trim().slice(0, 250)} ${i}`; names.add(nk(name));
          const bids = items.map((x) => +x.bid).filter((x) => x > 0); const o = blank();
          Object.assign(o, ids, { Entity: ent('Ad Group'), Operation: V.create, 'Ad Group ID': gid, 'Ad Group Name': name, State: 'enabled', 'Ad Group Default Bid': r2(+g.bid || bids.reduce((a, x) => a + x, 0) / Math.max(1, bids.length)) }); rows.push(o);
        }
        ids['Ad Group ID'] = gid;
        (g.products || []).forEach((x) => { const a = blank(); Object.assign(a, ids, { Entity: ent('Product Ad'), Operation: V.create, State: 'enabled', SKU: x.sku }); if (!x.sku && has('ASIN')) a.ASIN = x.asin; rows.push(a); });
        items.forEach((x) => {
          const o = blank(); const bid = r2(+x.bid || +g.bid);
          if (isTarget(x)) Object.assign(o, ids, { Entity: ent('Product Targeting'), Operation: V.create, State: 'enabled', Bid: bid, 'Product Targeting Expression': x.expression || `asin="${asinOf(x)}"` });
          else Object.assign(o, ids, { Entity: ent('Keyword'), Operation: V.create, State: 'enabled', Bid: bid, 'Keyword Text': kwText(x.text), 'Match Type': match[String(x.match || 'exact').toLowerCase()] || V.exact });
          rows.push(o);
        });
        (g.negatives || []).forEach((x) => { const o = blank(); Object.assign(o, ids, { Entity: ent('Negative Keyword'), Operation: V.create, State: 'enabled', 'Keyword Text': kwText(x), 'Match Type': V.negExact }); rows.push(o); });
      });
      // what moved out is paused where it was
      (sp.pause || []).forEach((x) => {
        const e = x.kind === 'ad' ? result._model.ads.find((a) => a.adId === x.id) : result._model.targets.find((t) => (t.keywordId || t.targetId) === x.id);
        if (!e || !e.raw || e.state !== 'enabled') return; const o = fromRaw(e); o.State = 'paused'; only.set(o, 'State'); rows.push(o);
      });
    });

    // Negatives
    const seenNeg = new Set();
    // an isolation negative only makes sense next to its harvest: never negate a converting term on its own
    const harvestKeys = new Set(harvest.map((r) => r.key));
    selectedRecs.filter((r) => (r.category === 'negative' || r.category === 'ngram') && !(r.linked && !harvestKeys.has(r.linked))).forEach((r) => {
      const key = `${r.campaignId}|${r.adGroupId}|${r.target}|${r.proposed}`; if (seenNeg.has(key)) return; seenNeg.add(key);
      const o = blank();
      if (/asin/i.test(r.proposed)) Object.assign(o, { Entity: ent('Negative Product Targeting'), Operation: V.create, 'Campaign ID': r.campaignId, 'Ad Group ID': r.adGroupId, State: 'enabled', 'Product Targeting Expression': `asin="${r.target.toUpperCase()}"` });
      else Object.assign(o, { Entity: ent('Negative Keyword'), Operation: V.create, 'Campaign ID': r.campaignId, 'Ad Group ID': r.adGroupId, State: 'enabled', 'Keyword Text': kwText(r.target), 'Match Type': /phrase/i.test(r.proposed) ? V.negPhrase : V.negExact });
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
      else if (r.field === 'Bidding Strategy') o['Bidding Strategy'] = /down only/i.test(r.proposed) ? V.downOnly : r.proposed;
      only.set(o, r.field); rows.push(o);
    });
    // Merge multiple updates to the same entity (e.g. budget + strategy on one campaign)
    const merged = []; const idx = new Map();
    rows.forEach((o) => {
      if (o.Operation !== V.update) { merged.push(o); return; }
      const k = [canonEntity(o.Entity), o['Campaign ID'], o['Ad Group ID'], o['Ad ID'], o['Keyword ID'], o['Product Targeting ID'], o.Placement].join('|');
      if (idx.has(k)) { const f = only.get(o); idx.get(k)[f] = o[f]; } // each row changes one field: the others still hold the old values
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
        const sh = sheetOf(r.sbSheet); const o = {}; sh.headers.map(toStd).forEach((h) => { o[h] = ''; });
        Object.assign(o, { Product: 'Sponsored Brands', Entity: 'Negative Keyword', Operation: sbCreate, 'Campaign ID': r.campaignId, State: 'enabled', 'Keyword Text': kwText(r.target), 'Match Type': V.negExact });
        if (sh.headers.map(toStd).includes('Ad Group ID') && r.adGroupId) o['Ad Group ID'] = r.adGroupId;
        sh.rows.push(o); return;
      }
      if (r.category === 'sbKeyword') {
        if (!r.sbSheet || !sbHeaders[r.sbSheet]) return; const k = `kw|${r.campaignId}|${r.adGroupId}|${r.target}`; if (sbSeen.has(k)) return; sbSeen.add(k);
        const sh = sheetOf(r.sbSheet); const o = {}; const hs = sh.headers.map(toStd); hs.forEach((h) => { o[h] = ''; });
        Object.assign(o, { Product: 'Sponsored Brands', Entity: 'Keyword', Operation: sbCreate, 'Campaign ID': r.campaignId, State: 'enabled', Bid: num(r.proposed), 'Keyword Text': kwText(r.target), 'Match Type': 'exact' });
        if (hs.includes('Ad Group ID') && r.adGroupId) o['Ad Group ID'] = r.adGroupId; sh.rows.push(o); return;
      }
      const e = r.entityRef; if (!e || !e.raw || !sbHeaders[e.sheet]) return;
      const sh = sheetOf(e.sheet); const o = {};
      sh.headers.forEach((fh) => { const h = toStd(fh); o[h] = METRIC_COLS.test(h.trim()) ? '' : (e.raw[fh] === undefined ? '' : e.raw[fh]); });
      o.Product = o.Product || 'Sponsored Brands'; o.Operation = sbUpdate;
      if (r.field === 'Bid') o.Bid = num(r.proposed); else if (r.field === 'State') o.State = r.proposed;
      sh.rows.push(o);
    });
    // back to the file's own column spelling
    const respell = (hs, list) => list.map((o) => { const out = {}; hs.forEach((fh) => { const v = o[toStd(fh)]; out[fh] = v === undefined ? '' : v; }); return out; });
    const spRows = respell(fileHeaders, merged);
    const sheets = [{ name: 'Sponsored Products Campaigns', headers: fileHeaders, rows: spRows }]
      .concat([...sbSheets.values()].filter((x) => x.rows.length).map((x) => ({ name: x.name, headers: x.headers, rows: respell(x.headers, x.rows) })));
    return { headers: fileHeaders, rows: spRows, sheets, total: sheets.reduce((a, x) => a + x.rows.length, 0) };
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

  return { DEFAULT_SETTINGS, topCampaign, readBook, parseWorkbook, analyze, checkSpec, createRow: createBase, specText, specGroups, kwText, isTarget, asinOf, buildBulkRows, bulkWorkbook, combineReports, combineSbKeywords, fileDates, planInputs, settingLine, granularityOf, reportSummary, checkBulkFile, dailySeries, ngrams, derive, emptyM, addM, isAsin, fmt$, fmtP, toDateStr, addDays, daysBetween };
});
