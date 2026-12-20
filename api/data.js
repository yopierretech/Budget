'use strict';
const L = require('../lib/shared');

const arr = (v) => (Array.isArray(v) ? v : []);

module.exports = L.wrap(async (req, res) => {
  const s = L.session(req);
  if (!s) return res.status(401).json({ error: 'לא מחובר' });
  const key = 'd:' + s.u;

  const read = async () => {
    const raw = await L.cmd('GET', key);
    try { return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  };

  if (req.method === 'GET') {
    const cur = await read();
    return res.status(200).json(cur ? { rev: cur.rev, data: cur.data } : { rev: 0, data: null });
  }

  if (req.method === 'PUT') {
    const b = L.body(req, res); if (!b) return;
    const d = b.data;
    if (!d || typeof d !== 'object' || Array.isArray(d)) return res.status(400).json({ error: 'נתונים לא תקינים' });
    const clean = { buffer: Math.max(0, Number(d.buffer) || 0), income: arr(d.income), expenses: arr(d.expenses), goals: arr(d.goals) };
    if (JSON.stringify(clean).length > 400000) return res.status(413).json({ error: 'יותר מדי נתונים' });
    const cur = await read();
    const rev = cur ? cur.rev : 0;
    if (Number(b.rev) !== rev) return res.status(409).json({ error: 'conflict', rev, data: cur ? cur.data : null });
    await L.cmd('SET', key, JSON.stringify({ rev: rev + 1, data: clean, t: Date.now() }));
    return res.status(200).json({ rev: rev + 1 });
  }

  res.status(405).json({ error: 'method' });
});
