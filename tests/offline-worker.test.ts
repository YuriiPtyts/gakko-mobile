import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('../scripts/offline-worker.js', import.meta.url), 'utf8');
const origin = 'https://example.org';

for (const online of [true, false]) {
  test(`Safari gets a fresh navigation response ${online ? 'online' : 'offline'} even after an upstream redirect`, async () => {
    const body = new Response('Home', { headers: { 'content-security-policy': "default-src 'self'", 'content-encoding': 'br' } });
    Object.defineProperty(body, 'redirected', { value: true });
    let handle!: (event: object) => void;
    runInNewContext(script, {
      URL, Response, Headers, cacheName: 'test', assets: ['/', '/%40expo/%5Bid%5D.js'],
      self: { location: { origin }, addEventListener(name: string, fn: typeof handle) { if (name === 'fetch') handle = fn; } },
      caches: { open: async () => ({ match: async (path: string) => path === '/' ? body : new Response(path) }) },
      fetch: async () => { if (!online) throw new Error('offline'); return body; },
    });
    function request(path: string, mode: string) {
      let result: Promise<Response> | undefined;
      handle({ request: { url: origin + path, method: 'GET', mode }, respondWith(value: Promise<Response>) { result = value; } });
      return result;
    }
    const response = await request('/service/edux', 'navigate');
    assert.ok(response);
    assert.equal(response.redirected, false);
    assert.equal(response.headers.get('content-security-policy'), "default-src 'self'");
    assert.equal(response.headers.has('content-encoding'), false);
    assert.equal(await response.text(), 'Home');
    assert.equal(await (await request('/@expo/[id].js', 'cors'))?.text(), '/%40expo/%5Bid%5D.js');
    assert.equal(request('/index.html', 'navigate'), undefined);
  });
}
