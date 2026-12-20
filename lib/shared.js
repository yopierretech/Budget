'use strict';
// כלי עזר משותפים לפונקציות ה-API: מסד נתונים (Upstash Redis דרך REST), סיסמאות וסשנים.
const crypto = require('crypto');
const { promisify } = require('util');
const scrypt = promisify(crypto.scrypt);

const COOKIE = 'bud_session';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 ימים
const IS_PROD = !!process.env.VERCEL;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 16) return s;
  if (IS_PROD) throw new Error('SESSION_SECRET_MISSING');
  return 'dev-only-secret-not-for-production';
}

/* ---------- מסד נתונים ---------- */
const REST_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REST_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

// זיכרון מקומי לפיתוח בלבד. בפרודקשן המערכת מסרבת לעבוד בלי מסד נתונים אמיתי.
const mem = new Map();
function memGet(k) {
  const e = mem.get(k);
  if (!e) return null;
  if (e.exp && e.exp < Date.now()) { mem.delete(k); return null; }
  return e;
}
function memCmd(a) {
  const op = String(a[0]).toUpperCase();
  if (op === 'GET') { const e = memGet(a[1]); return e ? e.v : null; }
  if (op === 'SET') {
    let nx = false, ex = 0;
    for (let i = 3; i < a.length; i++) {
      const o = String(a[i]).toUpperCase();
      if (o === 'NX') nx = true;
      if (o === 'EX') ex = Number(a[++i]);
    }
    if (nx && memGet(a[1])) return null;
    mem.set(a[1], { v: String(a[2]), exp: ex ? Date.now() + ex * 1000 : 0 });
    return 'OK';
  }
  if (op === 'INCR') {
    const e = memGet(a[1]);
    const n = (e ? Number(e.v) : 0) + 1;
    mem.set(a[1], { v: String(n), exp: e ? e.exp : 0 });
    return n;
  }
  if (op === 'EXPIRE') {
    const e = memGet(a[1]);
    if (!e) return 0;
    e.exp = Date.now() + Number(a[2]) * 1000;
    return 1;
  }
  if (op === 'DEL') return mem.delete(a[1]) ? 1 : 0;
  throw new Error('unsupported command ' + op);
}

async function cmd(...args) {
  if (REST_URL && REST_TOKEN) {
    const r = await fetch(REST_URL, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + REST_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify(args)
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) throw new Error(j.error || 'redis ' + r.status);
    return j.result;
  }
  if (IS_PROD) throw new Error('DB_NOT_CONFIGURED');
  return memCmd(args);
}

/* ---------- סיסמאות ---------- */
const hash = (pw, salt) => scrypt(pw, salt, 64);
const safeEq = (a, b) => a.length === b.length && crypto.timingSafeEqual(a, b);

function normName(v) {
  const n = String(v || '').trim().toLowerCase();
  return /^[\p{L}\p{N}_.\-]{3,30}$/u.test(n) ? n : null;
}

/* ---------- סשנים (עוגיה חתומה) ---------- */
function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  return body + '.' + sig;
}
function unsign(token) {
  if (typeof token !== 'string') return null;
  const i = token.indexOf('.');
  if (i < 1) return null;
  const body = token.slice(0, i), sig = token.slice(i + 1);
  const exp = crypto.createHmac('sha256', secret()).update(body).digest('base64url');
  const a = Buffer.from(sig), b = Buffer.from(exp);
  if (!safeEq(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    return p && p.e > Date.now() ? p : null;
  } catch (e) { return null; }
}
function getCookie(req, name) {
  const h = req.headers.cookie || '';
  for (const part of h.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}
function secure(req) { return IS_PROD || req.headers['x-forwarded-proto'] === 'https'; }
function setSession(req, res, user) {
  const token = sign({ u: user.id, n: user.name, e: Date.now() + MAX_AGE * 1000 });
  res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE}${secure(req) ? '; Secure' : ''}`);
}
function clearSession(req, res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure(req) ? '; Secure' : ''}`);
}
function session(req) { return unsign(getCookie(req, COOKIE)); }

/* ---------- עטיפה ---------- */
function body(req, res) {
  const ct = String(req.headers['content-type'] || '');
  if (!ct.includes('application/json')) { res.status(415).json({ error: 'סוג תוכן לא נתמך' }); return null; }
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  if (!b || typeof b !== 'object' || Array.isArray(b)) { res.status(400).json({ error: 'בקשה לא תקינה' }); return null; }
  return b;
}
function wrap(fn) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try { await fn(req, res); }
    catch (e) {
      console.error(e);
      const msg = e.message === 'DB_NOT_CONFIGURED' ? 'מסד הנתונים עוד לא מחובר לפרויקט (ראה README)'
        : e.message === 'SESSION_SECRET_MISSING' ? 'חסר SESSION_SECRET בהגדרות הפרויקט (ראה README)'
        : 'שגיאת שרת';
      if (!res.headersSent) res.status(500).json({ error: msg });
    }
  };
}

module.exports = { cmd, hash, safeEq, normName, setSession, clearSession, session, body, wrap };
