// Serve the exported build only, including its Cloudflare headers and SPA fallback.
const { createServer } = require('node:http');
const { readFileSync, readdirSync } = require('node:fs');
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', webmanifest: 'application/manifest+json', png: 'image/png', ico: 'image/x-icon', ttf: 'font/ttf', woff2: 'font/woff2' };
const files = new Map();
for (const path of readdirSync('dist', { recursive: true })) {
  const type = path.split('.').pop();
  if (Object.hasOwn(types, type)) files.set('/' + path, { type: types[type], bytes: readFileSync('dist/' + path) });
}
const headers = Object.fromEntries(readFileSync('dist/_headers', 'utf8').split('/sw.js')[0].trim().split('\n').slice(1).map(line => {
  const i = line.indexOf(':');
  return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
}));
createServer((req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { return res.writeHead(400).end(); }
  const item = files.get(path) ?? (!path.includes('.') && files.get('/index.html'));
  if (!item) return res.writeHead(404).end();
  res.writeHead(200, { ...headers, 'Content-Type': item.type, 'Cache-Control': 'no-cache' });
  res.end(item.bytes);
}).listen(8789, '127.0.0.1');
