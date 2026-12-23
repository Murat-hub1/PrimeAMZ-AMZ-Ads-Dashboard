/* Node harness: analyse files without the browser.
 *   node test/run.js bulk.xlsx [report.xlsx ...] [--days 30] [--out out.xlsx]
 * Reports can be SP search term and/or SB keyword / search term reports. With --days N
 * they are merged as report history (newest upload wins per day) into an N-day window
 * ending on the latest report date; without it the first SP report is the period's report.
 */
const XLSX = require('xlsx'); const E = require('../public/js/engine.js');
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const days = +(opt('--days') || 0); const outPath = opt('--out');
const [bulkPath, ...reportPaths] = args;
const bulk = E.parseWorkbook(XLSX, XLSX.readFile(bulkPath), 'bulk.xlsx');
const reports = reportPaths.map((p, i) => Object.assign(E.parseWorkbook(XLSX, XLSX.readFile(p, { cellDates: true }), p), { uploadedAt: String(i).padStart(4, '0') }))
  .map((r) => Object.assign(r, { start: r.startDate, end: r.endDate }));
// the new combined search term report carries its Sponsored Brands rows in .sb
reports.filter((r) => r.sb).forEach((r) => { reports.push(Object.assign(r.sb, { start: r.sb.startDate, end: r.sb.endDate, uploadedAt: r.uploadedAt })); delete r.sb; });
const sp = reports.filter((r) => r.kind === 'st'); const sbr = reports.filter((r) => r.kind === 'sb'); const tgr = reports.filter((r) => r.kind === 'tg');
let st = sp[0] || null; let sb = null; let win = null; let tg = null; let sbKw = null;
const lastEnd = (list) => list.map((r) => r.end).sort().pop();
if (days > 0) {
  const end = lastEnd(sp.length ? sp : reports); const start = E.addDays(end, -(days - 1));
  const c = E.combineReports(sp, start, end);
  if (c.rows.length) st = { source: 'library', rows: c.rows, startDate: start, endDate: end };
  win = { days, start, end, coveredDays: c.coveredDays, reports: c.reports };
  const s = E.combineReports(sbr, start, end); if (s.rows.length) sb = { rows: s.rows, startDate: start, endDate: end };
  sbKw = E.combineSbKeywords(sbr, tgr, start, end);
  const t = E.combineReports(tgr, start, end); if (t.rows.length) tg = { rows: t.rows, startDate: start, endDate: end, coveredDays: t.coveredDays };
} else if (sbr.length || tgr.length) {
  const first = sbr[0] || tgr[0]; const start = st ? st.startDate : first.start; const end = st ? st.endDate : first.end;
  const s = E.combineReports(sbr, start, end); if (s.rows.length) sb = { rows: s.rows, startDate: start, endDate: end };
  sbKw = E.combineSbKeywords(sbr, tgr, start, end);
  const t = E.combineReports(tgr, start, end); if (t.rows.length) tg = { rows: t.rows, startDate: start, endDate: end, coveredDays: t.coveredDays };
}
const res = E.analyze({ bulk, st, sb, sbKw, tg, window: win });
console.log('period', res.period, 'src', res.stSource, 'window', JSON.stringify(res.window), 'health', res.health);
console.log('total', JSON.stringify(res.total));
console.log('counts', res.counts, 'wasted', res.wastedSpend);
if (res.sb) console.log('SB', JSON.stringify({ total: res.sb.total, ntbPct: res.sb.ntbPct, tosIS: res.sb.tosIS, campaigns: res.sb.campaigns.length, keywords: res.sb.keywords.length, matched: res.sb.matched, scaled: res.sb.scaled }));
const byCat = {}; res.recs.forEach((r) => { byCat[r.category] = (byCat[r.category] || 0) + 1; }); console.log(byCat);
res.recs.forEach((r) => console.log(`[${r.priority}${r.selected ? '*' : ' '}${r.infoOnly ? 'i' : ' '}] ${r.category.padEnd(10)} ${r.campaignName.slice(0, 28).padEnd(28)} | ${String(r.target).slice(0, 34).padEnd(34)} ${r.current ?? ''} -> ${r.proposed} | ${r.reason.slice(0, 90)}`));
res.insights.forEach((i) => console.log('INSIGHT', i.kind, i.title));
const b = E.buildBulkRows(res, res.recs.filter((r) => r.selected && !r.infoOnly));
console.log('bulk rows', b.total, b.sheets.map((s) => `${s.name}: ${s.rows.length}`).join(', '));
b.sheets.forEach((sh) => sh.rows.forEach((o) => console.log(sh.name.slice(0, 2), [o.Entity, o.Operation, o['Campaign ID'], o['Ad Group ID'], o['Keyword ID'] || o['Product Targeting ID'] || o['Ad ID'], o['Keyword Text'] || o['Product Targeting Expression'] || o.Placement || o.SKU || '', o['Match Type'], o.Bid, o.Percentage, o['Daily Budget'], o.State].join(' | '))));
if (outPath) XLSX.writeFile(E.bulkWorkbook(XLSX, b), outPath);
