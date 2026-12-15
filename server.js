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

const PORT = process.env.PORT || 3000;
const APP_USERNAME = (process.env.APP_USERNAME || 'primeamz').toLowerCase();
const APP_PASSWORD = process.env.APP_PASSWORD || '';
const CLIENT_USERNAME = (process.env.CLIENT_USERNAME || 'client').toLowerCase();
const CLIENT_PASSWORD = process.env.CLIENT_PASSWORD || '';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.createHash('sha256').update('pamz:' + APP_PASSWORD).digest('hex');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';
const SESSION_DAYS = 14;

if (!APP_PASSWORD) {
  console.error('\n  APP_PASSWORD is not set. Set it in Railway → Variables (or your shell) before starting.\n');
  process.exit(1);
}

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

app.post('/login', (req, res) => {
  const ip = req.ip;
  if (rateLimited(ip)) return res.redirect('/login?e=locked');
  const u = String(req.body.username || '').trim().toLowerCase();
  const p = String(req.body.password || '');
  let role = null;
  if (u === APP_USERNAME && safeEq(p, APP_PASSWORD)) role = 'admin';
  else if (CLIENT_PASSWORD && u === CLIENT_USERNAME && safeEq(p, CLIENT_PASSWORD)) role = 'viewer';
  if (!role) { recordFail(ip); return res.redirect('/login?e=1'); }
  attempts.delete(ip);
  const token = sign({ u, role, exp: Date.now() + SESSION_DAYS * 86400000 });
  res.setHeader('Set-Cookie', `pamz_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${req.secure ? '; Secure' : ''}`);
  res.redirect('/');
});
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

app.use((req, res, next) => {
  const s = verify(cookies(req).pamz_session);
  if (!s) {
    if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'Not signed in' });
    return res.redirect('/login');
  }
  req.user = s; next();
});
const adminOnly = (req, res, next) => (req.user.role === 'admin' ? next() : res.status(403).json({ error: 'Read-only access' }));

// ---------------------------------------------------------------- static app
const VENDOR = {
  'xlsx.full.min.js': path.join(__dirname, 'node_modules', 'xlsx', 'dist', 'xlsx.full.min.js'),
  'chart.umd.min.js': path.join(__dirname, 'node_modules', 'chart.js', 'dist', 'chart.umd.min.js'),
};
Object.entries(VENDOR).forEach(([name, file]) => {
  if (!fs.existsSync(file)) { console.error(`Missing ${file}. Run "npm install".`); process.exit(1); }
  app.get('/vendor/' + name, (req, res) => res.sendFile(file, { maxAge: '7d' }));
});
app.use(express.static(path.join(__dirname, 'public'), { index: 'index.html', maxAge: '5m' }));

// ---------------------------------------------------------------- storage
app.use('/api', express.json({ limit: '80mb' }));
const clientsFile = path.join(DATA_DIR, 'clients.json');
const periodDir = (cid) => path.join(DATA_DIR, 'periods', cid);
const validId = (s) => /^[a-z0-9-]{4,64}$/i.test(String(s || ''));
const newId = () => crypto.randomBytes(8).toString('hex');

