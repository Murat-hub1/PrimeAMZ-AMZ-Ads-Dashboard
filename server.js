/* PrimeAMZ Ads Dashboard – server
 * Auth (password + signed cookie), per-client storage of uploaded periods, OpenAI proxy.
 */
'use strict';
const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const zlib = require('zlib');
const ENGINE = require('./public/js/engine.js');

const PORT = process.env.PORT || 3000;
const APP_USERNAME = (process.env.APP_USERNAME || 'primeamz').toLowerCase();
const APP_PASSWORD = process.env.APP_PASSWORD || '';
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
// the old shared client login opened every client account: it is only recognised to explain why it stopped working
const OLD_SHARED_USER = (process.env.CLIENT_USERNAME || 'client').toLowerCase();
const OLD_SHARED_PASSWORD = process.env.CLIENT_PASSWORD || '';
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';
const SESSION_DAYS = 14;

if (!APP_PASSWORD) {
  console.error('\n  APP_PASSWORD is not set. Set it in Railway → Variables (or your shell) before starting.\n');
  process.exit(1);
}

/**
 * Key that signs login cookies. Never derived from a password: anyone holding a cookie could then guess the
 * password offline. Without SESSION_SECRET a random key is created once and kept in the data folder.
 */
function sessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  const file = path.join(DATA_DIR, '.session-secret');
  try { const k = fs.readFileSync(file, 'utf8').trim(); if (k.length >= 32) return k; } catch { /* first start */ }
  const k = crypto.randomBytes(48).toString('hex');
  try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(file, k, { mode: 0o600 }); } catch (e) { console.error('Could not store the session key, logins end at the next restart:', e.message); }
  return k;
}
const SESSION_SECRET = sessionSecret();

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});

