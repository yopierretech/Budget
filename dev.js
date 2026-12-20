'use strict';
// שרת פיתוח מקומי: node dev.js  ואז http://localhost:3000
// בלי משתני סביבה של מסד נתונים הוא שומר בזיכרון בלבד (הנתונים נמחקים כשהשרת נעצר).
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const routes = {};
for (const f of fs.readdirSync(path.join(__dirname, 'api'))) {
  if (f.endsWith('.js') && !f.startsWith('_')) routes['/api/' + f.slice(0, -3)] = require('./api/' + f);
}
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.json': 'application/json'
};

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (o) => { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(o)); };

  const handler = routes[url.pathname];
  if (handler) {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString();
      if (text && String(req.headers['content-type'] || '').includes('application/json')) {
        try { req.body = JSON.parse(text); } catch (e) { return res.status(400).json({ error: 'bad json' }); }
      }
      handler(req, res);
    });
    return;
  }
  let p = url.pathname === '/' ? '/index.html' : url.pathname;
  const file = path.join(__dirname, 'public', path.normalize(p));
  if (!file.startsWith(path.join(__dirname, 'public'))) return res.status(403).end();
  fs.readFile(file, (err, buf) => {
    if (err) return res.status(404).end('not found');
    res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
    res.end(buf);
  });
}).listen(PORT, () => console.log('http://localhost:' + PORT));
