const fs = require('node:fs');
const crypto = require('node:crypto');
const html = fs.readFileSync('dist/index.html', 'utf8');
if (!html.includes('</head>')) throw new Error('Missing Expo HTML head');
fs.writeFileSync('dist/index.html', html.replace('</head>', `
    <link rel="manifest" href="/manifest.webmanifest">
    <link rel="apple-touch-icon" href="/gakko-192.png">
    <meta name="theme-color" content="#ffffff">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-title" content="GAKKO">
    <script defer src="/install.js"></script>
  </head>`));

// Only cache files emitted by this build. No request URLs or student data enter the cache.
const assets = fs.readdirSync('dist', { recursive: true }).filter(file =>
  /\.(js|html|ttf|woff2?|png|webmanifest|ico)$/.test(file) && file !== 'sw.js'
).sort().map(file => '/' + file);
const hash = crypto.createHash('sha256');
for (const path of assets) hash.update(path).update(fs.readFileSync('dist' + path));
const version = hash.digest('hex').slice(0, 16);
fs.writeFileSync('dist/sw.js', `const cacheName = 'gakko-${version}';
// Cloudflare redirects /index.html to /. A cached redirect cannot serve a navigation.
const assets = ${JSON.stringify(assets.map(path => path === '/index.html' ? '/' : path))};
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(cacheName);
  await cache.addAll(assets.map(path => new Request(path, { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('gakko-') && key !== cacheName) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const path = event.request.mode === 'navigate' && event.request.destination === 'document' && !url.pathname.includes('.') ? '/' : url.pathname;
  if (assets.includes(path)) event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(path)) || fetch(event.request)));
});\n`);