// ---------------------------------------------------------------- auth
const sign = (payload) => {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const mac = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${mac}`;
};
const verify = (token) => {
  if (!token || token.indexOf('.') < 0) return null;
  const [body, mac] = token.split('.');
  const expect = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  if (mac.length !== expect.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expect))) return null;
  try { const p = JSON.parse(Buffer.from(body, 'base64url').toString()); return p.exp > Date.now() ? p : null; } catch { return null; }
};
// ties a session to the current password: changing it signs those sessions out
const passwordMark = (x) => crypto.createHmac('sha256', SESSION_SECRET).update('pw:' + x).digest('base64url').slice(0, 22);
const scrypt = require('util').promisify(crypto.scrypt);
async function hashPassword(pw) { const salt = crypto.randomBytes(16).toString('hex'); return `${salt}:${(await scrypt(pw, salt, 32)).toString('hex')}`; }
async function checkPassword(pw, stored) { const [salt, h] = String(stored).split(':'); if (!salt || !h) return false; return crypto.timingSafeEqual(await scrypt(pw, salt, 32), Buffer.from(h, 'hex')); }
const cookies = (req) => Object.fromEntries((req.headers.cookie || '').split(';').map((c) => c.trim().split('=')).filter((x) => x[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
const safeEq = (a, b) => { const x = crypto.createHash('sha256').update(String(a)).digest(); const y = crypto.createHash('sha256').update(String(b)).digest(); return crypto.timingSafeEqual(x, y); };

const attempts = new Map(); // ip -> {n, until}
function rateLimited(ip) {
  const a = attempts.get(ip); if (!a) return false;
  if (a.until && a.until > Date.now()) return true;
  if (a.until && a.until <= Date.now()) attempts.delete(ip);
  return false;
}
function recordFail(ip) {
  const a = attempts.get(ip) || { n: 0 }; a.n++;
  if (a.n >= 8) { a.until = Date.now() + 15 * 60 * 1000; a.n = 0; }
  attempts.set(ip, a);
}

app.use(express.urlencoded({ extended: false, limit: '10kb' }));

app.post('/login', (req, res, next) => login(req, res).catch(next));
async function login(req, res) {
  const ip = req.ip;
  if (rateLimited(ip)) return res.redirect('/login?e=locked');
  const u = String(req.body.username || '').trim().toLowerCase();
  const p = String(req.body.password || '');
  let who = null;
  if (u === APP_USERNAME) { if (safeEq(p, APP_PASSWORD)) who = { role: 'admin', k: passwordMark(APP_PASSWORD) }; } else {
    const c = (await readClients()).find((x) => x.login && x.login.username === u);
    if (c && await checkPassword(p, c.login.hash)) who = { role: 'viewer', cid: c.id, k: passwordMark(c.login.hash) };
    else if (!c && OLD_SHARED_PASSWORD && u === OLD_SHARED_USER && safeEq(p, OLD_SHARED_PASSWORD)) return res.redirect('/login?e=shared');
  }
  if (!who) { recordFail(ip); return res.redirect('/login?e=1'); }
  attempts.delete(ip);
  const token = sign({ u, ...who, exp: Date.now() + SESSION_DAYS * 86400000 });
  res.setHeader('Set-Cookie', `pamz_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${req.secure ? '; Secure' : ''}`);
  res.redirect('/');
}
app.get('/logout', (req, res) => {
  res.setHeader('Set-Cookie', 'pamz_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
  res.redirect('/login');
});
app.get('/login', (req, res) => res.sendFile(path.join(__dirname, 'public', 'login.html')));
app.get('/healthz', (req, res) => res.json({ ok: true }));
// public assets needed by the login page
app.use('/css', express.static(path.join(__dirname, 'public', 'css')));
app.use('/img', express.static(path.join(__dirname, 'public', 'img')));
app.use('/fonts', express.static(path.join(__dirname, 'public', 'fonts'), { maxAge: '30d' }));

/** The session's user, or null when it is unsigned, expired, or its password was changed or removed since. */
async function sessionUser(req) {
  const s = verify(cookies(req).pamz_session); if (!s) return null;
  if (s.role === 'admin') return s.k === passwordMark(APP_PASSWORD) ? s : null;
  if (s.role !== 'viewer' || !s.cid) return null;
  const c = (await readClients()).find((x) => x.id === s.cid);
  return c && c.login && c.login.username === s.u && s.k === passwordMark(c.login.hash) ? s : null;
}
app.use((req, res, next) => {
  sessionUser(req).then((s) => {
    if (!s) {
      if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'Not signed in' });
      return res.redirect('/login');
    }
    req.user = s; return next();
  }).catch(next);
});
const adminOnly = (req, res, next) => (req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Read-only access' }));
// a client login only ever reaches its own account, on every route that names a client
app.param('cid', (req, res, next, cid) => (req.user.role === 'admin' || req.user.cid === cid ? next() : res.status(404).json({ error: 'Not found' })));

// ---------------------------------------------------------------- static app
const VENDOR = {
  'xlsx.full.min.js': path.join(__dirname, 'node_modules', 'xlsx', 'dist', 'xlsx.full.min.js'),
  'chart.umd.min.js': path.join(__dirname, 'node_modules', 'chart.js', 'dist', 'chart.umd.min.js'),
};
Object.entries(VENDOR).forEach(([name, file]) => {
  if (!fs.existsSync(file)) { console.error(`Missing ${file}. Run "npm install".`); process.exit(1); }
  app.get('/vendor/' + name, (req, res) => res.sendFile(file, { maxAge: '7d' }));
});
// Version of the page: every page carries it, every API answer names the current one. A page that was opened before an
// update can tell that its rules are old (see checkBuild in app.js).
const PUBLIC = path.join(__dirname, 'public');
const BUILD = ['index.html', 'js/engine.js', 'js/app.js', 'css/app.css'].reduce((h, f) => h.update(fs.readFileSync(path.join(PUBLIC, f))), crypto.createHash('sha256')).digest('hex').slice(0, 12);
const INDEX = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8').replace('</head>', `<meta name="pamz-build" content="${BUILD}">\n</head>`).replace(/(src|href)="(\/(?:js|css)\/[^"?]+)"/g, `$1="$2?v=${BUILD}"`);
app.get(['/', '/index.html'], (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.type('html').send(INDEX); });
app.use(express.static(PUBLIC, { index: false, maxAge: 0 }));
app.use('/api', (req, res, next) => { res.setHeader('X-App-Build', BUILD); next(); });
app.get('/api/version', (req, res) => { res.setHeader('Cache-Control', 'no-store'); res.json({ build: BUILD }); });

// ---------------------------------------------------------------- storage
app.use('/api', express.json({ limit: '80mb' }));
const clientsFile = path.join(DATA_DIR, 'clients.json');
const periodDir = (cid) => path.join(DATA_DIR, 'periods', cid);
const reportDir = (cid) => path.join(DATA_DIR, 'reports', cid);
const validId = (s) => /^[a-z0-9-]{4,64}$/i.test(String(s || ''));
const newId = () => crypto.randomBytes(8).toString('hex');

async function ensureDirs() { await fsp.mkdir(path.join(DATA_DIR, 'periods'), { recursive: true }); await fsp.mkdir(path.join(DATA_DIR, 'reports'), { recursive: true }); }
/** A missing file is empty; an unreadable one is an error, so it is never replaced by an empty list. */
async function readJson(file, empty) { let t; try { t = await fsp.readFile(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return empty; throw e; } return JSON.parse(t); }
const readClients = () => readJson(clientsFile, []);
// one writer at a time per file set (clients, a client's periods, a client's reports): saves queue up instead of overwriting each other
const locks = new Map();
function lock(key, fn) { const prev = locks.get(key) || Promise.resolve(); const run = prev.then(fn, fn); locks.set(key, run.catch(() => {})); return run; }
const lockClients = (fn) => lock('clients', fn);
const lockPeriods = (cid, fn) => lock('periods:' + cid, fn);
async function writeJsonAtomic(file, data, gz) {
  const tmp = `${file}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  const buf = gz ? zlib.gzipSync(JSON.stringify(data)) : JSON.stringify(data, null, 2);
  await fsp.writeFile(tmp, buf); await fsp.rename(tmp, file);
}
const writeClients = (c) => writeJsonAtomic(clientsFile, c);
async function readPeriod(cid, pid) {
  const buf = await fsp.readFile(path.join(periodDir(cid), pid + '.json.gz'));
  return JSON.parse(zlib.gunzipSync(buf).toString());
}
const writePeriod = (cid, p) => writeJsonAtomic(path.join(periodDir(cid), p.id + '.json.gz'), p, true);

const wrap = (fn) => (req, res) => fn(req, res).catch((e) => { console.error(e); res.status(e.status || 500).json({ error: e.message || 'Server error' }); });
const notFound = (m) => Object.assign(new Error(m || 'Not found'), { status: 404 });

