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
const worker = fs.readFileSync('scripts/offline-worker.js', 'utf8');
const hash = crypto.createHash('sha256').update(worker);
for (const path of assets) hash.update(path).update(fs.readFileSync('dist' + path));
const version = hash.digest('hex').slice(0, 16);
fs.writeFileSync('dist/sw.js', `const cacheName = 'gakko-${version}';
// Cloudflare redirects /index.html to /. A cached redirect cannot serve a navigation.
const assets = ${JSON.stringify(assets.map(path => path === '/index.html' ? '/' : path.split('/').map(encodeURIComponent).join('/')))};
${worker}`);
