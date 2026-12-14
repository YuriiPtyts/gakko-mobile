import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { ReadError, ReadOnlyClient, readScript } from '../src/data/ReadOnlyClient.ts';
import { parsePortalDocument } from '../src/data/parsePortalDocument.ts';
import type { Resource } from '../src/data/models.ts';

test('native grade loading issues only the verified authenticated GET and returns typed fields', async t => {
  const dom = new JSDOM('<div class="kt-content"></div>', { url: 'https://gakko.pjwstk.edu.pl/dashboard', runScripts: 'outside-only' });
  t.after(() => dom.window.close());
  const calls: { path: string; method: string; credentials: string }[] = [];
  Object.defineProperty(dom.window, 'AbortController', { value: AbortController });
  Object.defineProperty(dom.window, 'fetch', { value: async (path: string, options: RequestInit) => {
    calls.push({ path, method: options.method!, credentials: options.credentials! });
    return new Response(`<table id="grades_history_table"><thead><tr><td>Przedmiot</td><td>Ocena</td>
      <td>Forma zaliczenia</td><td>Ilość godzin</td><td>Data zaliczenia</td><td>Prowadzący</td><td>Semestr</td><td>IdSemestr</td>
      </tr></thead><tbody></tbody></table>`);
  } });
  const client = new ReadOnlyClient(script => dom.window.eval(script), 'test-channel');
  t.after(() => client.disconnect());
  Object.defineProperty(dom.window, 'ReactNativeWebView', { value: {
    postMessage: (data: string) => client.receive(data, dom.window.location.href),
  } });
  client.connect();
  assert.deepEqual(await client.read('grades'), { kind: 'grades', grades: [] });
  assert.deepEqual(calls, [{ path: '/deanery/grades-history', method: 'GET', credentials: 'same-origin' }]);
});

test('arbitrary URLs and mutation operations cannot enter the request transport', async () => {
  const scripts: string[] = [];
  const client = new ReadOnlyClient(script => scripts.push(script), 'channel');
  client.connect();
  for (const resource of ['/settings', 'https://evil.invalid', 'logout', '__proto__']) {
    await assert.rejects(client.read(resource as Resource), /UNSUPPORTED_MARKUP/);
    assert.throws(() => readScript(resource as Resource, 1, 'channel'), /UNSUPPORTED_MARKUP/);
  }
  assert.deepEqual(scripts, []);
  client.disconnect();
});

test('foreign, mismatched and malformed messages cannot populate native state', async () => {
  const client = new ReadOnlyClient(() => {}, 'channel');
  client.connect();
  const pending = client.read('grades');
  const message = { type: 'response', channel: 'channel', id: 1, resource: 'grades', ok: true, data: { kind: 'grades', grades: [] } };
  assert.equal(client.receive(JSON.stringify(message), 'https://evil.invalid/dashboard'), false);
  assert.equal(client.receive(JSON.stringify(message), 'https://gakko.pjwstk.edu.pl/signin-oidc'), false);
  assert.equal(client.receive(JSON.stringify({ ...message, channel: 'other' }), 'https://gakko.pjwstk.edu.pl/dashboard'), false);
  assert.equal(client.receive(JSON.stringify({ ...message, data: { kind: 'grades', grades: [{}] } }), 'https://gakko.pjwstk.edu.pl/dashboard'), false);
  client.disconnect('SESSION_EXPIRED');
  await assert.rejects(pending, /SESSION_EXPIRED/);
  assert.equal(client.receive(JSON.stringify(message), 'https://gakko.pjwstk.edu.pl/dashboard'), false);
});

test('an expired university session is not reported as empty grades', async t => {
  const dom = new JSDOM('', { url: 'https://gakko.pjwstk.edu.pl/dashboard', runScripts: 'outside-only' });
  t.after(() => dom.window.close());
  Object.defineProperty(dom.window, 'AbortController', { value: AbortController });
  Object.defineProperty(dom.window, 'fetch', { value: async () => ({ type: 'opaqueredirect', status: 0 }) });
  const client = new ReadOnlyClient(script => dom.window.eval(script), 'channel');
  t.after(() => client.disconnect());
  Object.defineProperty(dom.window, 'ReactNativeWebView', { value: { postMessage: (raw: string) => client.receive(raw, dom.window.location.href) } });
  client.connect();
  await assert.rejects(client.read('grades'), /SESSION_EXPIRED/);
});