app.get('/api/me', (req, res) => res.json({ user: req.user.u, role: req.user.role, ai: !!OPENAI_API_KEY, aiModel: OPENAI_API_KEY ? OPENAI_MODEL : null }));

/** A client as sent to the browser: never the password hash; a client login doesn't see login details at all. */
const publicClient = (c, user) => { const { login: l, ...o } = c; if (l && user.role === 'admin') o.login = { username: l.username, updatedAt: l.updatedAt }; return o; };
app.get('/api/clients', wrap(async (req, res) => res.json((await readClients()).filter((c) => req.user.role === 'admin' || c.id === req.user.cid).map((c) => publicClient(c, req.user)))));
app.post('/api/clients', adminOnly, wrap(async (req, res) => {
  const name = String(req.body.name || '').trim().slice(0, 80); if (!name) throw Object.assign(new Error('Name required'), { status: 400 });
  const c = { id: newId(), name, settings: req.body.settings || {}, marketplace: req.body.marketplace || 'US', createdAt: new Date().toISOString() };
  await lockClients(async () => { const list = await readClients(); list.push(c); await writeClients(list); });
  await fsp.mkdir(periodDir(c.id), { recursive: true });
  res.json(publicClient(c, req.user));
}));
app.put('/api/clients/:cid', adminOnly, wrap(async (req, res) => {
  const c = await updateClient(req.params.cid, (x) => {
    if (req.body.name) x.name = String(req.body.name).trim().slice(0, 80);
    if (req.body.settings && typeof req.body.settings === 'object') x.settings = req.body.settings;
    if (req.body.marketplace) x.marketplace = String(req.body.marketplace).slice(0, 8);
  });
  res.json(publicClient(c, req.user));
}));
const updateClient = (cid, fn) => lockClients(async () => {
  const list = await readClients(); const c = list.find((x) => x.id === cid); if (!c) throw notFound();
  fn(c, list); await writeClients(list); return c;
});
const badRequest = (m) => Object.assign(new Error(m), { status: 400 });
// each client's own read-only login
app.put('/api/clients/:cid/login', adminOnly, wrap(async (req, res) => {
  const username = String(req.body.username || '').trim().toLowerCase(); const password = String(req.body.password || '');
  if (!/^[a-z0-9._@+-]{3,60}$/.test(username)) throw badRequest('The username needs 3-60 letters, numbers or . _ @ + -');
  if (password.length < 8) throw badRequest('The password needs at least 8 characters');
  const hash = await hashPassword(password);
  const c = await updateClient(req.params.cid, (x, list) => {
    if (username === APP_USERNAME || list.some((y) => y.id !== x.id && y.login && y.login.username === username)) throw badRequest(`The username "${username}" is already in use`);
    x.login = { username, hash, updatedAt: new Date().toISOString() };
  });
  res.json(publicClient(c, req.user));
}));
app.delete('/api/clients/:cid/login', adminOnly, wrap(async (req, res) => res.json(publicClient(await updateClient(req.params.cid, (x) => { delete x.login; }), req.user))));
app.delete('/api/clients/:cid', adminOnly, wrap(async (req, res) => {
  if (!validId(req.params.cid)) throw notFound();
  await updateClient(req.params.cid, (x, list) => { list.splice(list.indexOf(x), 1); });
  await fsp.rm(periodDir(req.params.cid), { recursive: true, force: true });
  await fsp.rm(reportDir(req.params.cid), { recursive: true, force: true });
  res.json({ ok: true });
}));

