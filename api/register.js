'use strict';
const crypto = require('crypto');
const L = require('../lib/shared');

module.exports = L.wrap(async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const b = L.body(req, res); if (!b) return;
  if (process.env.ALLOW_SIGNUP === 'false') return res.status(403).json({ error: 'ההרשמה סגורה כרגע' });
  const invite = process.env.INVITE_CODE;
  if (invite && String(b.invite || '').trim() !== invite) return res.status(403).json({ error: 'קוד ההזמנה שגוי' });
  const name = L.normName(b.username);
  if (!name) return res.status(400).json({ error: 'שם משתמש: 3 עד 30 תווים, אותיות, ספרות, נקודה, מקף או קו תחתון' });
  const pw = String(b.password || '');
  if (pw.length < 6 || pw.length > 200) return res.status(400).json({ error: 'הסיסמה חייבת להכיל לפחות 6 תווים' });
  const salt = crypto.randomBytes(16);
  const h = await L.hash(pw, salt);
  const id = crypto.randomUUID();
  const ok = await L.cmd('SET', 'u:' + name, JSON.stringify({ id, name, salt: salt.toString('base64'), hash: h.toString('base64') }), 'NX');
  if (!ok) return res.status(409).json({ error: 'שם המשתמש כבר תפוס' });
  L.setSession(req, res, { id, name });
  res.status(201).json({ user: { id, name } });
});
