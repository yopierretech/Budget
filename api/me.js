'use strict';
const L = require('../lib/shared');

module.exports = L.wrap(async (req, res) => {
  const s = L.session(req);
  if (s) return res.status(200).json({ user: { id: s.u, name: s.n } });
  res.status(200).json({
    user: null,
    invite: !!process.env.INVITE_CODE,
    signup: process.env.ALLOW_SIGNUP !== 'false'
  });
});
