'use strict';
const L = require('../lib/shared');

module.exports = L.wrap(async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  L.clearSession(req, res);
  res.status(200).json({ ok: true });
});