app.get('/api/clients/:cid/periods', wrap(async (req, res) => {
  if (!validId(req.params.cid)) throw notFound();
  let files = []; try { files = await fsp.readdir(periodDir(req.params.cid)); } catch { /* none */ }
  const metaFile = path.join(periodDir(req.params.cid), 'index.json');
  let index = {}; try { index = JSON.parse(await fsp.readFile(metaFile, 'utf8')); } catch { /* rebuild */ }
  const out = [];
  for (const f of files.filter((x) => x.endsWith('.json.gz'))) {
    const id = f.replace('.json.gz', '');
    if (index[id]) { out.push(index[id]); continue; }
    try { const p = await readPeriod(req.params.cid, id); out.push(meta(p)); } catch { /* skip corrupt */ }
  }
  out.sort((a, b) => String(b.uploadedAt).localeCompare(String(a.uploadedAt))); // the newest upload first, whatever dates it covers
  res.json(out);
}));
const meta = (p) => ({ id: p.id, label: p.label, start: p.start, end: p.end, uploadedAt: p.uploadedAt, files: p.files, summary: p.summary || null });
async function updateIndex(cid, p, remove) {
  const f = path.join(periodDir(cid), 'index.json'); let index = {};
  try { index = JSON.parse(await fsp.readFile(f, 'utf8')); } catch { /* new */ }
  if (remove) delete index[p]; else index[p.id] = meta(p);
  await writeJsonAtomic(f, index);
}
app.get('/api/clients/:cid/periods/:pid', wrap(async (req, res) => {
  if (!validId(req.params.cid) || !validId(req.params.pid)) throw notFound();
  let p; try { p = await readPeriod(req.params.cid, req.params.pid); } catch { throw notFound('Period not found'); }
  if (req.user.role !== 'admin') { // the team's own notes and AI review stay internal
    delete p.notes; delete p.pending; delete p.batches; delete p.uploadedBy;
    if (p.ai) { delete p.ai.internal; delete p.ai.internalModel; }
  }
  res.json(p);
}));
app.post('/api/clients/:cid/periods', adminOnly, wrap(async (req, res) => {
  const list = await readClients(); if (!list.find((x) => x.id === req.params.cid)) throw notFound('Account not found');
  const b = req.body || {};
  if (!b.bulk) throw Object.assign(new Error('A bulk file is required'), { status: 400 });
  const p = { id: newId(), label: String(b.label || '').slice(0, 80), start: b.start || '', end: b.end || '', uploadedAt: new Date().toISOString(), uploadedBy: req.user.u,
    files: b.files || {}, bulk: b.bulk, st: b.st || null, summary: b.summary || null, decisions: {}, ai: null };
  await fsp.mkdir(periodDir(req.params.cid), { recursive: true });
  p.custom = await openDrafts(req.params.cid);
  await lockPeriods(req.params.cid, async () => { await writePeriod(req.params.cid, p); await updateIndex(req.params.cid, p); });
  // the period's reports also go into the client's report history
  await lock(req.params.cid, async () => {
  if (p.st && p.st.rows && p.st.rows.length && p.st.startDate) await addReport(req.params.cid, { type: 'sp', fileName: p.files.st || p.st.fileName, start: p.st.startDate, end: p.st.endDate, currency: p.st.currency, format: p.st.format, account: p.st.account, rows: p.st.rows, periodId: p.id, uploadedAt: p.uploadedAt });
  if (b.tg && Array.isArray(b.tg.rows) && b.tg.rows.length && b.tg.startDate) await addReport(req.params.cid, { type: 'tg', fileName: b.tg.fileName, start: b.tg.startDate, end: b.tg.endDate, currency: b.tg.currency, format: 'unified', account: b.tg.account, rows: b.tg.rows, periodId: p.id, uploadedAt: p.uploadedAt });
  if (b.sb && Array.isArray(b.sb.rows) && b.sb.rows.length && b.sb.startDate) await addReport(req.params.cid, { type: 'sb', fileName: b.sb.fileName, start: b.sb.startDate, end: b.sb.endDate, currency: b.sb.currency, format: b.sb.format, account: b.sb.account, rows: b.sb.rows, periodId: p.id, uploadedAt: p.uploadedAt });
  });
  res.json(meta(p));
}));
/** Campaigns and ads someone added to the last plan and that are not marked done yet: they move along to the next bulk file. */
async function openDrafts(cid) {
  let files = []; try { files = (await fsp.readdir(periodDir(cid))).filter((x) => x.endsWith('.json.gz')); } catch { return []; }
  let index = {}; try { index = JSON.parse(await fsp.readFile(path.join(periodDir(cid), 'index.json'), 'utf8')); } catch { /* read below */ }
  const at = (f) => String((index[f.replace('.json.gz', '')] || {}).uploadedAt || ''); const last = files.sort((a, b) => at(b).localeCompare(at(a)))[0];
  const o = last && await readPeriod(cid, last.replace('.json.gz', '')).catch(() => null); if (!o || !Array.isArray(o.custom)) return [];
  const done = Object.keys(o.done || {}); return o.custom.filter((x) => x && !done.some((k) => k.startsWith(`create|custom|${x.id}|`)));
}
/** Uploads marked done before each change was stored in full: rebuild what it was from its key and that bulk file. */
function describeChange(p, k, v) {
  const id = (k.match(/\|#([^|]*)$/) || [])[1] || ''; const parts = k.replace(/\|#[^|]*$/, '').split('|'); const field = parts.pop(); const [y, cid, gid] = parts; const t = parts.slice(3).join('|');
  const sb = (p.bulk.sb && p.bulk.sb.entities) || []; const all = (/^sb/.test(y) ? sb : p.bulk.entities) || [];
  const camp = all.find((e) => e.entity === 'Campaign' && e.campaignId === cid) || {}; const group = gid ? all.find((e) => e.entity === 'Ad Group' && e.adGroupId === gid) || {} : {};
  const same = all.filter((e) => e.adGroupId === gid && (e.entity === 'Keyword' ? e.keywordText : e.entity === 'Product Targeting' ? e.resolvedExpression || e.expression : null) === t && (!id || id === e.keywordId || id === e.targetId));
  const pl = y === 'placement' && all.find((e) => e.entity === 'Bidding Adjustment' && e.campaignId === cid && String(e.placement).replace(/^Placement\s*/i, '') === t);
  let f = null;
  if (field === 'State') f = 'enabled';
  else if (field === 'Bid' && y !== 'harvest' && same.length === 1) f = same[0].bid || group.defaultBid || null;
  else if (y === 'budget') f = camp.budget; else if (y === 'strategy') f = camp.strategy; else if (pl) f = pl.percentage;
  return { k, v, y, c: camp.campaignName || cid, g: group.adGroupName || '', t, tt: '', f, u: field === 'Bid' || field === 'Daily Budget' ? '$' : field === 'Percentage' ? '%' : '' };
}
/** Every upload to Amazon that was marked done, from all bulk files of this client, newest first. */
async function appliedBatches(cid) {
  let files = []; try { files = await fsp.readdir(periodDir(cid)); } catch { /* none */ }
  const out = [];
  for (const f of files.filter((x) => x.endsWith('.json.gz'))) {
    let p; try { p = await readPeriod(cid, f.replace('.json.gz', '')); } catch { continue; }
    (p.batches || []).forEach((b) => {
      const open = new Set(b.keys || []); // changes un-marked one by one leave the list
      const items = b.items ? b.items.filter((x) => open.has(x.k)).map((x) => (x.y ? x : describeChange(p, x.k, x.v))) : (b.keys || []).map((k) => describeChange(p, k, ((p.done || {})[k] || {}).v));
      out.push({ id: b.id, at: b.at, doneAt: b.doneAt || b.at, file: b.file || '', n: items.length, periodId: p.id, uploadedAt: p.uploadedAt, start: p.start, end: p.end, items });
    });
  }
  return out.sort((a, b) => String(b.doneAt).localeCompare(String(a.doneAt)));
}
app.get('/api/clients/:cid/applied', adminOnly, wrap(async (req, res) => { if (!validId(req.params.cid)) throw notFound(); res.json(await appliedBatches(req.params.cid)); }));
// How applied changes did, once that is settled (change id -> result). Kept apart so it outlives the report dates it was measured on.
const outcomeFile = (cid) => path.join(periodDir(cid), 'outcomes.json');
/** What the plan needs to know about earlier changes. Client logins get it too, so they see the same plan. */
app.get('/api/clients/:cid/changes', wrap(async (req, res) => {
  if (!validId(req.params.cid)) throw notFound();
  const [batches, outcomes] = await Promise.all([appliedBatches(req.params.cid), readJson(outcomeFile(req.params.cid), {})]);
  res.json({ batches: batches.map((b) => ({ id: b.id, at: b.at, doneAt: b.doneAt, periodId: b.periodId, uploadedAt: b.uploadedAt, items: b.items })), outcomes });
}));
app.put('/api/clients/:cid/outcomes', adminOnly, wrap(async (req, res) => {
  if (!validId(req.params.cid)) throw notFound();
  const add = req.body && req.body.outcomes; if (!add || typeof add !== 'object' || Array.isArray(add)) throw badRequest('No results to save');
  const side = (x) => ({ d: +(x && x.d) || 0, spend: +(x && x.spend) || 0, sales: +(x && x.sales) || 0, orders: +(x && x.orders) || 0 });
  await lockPeriods(req.params.cid, async () => {
    const all = await readJson(outcomeFile(req.params.cid), {});
    Object.entries(add).slice(0, 5000).forEach(([id, o]) => { if (id.length < 600 && o && /^(worked|worse|flat|none)$/.test(o.r)) { all[id] = { r: o.r, b: side(o.b), a: side(o.a) }; if (isFinite(o.v) && o.v !== null) all[id].v = +o.v; if (o.up === true) all[id].up = true; } });
    await fsp.mkdir(periodDir(req.params.cid), { recursive: true }); await writeJsonAtomic(outcomeFile(req.params.cid), all);
  });
  res.json({ ok: true });
}));

// ---------------------------------------------------------------- is this file from the right account?
const campaignCache = new Map(); // upload -> its campaigns; a stored bulk file never changes
async function clientCampaigns(cid) {
  let files = []; try { files = await fsp.readdir(periodDir(cid)); } catch { /* none */ }
  const ids = new Set(); const names = new Set();
  for (const f of files.filter((x) => x.endsWith('.json.gz'))) {
    const key = cid + '/' + f;
    if (!campaignCache.has(key)) {
      const c = { ids: [], names: [] };
      try { const p = await readPeriod(cid, f.replace('.json.gz', '')); (p.bulk.entities || []).concat((p.bulk.sb && p.bulk.sb.entities) || []).forEach((e) => { if (/^campaign$/i.test(e.entity)) { if (e.campaignId) c.ids.push(e.campaignId); if (e.campaignName) c.names.push(e.campaignName.trim().toLowerCase()); } }); } catch { continue; }
      campaignCache.set(key, c);
    }
    const c = campaignCache.get(key); c.ids.forEach((x) => ids.add(x)); c.names.forEach((x) => names.add(x));
  }
  return { ids, names };
}
/** Compare a file's campaigns with this client's earlier bulk files and with the other clients'. */
app.post('/api/clients/:cid/match', adminOnly, wrap(async (req, res) => {
  if (!validId(req.params.cid)) throw notFound();
  const ids = [...new Set([].concat(req.body.ids || []).map(String))].slice(0, 5000); const names = [...new Set([].concat(req.body.names || []).map((x) => String(x).trim().toLowerCase()))].slice(0, 5000);
  const shared = (c) => (ids.length ? ids.filter((x) => c.ids.has(x)).length : names.filter((x) => c.names.has(x)).length);
  const own = await clientCampaigns(req.params.cid); let other = null;
  for (const c of await readClients()) { if (c.id === req.params.cid) continue; const n = shared(await clientCampaigns(c.id)); if (n && (!other || n > other.shared)) other = { name: c.name, shared: n }; }
  res.json({ total: ids.length || names.length, known: own.ids.size, shared: shared(own), other });
}));
app.patch('/api/clients/:cid/periods/:pid', adminOnly, wrap(async (req, res) => {
  if (!validId(req.params.cid) || !validId(req.params.pid)) throw notFound();
  await lockPeriods(req.params.cid, async () => {
    const p = await readPeriod(req.params.cid, req.params.pid).catch(() => { throw notFound(); });
    ['decisions', 'ai', 'label', 'summary', 'notes', 'applied', 'done', 'batches', 'pending', 'custom'].forEach((k) => { if (req.body[k] !== undefined) p[k] = req.body[k]; });
    await writePeriod(req.params.cid, p); await updateIndex(req.params.cid, p);
  });
  res.json({ ok: true });
}));
app.delete('/api/clients/:cid/periods/:pid', adminOnly, wrap(async (req, res) => {
  if (!validId(req.params.cid) || !validId(req.params.pid)) throw notFound();
  await lockPeriods(req.params.cid, async () => {
    await fsp.rm(path.join(periodDir(req.params.cid), req.params.pid + '.json.gz'), { force: true });
    await updateIndex(req.params.cid, req.params.pid, true);
  });
  // reports that came in with this period go too
  await lock(req.params.cid, async () => {
    const idx = await readReportIndex(req.params.cid);
    for (const r of idx.reports.filter((x) => x.periodId === req.params.pid)) await removeReport(req.params.cid, r.id);
  });
  res.json({ ok: true });
}));

// ---------------------------------------------------------------- report history
// Per client: SP search term and SB reports by date, uploaded with a period or on their own.
// Used for the 7/14/30/60/90-day analysis windows and the timeline.
const REPORT_TYPES = ['sp', 'sb', 'tg']; // tg: Amazon's new Targeting report (keyword / target level)
const reportIndexFile = (cid) => path.join(reportDir(cid), 'index.json');
const readReportIndex = (cid) => readJson(reportIndexFile(cid), { migrated: false, reports: [] });
const writeReportIndex = (cid, idx) => writeJsonAtomic(reportIndexFile(cid), idx);
const cleanRows = (rows) => rows.filter((r) => r && r.m && typeof r.m === 'object').map((r) => {
  const o = { date: String(r.date || '').slice(0, 10), endDate: String(r.endDate || '').slice(0, 10), campaignName: String(r.campaignName || ''), adGroupName: String(r.adGroupName || ''),
    targeting: String(r.targeting || ''), matchType: String(r.matchType || '-'), term: String(r.term || ''),
    m: { impressions: +r.m.impressions || 0, clicks: +r.m.clicks || 0, spend: +r.m.spend || 0, sales: +r.m.sales || 0, orders: +r.m.orders || 0, units: +r.m.units || 0 } };
  if (r.campaignId) o.campaignId = String(r.campaignId); if (r.adGroupId) o.adGroupId = String(r.adGroupId);
  if (r.targetId) o.targetId = String(r.targetId); if (r.sb === true) o.sb = true;
  if (r.x && typeof r.x === 'object') o.x = { ntbOrders: +r.x.ntbOrders || 0, ntbSales: +r.x.ntbSales || 0, dpv: +r.x.dpv || 0, tosW: +r.x.tosW || 0 };
  return o;
});
const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
async function addReport(cid, r, idx) {
  const own = !idx; if (own) idx = await readReportIndex(cid);
  const rows = cleanRows(r.rows || []);
  const sum = ENGINE.reportSummary(rows);
  const m = { id: newId(), type: r.type, fileName: String(r.fileName || '').slice(0, 160), start: r.start, end: r.end, days: ENGINE.daysBetween(r.start, r.end), currency: String(r.currency || '').slice(0, 8),
    rows: rows.length, uploadedAt: r.uploadedAt || new Date().toISOString(), periodId: r.periodId || null, total: sum.total, daily: sum.daily, granularity: sum.granularity };
  // Amazon's new combined search term report: remember the format and the advertiser account it came from
  if (r.format === 'unified') m.format = 'unified';
  if (r.account) m.account = String(r.account).slice(0, 120);
  await fsp.mkdir(reportDir(cid), { recursive: true });
  await writeJsonAtomic(path.join(reportDir(cid), m.id + '.json.gz'), { id: m.id, rows }, true);
  idx.reports.push(m); if (own) await writeReportIndex(cid, idx);
  return m;
}
async function removeReport(cid, rid) {
  const idx = await readReportIndex(cid);
  idx.reports = idx.reports.filter((x) => x.id !== rid); await writeReportIndex(cid, idx);
  await fsp.rm(path.join(reportDir(cid), rid + '.json.gz'), { force: true });
}
// periods uploaded before the report history existed: copy their dated search term reports in once
async function migrateReports(cid, idx) {
  if (idx.migrated) return idx;
  let files = []; try { files = await fsp.readdir(periodDir(cid)); } catch { /* none */ }
  for (const f of files.filter((x) => x.endsWith('.json.gz'))) {
    try {
      const p = await readPeriod(cid, f.replace('.json.gz', ''));
      if (p.st && p.st.rows && isDate(p.st.startDate) && !idx.reports.some((r) => r.periodId === p.id)) await addReport(cid, { type: 'sp', fileName: (p.files && p.files.st) || '', start: p.st.startDate, end: p.st.endDate, currency: p.st.currency, rows: p.st.rows, periodId: p.id, uploadedAt: p.uploadedAt }, idx);
    } catch (e) { console.error('report migration', cid, f, e.message); }
  }
  idx.migrated = true; await fsp.mkdir(reportDir(cid), { recursive: true }); await writeReportIndex(cid, idx);
  return idx;
}
/** Older history entries have no granularity (daily vs summary rows): read each report once to add it. */
async function backfillGranularity(cid, idx) {
  const todo = idx.reports.filter((r) => !r.granularity);
  if (!todo.length) return idx;
  for (const m of todo) {
    try { const d = JSON.parse(zlib.gunzipSync(await fsp.readFile(path.join(reportDir(cid), m.id + '.json.gz'))).toString()); m.granularity = ENGINE.granularityOf(d.rows || []); } catch { m.granularity = 'summary'; }
  }
  await writeReportIndex(cid, idx);
  return idx;
}
app.get('/api/clients/:cid/reports', wrap(async (req, res) => {
  if (!validId(req.params.cid)) throw notFound();
  const list = await readClients(); if (!list.find((x) => x.id === req.params.cid)) throw notFound('Account not found');
  const idx = await lock(req.params.cid, async () => backfillGranularity(req.params.cid, await migrateReports(req.params.cid, await readReportIndex(req.params.cid))));
  res.json(idx.reports.slice().sort((a, b) => String(b.end).localeCompare(String(a.end)) || String(b.uploadedAt).localeCompare(String(a.uploadedAt))));
}));
app.get('/api/clients/:cid/reports/:rid', wrap(async (req, res) => {
  if (!validId(req.params.cid) || !validId(req.params.rid)) throw notFound();
  try { res.json(JSON.parse(zlib.gunzipSync(await fsp.readFile(path.join(reportDir(req.params.cid), req.params.rid + '.json.gz'))).toString())); } catch { throw notFound('Report not found'); }
}));
app.post('/api/clients/:cid/reports', adminOnly, wrap(async (req, res) => {
  if (!validId(req.params.cid)) throw notFound();
  const list = await readClients(); if (!list.find((x) => x.id === req.params.cid)) throw notFound('Account not found');
  const b = req.body || {};
  if (!REPORT_TYPES.includes(b.type)) throw Object.assign(new Error('Report type must be sp, sb or tg'), { status: 400 });
  if (!isDate(b.start) || !isDate(b.end) || b.start > b.end) throw Object.assign(new Error('The report needs a start and end date'), { status: 400 });
  if (!Array.isArray(b.rows) || !b.rows.length) throw Object.assign(new Error('The report has no rows'), { status: 400 });
  const m = await lock(req.params.cid, async () => {
    const idx = await migrateReports(req.params.cid, await readReportIndex(req.params.cid));
    const r = await addReport(req.params.cid, { type: b.type, fileName: b.fileName, start: b.start, end: b.end, currency: b.currency, format: b.format, account: b.account, rows: b.rows }, idx);
    await writeReportIndex(req.params.cid, idx); return r;
  });
  res.json(m);
}));
app.delete('/api/clients/:cid/reports/:rid', adminOnly, wrap(async (req, res) => {
  if (!validId(req.params.cid) || !validId(req.params.rid)) throw notFound();
  await lock(req.params.cid, () => removeReport(req.params.cid, req.params.rid));
  res.json({ ok: true });
}));

// ---------------------------------------------------------------- backup
// One gzipped file, one line per stored file. It holds every client's data and the (hashed) client logins.
const BACKUP_FILE = /^(clients\.json|(periods|reports)\/[a-z0-9-]{4,64}\/[a-z0-9-]{4,64}\.json(\.gz)?)$/i;
const backupInfo = path.join(DATA_DIR, 'last-backup.json');
app.get('/api/backup/info', adminOnly, wrap(async (req, res) => res.json(await readJson(backupInfo, { at: null }))));
app.get('/api/backup', adminOnly, wrap(async (req, res) => {
  const files = ['clients.json'];
  for (const top of ['periods', 'reports']) for (const cid of await fsp.readdir(path.join(DATA_DIR, top)).catch(() => [])) for (const f of await fsp.readdir(path.join(DATA_DIR, top, cid)).catch(() => [])) files.push(`${top}/${cid}/${f}`);
  const list = files.filter((f) => BACKUP_FILE.test(f)); const at = new Date().toISOString();
  res.setHeader('Content-Type', 'application/gzip'); res.setHeader('Content-Disposition', `attachment; filename="PrimeAMZ_backup_${at.slice(0, 10)}.gz"`); res.setHeader('Cache-Control', 'no-store');
  const gz = zlib.createGzip(); gz.pipe(res);
  const write = (o) => new Promise((ok, no) => { if (res.destroyed) return no(new Error('Download stopped')); return gz.write(JSON.stringify(o) + '\n', (e) => (e ? no(e) : ok())); });
  try {
    await write({ primeamz: 1, at });
    let n = 0; for (const f of list) { const b = await fsp.readFile(path.join(DATA_DIR, f)).catch(() => null); if (b) { await write({ f, d: b.toString('base64') }); n++; } }
    await write({ end: true, files: n }); gz.end(); await writeJsonAtomic(backupInfo, { at });
  } catch (e) { console.error('backup', e.message); res.destroy(); } // a cut-off file has no end line and can't be restored by mistake
}));
app.post('/api/restore', adminOnly, express.raw({ type: 'application/gzip', limit: '1gb' }), wrap(async (req, res) => {
  const bad = () => badRequest('This is not a complete PrimeAMZ backup file. Nothing was changed.');
  let lines; try { lines = (await require('util').promisify(zlib.gunzip)(req.body)).toString('utf8').trim().split('\n').map((l) => JSON.parse(l)); } catch { throw bad(); }
  const head = lines.shift(); const end = lines.pop();
  if (!head || head.primeamz !== 1 || !end || end.end !== true || end.files !== lines.length || !lines.every((l) => l && BACKUP_FILE.test(l.f) && typeof l.d === 'string')) throw bad();
  const list = lines.find((l) => l.f === 'clients.json'); let clients; try { clients = JSON.parse(Buffer.from(list.d, 'base64').toString('utf8')); } catch { throw bad(); }
  if (!Array.isArray(clients) || !clients.every((c) => c && validId(c.id) && typeof c.name === 'string')) throw bad();
  // write everything beside the live data first, then swap; what was there stays in "before-restore" (the latest one)
  const tmp = path.join(DATA_DIR, 'restoring-' + newId()); const old = path.join(DATA_DIR, 'before-restore');
  await fsp.mkdir(path.join(tmp, 'periods'), { recursive: true }); await fsp.mkdir(path.join(tmp, 'reports'), { recursive: true });
  try { for (const l of lines) { const f = path.join(tmp, l.f); await fsp.mkdir(path.dirname(f), { recursive: true }); await fsp.writeFile(f, Buffer.from(l.d, 'base64')); } } catch (e) { await fsp.rm(tmp, { recursive: true, force: true }); throw Object.assign(new Error('Not enough space to restore. Nothing was changed.'), { status: 507, cause: e }); }
  await lockClients(async () => {
    fs.rmSync(old, { recursive: true, force: true }); fs.mkdirSync(old);
    ['clients.json', 'periods', 'reports'].forEach((f) => { if (fs.existsSync(path.join(DATA_DIR, f))) fs.renameSync(path.join(DATA_DIR, f), path.join(old, f)); fs.renameSync(path.join(tmp, f), path.join(DATA_DIR, f)); });
    fs.rmSync(tmp, { recursive: true, force: true }); campaignCache.clear();
  });
  res.json({ ok: true, clients: clients.length, at: head.at });
}));

// ---------------------------------------------------------------- AI (OpenAI)
app.post('/api/ai', adminOnly, wrap(async (req, res) => {
  if (!OPENAI_API_KEY) throw Object.assign(new Error('OPENAI_API_KEY is not configured on the server'), { status: 400 });
  const { context, mode } = req.body || {};
  const sys = mode === 'client'
    ? 'You are a senior Amazon PPC strategist at PrimeAMZ, an Amazon advertising agency. Write a polished executive summary, for the brand owner, of this Amazon Ads review. totals covers all ads together; byAdType splits it into Sponsored Products and Sponsored Brands when there is data for both. Plain, confident business English. Structure: a 2-sentence headline, then "What happened" (3-5 bullets with numbers; use weeklyTimeline to describe the direction of travel over recent weeks when it has 3 or more weeks), "What we are changing" (3-5 bullets tied to the action plan), and "What to expect next cycle" (2 bullets). Use only numbers from the data. Format: the headline as a plain paragraph, then each section title on its own line as "## Title" with bullets under it and a blank line between sections; short sentences, bold nothing. No tables, no emojis, under 300 words. A null value means the report has no data on it: leave it out. Never use the word "client": write "your account" or the brand name.'
    : 'You are a senior Amazon PPC strategist. Review the account data and give the account manager a sharp internal diagnosis: the 5 most important problems or opportunities, ranked, each with the specific evidence from the data and the concrete action to take in Amazon Ads. Use weeklyTimeline to separate lasting trends from one-off weeks, and say where the analysis window looks too short or has missing days to trust a change. totals covers all ads together, byAdType splits it. Cover Sponsored Brands (new-to-brand share, top-of-search share, keyword ACOS) when present. Flag any recommendation in the action plan you would NOT apply, and why. Use only numbers from the data. A null value means the report has no data on it: never call it zero. Format: a numbered list with a blank line between the points. Each point is a bold title of at most 8 words, then on a new line one or two short sentences with the evidence, then on a new line "**Action:**" and what to do. Bold nothing else. Under 350 words. Never use the word "client": write "the account" or the brand name.';
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${OPENAI_API_KEY}` },
    signal: AbortSignal.timeout(180000),
    // only what every model accepts: newer ones refuse settings such as temperature
    body: JSON.stringify({ model: OPENAI_MODEL, messages: [{ role: 'system', content: sys }, { role: 'user', content: 'Account data (JSON):\n' + JSON.stringify(context).slice(0, 90000) }] }),
  }).catch((e) => { throw Object.assign(new Error(e.name === 'TimeoutError' ? 'The AI took too long to answer. Please try again.' : 'The AI service could not be reached. Please try again.'), { status: 502 }); });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error((j.error && j.error.message) || `OpenAI error ${r.status}`), { status: 502 });
  const text = String((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '').trim();
  if (!text) throw Object.assign(new Error('The AI returned an empty answer. Please try again.'), { status: 502 });
  res.json({ text, model: j.model });
}));

ensureDirs().then(() => app.listen(PORT, () => console.log(`PrimeAMZ dashboard on :${PORT} (data: ${DATA_DIR})`)));
