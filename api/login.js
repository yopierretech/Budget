'use strict';
const L = require('../lib/shared');

module.exports = L.wrap(async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const b = L.body(req, res); if (!b) return;
  const name = L.normName(b.username);
  const pw = String(b.password || '');
  const bad = () => res.status(401).json({ error: 'שם משתמש או סיסמה שגויים' });
  if (!name || !pw || pw.length > 200) return bad();

  const fk = 'f:' + name;
  const fails = Number((await L.cmd('GET', fk)) || 0);
  if (fails >= 8) return res.status(429).json({ error: 'יותר מדי ניסיונות. נסה שוב בעוד 15 דקות' });

  const raw = await L.cmd('GET', 'u:' + name);
  let u = null;
  try { u = raw ? JSON.parse(raw) : null; } catch (e) { u = null; }
  // מחשבים גיבוב גם כשהמשתמש לא קיים, כדי שלא ניתן יהיה לנחש שמות לפי זמן התגובה
  const h = await L.hash(pw, u ? Buffer.from(u.salt, 'base64') : Buffer.alloc(16));
  const ok = u && L.safeEq(h, Buffer.from(u.hash, 'base64'));
  if (!ok) {
    const n = await L.cmd('INCR', fk);
    if (Number(n) === 1) await L.cmd('EXPIRE', fk, 900);
    return bad();
  }
  if (fails) await L.cmd('DEL', fk);
  L.setSession(req, res, { id: u.id, name: u.name });
  res.status(200).json({ user: { id: u.id, name: u.name } });
});
