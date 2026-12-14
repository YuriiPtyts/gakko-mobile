import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { logoutScript } from '../src/session/scripts.ts';

for (const scenario of ['success', 'offline', 'still-signed-in'] as const) {
  test(`logout reports ${scenario} accurately, without following an SSO redirect`, async t => {
    const dom = new JSDOM('', { url: 'https://gakko.pjwstk.edu.pl/dashboard', runScripts: 'outside-only' });
    t.after(() => dom.window.close());
    const paths: string[] = [];
    Object.defineProperty(dom.window, 'AbortController', { value: AbortController });
    Object.defineProperty(dom.window, 'fetch', { value: async (path: string, options: RequestInit) => {
      paths.push(path);
      assert.equal(options.method, 'GET');
      assert.equal(options.redirect, 'manual');
      if (scenario === 'offline') throw new Error('offline');
      if (path === '/dashboard' && scenario === 'still-signed-in') return { status: 200, type: 'basic' };
      return { status: 0, type: 'opaqueredirect' };
    } });
    const message = new Promise<{ type: string }>(resolve => Object.defineProperty(dom.window, 'ReactNativeWebView', {
      value: { postMessage: (raw: string) => resolve(JSON.parse(raw)) },
    }));
    dom.window.eval(logoutScript('channel', 3));
    assert.equal((await message).type, scenario === 'success' ? 'session-signed-out' : 'session-logout-error');
    assert.deepEqual(paths, scenario === 'offline' ? ['/Account/Logout'] : ['/Account/Logout', '/dashboard']);
  });
}
