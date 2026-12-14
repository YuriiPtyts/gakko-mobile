import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { safeBrowserUrl, WEEKLY_TIMETABLE_URL } from '../src/data/browserLinks.ts';
import { parsePortalDocument } from '../src/data/parsePortalDocument.ts';
import { ReadOnlyClient } from '../src/data/ReadOnlyClient.ts';

test('only explicit safe HTTPS destinations and the inspected weekly login are handoff candidates', () => {
  assert.equal(safeBrowserUrl(WEEKLY_TIMETABLE_URL), WEEKLY_TIMETABLE_URL);
  assert.equal(safeBrowserUrl('/files/example.pdf?id=42', 'https://gakko.pja.edu.pl'), 'https://gakko.pja.edu.pl/files/example.pdf?id=42');
  assert.equal(safeBrowserUrl('https://example.org/news#section'), 'https://example.org/news#section');
  for (const unsafe of ['#', '#placeholder', 'javascript:alert(1)', 'data:text/html,test', 'file:///test', 'http://example.org',
    'https://user:password@example.org', 'https://localhost/test', 'https://localhost./test', 'https://test.localhost/test', 'https://127.0.0.1/test', 'https://example.org:8080',
    '/Account/Logout', '/%41ccount/Logout', '/delete/42', '/files/a.pdf?access_token=secret', '/files/a.pdf?sessionId=secret',
    '/files/a.pdf?SAMLResponse=secret', '/files/a.pdf?action=delete', 'https://example.org/#access_token=secret', 'https://example.org/\\evil']) {
    assert.equal(safeBrowserUrl(unsafe), null, unsafe);
  }
  assert.equal(safeBrowserUrl('/file.pdf', 'https://evil.invalid'), null);
});

test('announcement anchors are inert, deduplicated and resolved against the actual trusted portal, ignoring HTML base tags', t => {
  const dom = new JSDOM(`<base href="https://evil.invalid"><div class="kt-content"><div class="kt-widget--project-1">
    <a class="kt-widget__title" href="#">Example notice</a><span class="kt-widget__desc">Example author</span>
    <div class="kt-widget__text"><a href="/files/example.pdf?id=42" download>Example attachment</a>
    <a href="/files/example.pdf?id=42">Duplicate</a><a href="https://example.org/news">More information</a>
    <a href="javascript:alert(1)">Unsafe</a><a href="/Account/Logout">Logout</a><a href="?token=secret">Secret</a>
    <form><a href="https://example.org/form">Hidden form</a></form></div></div></div>`);
  t.after(() => dom.window.close());
  const result = parsePortalDocument(dom.window.document, 'announcements', 'https://gakko.pja.edu.pl');
  assert.equal(result.kind, 'announcements');
  if (result.kind === 'announcements') assert.deepEqual(result.announcements[0].links, [
    { label: 'Example attachment', url: 'https://gakko.pja.edu.pl/files/example.pdf?id=42' },
    { label: 'More information', url: 'https://example.org/news' },
  ]);
});

test('malformed or unsafe bridge links cannot populate native state', async t => {
  const client = new ReadOnlyClient(() => {}, 'links-test');
  t.after(() => client.disconnect());
  client.connect();
  const pending = client.read('announcements');
  const result = (links: unknown) => JSON.stringify({ type: 'response', channel: 'links-test', id: 1, resource: 'announcements', ok: true,
    data: { kind: 'announcements', announcements: [{ title: 'Example', author: '', body: 'Text', links }] } });
  const origin = 'https://gakko.pjwstk.edu.pl/dashboard';
  for (const links of [undefined, 'not a list', [{ label: 'Unsafe', url: 'javascript:alert(1)' }], [{ label: 'Relative', url: '/file.pdf' }],
    [{ label: '', url: 'https://example.org' }], Array.from({ length: 21 }, () => ({ label: 'Too many', url: 'https://example.org/' }))]) {
    assert.equal(client.receive(result(links), origin), false);
  }
  assert.equal(client.receive(result([{ label: 'Example link', url: 'https://example.org/' }]), origin), true);
  assert.equal((await pending).announcements[0].links[0].url, 'https://example.org/');
  client.disconnect();
});