async function ensureDirs() { await fsp.mkdir(path.join(DATA_DIR, 'periods'), { recursive: true }); }
async function readClients() { try { return JSON.parse(await fsp.readFile(clientsFile, 'utf8')); } catch { return []; } }
async function writeJsonAtomic(file, data, gz) {
  const tmp = file + '.' + process.pid + '.tmp';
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

app.get('/api/clients', wrap(async (req, res) => res.json(await readClients())));
app.post('/api/clients', adminOnly, wrap(async (req, res) => {
  const name = String(req.body.name || '').trim().slice(0, 80); if (!name) throw Object.assign(new Error('Name required'), { status: 400 });
  const list = await readClients();
  const c = { id: newId(), name, settings: req.body.settings || {}, marketplace: req.body.marketplace || 'US', createdAt: new Date().toISOString() };
  list.push(c); await writeClients(list); await fsp.mkdir(periodDir(c.id), { recursive: true });
  res.json(c);
}));
app.put('/api/clients/:cid', adminOnly, wrap(async (req, res) => {
  const list = await readClients(); const c = list.find((x) => x.id === req.params.cid); if (!c) throw notFound();
  if (req.body.name) c.name = String(req.body.name).trim().slice(0, 80);
  if (req.body.settings && typeof req.body.settings === 'object') c.settings = req.body.settings;
  if (req.body.marketplace) c.marketplace = String(req.body.marketplace).slice(0, 8);
  await writeClients(list); res.json(c);
}));
app.delete('/api/clients/:cid', adminOnly, wrap(async (req, res) => {
  if (!validId(req.params.cid)) throw notFound();
  const list = await readClients(); const i = list.findIndex((x) => x.id === req.params.cid); if (i < 0) throw notFound();
  list.splice(i, 1); await writeClients(list);
  await fsp.rm(periodDir(req.params.cid), { recursive: true, force: true });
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
  out.sort((a, b) => String(b.end || b.uploadedAt).localeCompare(String(a.end || a.uploadedAt)));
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
  try { res.json(await readPeriod(req.params.cid, req.params.pid)); } catch { throw notFound('Period not found'); }
}));
app.post('/api/clients/:cid/periods', adminOnly, wrap(async (req, res) => {
  const list = await readClients(); if (!list.find((x) => x.id === req.params.cid)) throw notFound('Client not found');
  const b = req.body || {};
  if (!b.bulk) throw Object.assign(new Error('A bulk file is required'), { status: 400 });
  const p = { id: newId(), label: String(b.label || '').slice(0, 80), start: b.start || '', end: b.end || '', uploadedAt: new Date().toISOString(), uploadedBy: req.user.u,
    files: b.files || {}, bulk: b.bulk, st: b.st || null, summary: b.summary || null, decisions: {}, ai: null };
  await fsp.mkdir(periodDir(req.params.cid), { recursive: true });
  await writePeriod(req.params.cid, p); await updateIndex(req.params.cid, p);
  res.json(meta(p));
}));
app.patch('/api/clients/:cid/periods/:pid', adminOnly, wrap(async (req, res) => {
  if (!validId(req.params.cid) || !validId(req.params.pid)) throw notFound();
  const p = await readPeriod(req.params.cid, req.params.pid).catch(() => { throw notFound(); });
  ['decisions', 'ai', 'label', 'summary', 'notes', 'applied'].forEach((k) => { if (req.body[k] !== undefined) p[k] = req.body[k]; });
  await writePeriod(req.params.cid, p); await updateIndex(req.params.cid, p);
  res.json({ ok: true });
}));
app.delete('/api/clients/:cid/periods/:pid', adminOnly, wrap(async (req, res) => {
  if (!validId(req.params.cid) || !validId(req.params.pid)) throw notFound();
  await fsp.rm(path.join(periodDir(req.params.cid), req.params.pid + '.json.gz'), { force: true });
  await updateIndex(req.params.cid, req.params.pid, true);
  res.json({ ok: true });
}));

// ---------------------------------------------------------------- AI (OpenAI)
app.post('/api/ai', adminOnly, wrap(async (req, res) => {
  if (!OPENAI_API_KEY) throw Object.assign(new Error('OPENAI_API_KEY is not configured on the server'), { status: 400 });
  const { context, mode } = req.body || {};
  const sys = mode === 'client'
    ? 'You are a senior Amazon PPC strategist at PrimeAMZ, an Amazon advertising agency. Write a polished, client-facing executive summary of this bi-weekly Sponsored Products review. Plain, confident business English. Structure: a 2-sentence headline, then "What happened" (3-4 bullets with numbers), "What we are changing" (3-5 bullets tied to the action plan), and "What to expect next cycle" (2 bullets). Use only numbers from the data. No markdown tables, no emojis, under 280 words.'
    : 'You are a senior Amazon PPC strategist. Review the account data and give the account manager a sharp internal diagnosis: the 5 most important problems or opportunities, ranked, each with the specific evidence from the data and the concrete action to take in Amazon Ads. Flag any recommendation in the action plan you would NOT apply, and why. Use only numbers from the data. Under 350 words, bullets.';
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${OPENAI_API_KEY}` },
    body: JSON.stringify({ model: OPENAI_MODEL, temperature: 0.4, messages: [{ role: 'system', content: sys }, { role: 'user', content: 'Account data (JSON):\n' + JSON.stringify(context).slice(0, 60000) }] }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error((j.error && j.error.message) || `OpenAI error ${r.status}`), { status: 502 });
  res.json({ text: j.choices && j.choices[0] && j.choices[0].message ? j.choices[0].message.content : '', model: j.model });
}));

ensureDirs().then(() => app.listen(PORT, () => console.log(`PrimeAMZ dashboard on :${PORT} (data: ${DATA_DIR})`)));