test('Hermes bytecode function strings cannot break generated WebView requests', async () => {
  // Hermes synthesizes this representation when a function has no preserved source.
  // https://github.com/facebook/hermes/blob/main/lib/VM/JSLib/Function.cpp
  const original = Object.getOwnPropertyDescriptor(parsePortalDocument, 'toString');
  Object.defineProperty(parsePortalDocument, 'toString', {
    configurable: true,
    value: () => 'function parsePortalDocument(a0, a1) { [bytecode] }',
  });
  const dom = new JSDOM('', { url: 'https://gakko.pjwstk.edu.pl/dashboard', runScripts: 'outside-only' });
  Object.defineProperty(dom.window, 'AbortController', { value: AbortController });
  Object.defineProperty(dom.window, 'fetch', { value: async () => new Response(`<table id="grades_history_table"><thead><tr>${[
    'Przedmiot', 'Ocena', 'Forma zaliczenia', 'Ilość godzin', 'Data zaliczenia', 'Prowadzący', 'Semestr', 'IdSemestr',
  ].map(text => `<td>${text}</td>`).join('')}</tr></thead><tbody></tbody></table>`) });
  const client = new ReadOnlyClient(script => dom.window.eval(script), 'hermes-regression');
  Object.defineProperty(dom.window, 'ReactNativeWebView', { value: { postMessage: (raw: string) => client.receive(raw, dom.window.location.href) } });
  try {
    client.connect();
    assert.deepEqual(await client.read('grades'), { kind: 'grades', grades: [] });
  } finally {
    client.disconnect();
    dom.window.close();
    if (original) Object.defineProperty(parsePortalDocument, 'toString', original);
    else Reflect.deleteProperty(parsePortalDocument, 'toString');
  }
});

for (const stage of ['request', 'parse'] as const) {
  test(`a ${stage} failure reports its own diagnostic category`, async t => {
    const dom = new JSDOM('', { url: 'https://gakko.pjwstk.edu.pl/dashboard', runScripts: 'outside-only' });
    t.after(() => dom.window.close());
    Object.defineProperty(dom.window, 'AbortController', { value: AbortController });
    Object.defineProperty(dom.window, 'fetch', { value: async () => {
      if (stage === 'request') throw new TypeError('network unavailable');
      return new Response('<html></html>');
    } });
    if (stage === 'parse') Object.defineProperty(dom.window, 'DOMParser', { value: class {
      parseFromString() { throw new Error('parser runtime failure'); }
    } });
    const client = new ReadOnlyClient(script => dom.window.eval(script), 'diagnostic-test');
    t.after(() => client.disconnect());
    Object.defineProperty(dom.window, 'ReactNativeWebView', { value: { postMessage: (raw: string) => client.receive(raw, dom.window.location.href) } });
    client.connect();
    await assert.rejects(client.read('grades'), error => error instanceof ReadError && error.code === (stage === 'parse' ? 'PARSER_ERROR' : 'NETWORK'));
  });
}

for (const stage of ['fetch', 'body'] as const) {
  test(`the request deadline reports TIMEOUT during ${stage}, without leaking error text`, async t => {
    const dom = new JSDOM('', { url: 'https://gakko.pjwstk.edu.pl/dashboard', runScripts: 'outside-only' });
    t.after(() => dom.window.close());
    Object.defineProperty(dom.window, 'AbortController', { value: AbortController });
    const messages: string[] = [];
    const timers: number[] = [];
    Object.defineProperty(dom.window, 'setTimeout', { value: (callback: () => void, delay: number) => {
      timers.push(delay);
      queueMicrotask(callback);
      return 1;
    } });
    Object.defineProperty(dom.window, 'fetch', { value: async (_: string, options: RequestInit) => {
      const waitForAbort = () => new Promise<never>((_, reject) => {
        const abort = () => reject(new DOMException('private upstream details', 'AbortError'));
        if (options.signal?.aborted) abort();
        else options.signal?.addEventListener('abort', abort, { once: true });
      });
      if (stage === 'fetch') return waitForAbort();
      return { ok: true, headers: new Headers(), text: waitForAbort };
    } });
    const client = new ReadOnlyClient(script => dom.window.eval(script), 'deadline-test');
    t.after(() => client.disconnect());
    Object.defineProperty(dom.window, 'ReactNativeWebView', { value: { postMessage: (raw: string) => {
      messages.push(raw);
      client.receive(raw, dom.window.location.href);
    } } });
    client.connect();
    await assert.rejects(client.read('grades'), error => error instanceof ReadError && error.code === 'TIMEOUT');
    assert.deepEqual(timers, [15000]);
    assert.equal(messages.length, 1);
    assert.equal(JSON.parse(messages[0]).error, 'TIMEOUT');
    assert.doesNotMatch(messages[0], /private upstream details/);
  });
}
