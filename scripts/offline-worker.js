/* global cacheName, assets */
// scripts/web-build.cjs prepends the build-specific cache name and static file list.
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(cacheName);
  await cache.addAll(assets.map(path => new Request(path, { cache: 'reload', redirect: 'error' })));
  await self.skipWaiting();
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith('gakko-') && key !== cacheName) await caches.delete(key);
  }
  await self.clients.claim();
})()));

async function navigation(request) {
  let page;
  try {
    page = await fetch(request);
  } catch {
    page = await (await caches.open(cacheName)).match('/');
  }
  if (!page) return Response.error();
  // WebKit rejects navigation responses with a redirect history, including cached
  // HTML with a final status of 200. A fresh response has no previous URL list.
  if (page.status !== 200) return page;
  const headers = new Headers(page.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  headers.delete('transfer-encoding');
  return new Response(await page.arrayBuffer(), { headers });
}

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    if (!url.pathname.includes('.')) event.respondWith(navigation(request));
    return;
  }
  // Expo requests literal @ and [id]; Cloudflare redirects those to encoded paths.
  const path = url.pathname.replace(/[@\[\]]/g, encodeURIComponent);
  if (path !== '/' && assets.includes(path)) {
    event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(path)) || fetch(request)));
  }
});
