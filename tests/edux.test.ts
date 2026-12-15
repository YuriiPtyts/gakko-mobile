import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { ReadOnlyClient } from '../src/data/ReadOnlyClient.ts';
import { localFile } from '../src/data/localFile.ts';

const list = `<main class="kt-content"><table id="tab_semester_table_1"><thead><tr><th>Course</th></tr></thead>
  <tbody><tr><td><a class="kt-user-card-v2__name" href="/edux/42">Networks<span class="kt-badge">1 New</span></a></td></tr></tbody></table></main>`;
const menu = `<nav class="kt-aside-menu"><a href="/edux/42">Course</a><a href="/edux/42/materials">Files</a>
  <a href="/edux/42/tests">Tests<span class="kt-badge">1</span></a><a href="/edux/42/edit">Edit</a></nav>`;
const page = (body: string) => `${menu}<main class="kt-content">${body}</main>`;
const files = page(`<a class="nav-link" href="#v-pills-home">Main</a><div class="tab-pane" id="v-pills-home">
  <div class="kt-widget4__item"><a class="kt-widget4__username" href="/edux/42/materials/download/7">Notes</a><p class="kt-widget4__text">Notes.pdf</p></div>
  <div class="kt-widget4__item"><a class="kt-widget4__username" href="/edux/99/materials/download/8">Other</a></div></div>`);
const exams = page(`<div class="kt-widget--user-profile-3"><div class="kt-widget__top"><div class="kt-widget__pic">90%</div>
  <span class="kt-widget__username">Example test</span><div class="kt-widget__subhead">Completed</div>
  <div class="kt-widget__desc"><a class="btn" href="#" data-target="#active_test_list_4">Details</a></div></div>
  <div class="kt-widget__bottom"><div class="kt-widget__details"><span class="kt-widget__title">Duration</span><span class="kt-widget__value">00:25:00</span></div></div></div>
  <div class="modal" id="active_test_list_4"><table><tbody><tr><td>12 Dec</td><td></td><td></td><td>90%</td><td>
    <a href="/edux/42/tests/4/result/12">Result</a><a href="/edux/42/tests/4/start">Start</a><a href="/edux/42/tests/8/result/12">Other</a></td></tr></tbody></table></div>`);

test('Edux reads only listed courses and advertised modules, and never starts a test', async t => {
  const dom = new JSDOM('', { url: 'https://gakko.pjwstk.edu.pl/dashboard', runScripts: 'outside-only' });
  const client = new ReadOnlyClient(script => dom.window.eval(script), 'edux-test');
  t.after(() => { client.disconnect(); dom.window.close(); });
  const calls: string[] = [];
  const pages = [list, page(''), files, exams];
  Object.assign(dom.window, {
    ReactNativeWebView: { postMessage: (raw: string) => client.receive(raw, dom.window.location.href) },
    fetch: async (path: string, options: RequestInit) => {
      calls.push(`${options.method} ${path}`);
      return new Response(pages.shift());
    },
  });
  client.connect();
  const read = (id?: number, section?: 'materials' | 'tests') => client.read('courseList', undefined, false, id, section);
  await assert.rejects(read(42), /UNSUPPORTED_MARKUP/);
  assert.deepEqual((await read()).rows, [{ title: 'Networks', details: '', badge: '1 New', courseId: 42 }]);
  await assert.rejects(read(43), /UNSUPPORTED_MARKUP/);
  await assert.rejects(read(42, 'tests'), /UNSUPPORTED_MARKUP/);
  assert.deepEqual((await read(42)).rows, [{ title: 'materials', details: '' }, { title: 'tests', details: '1' }]);
  const materials = (await read(42, 'materials')).rows;
  assert.equal(materials[0].folder, 'Main');
  assert.equal(materials[0].path, '/edux/42/materials/download/7');
  assert.equal(materials[1].path, undefined);
  const exam = (await read(42, 'tests')).rows[0];
  assert.equal(exam.score, '90%');
  assert.equal(exam.details, 'Completed\nDuration: 00:25:00');
  assert.deepEqual(exam.results, [{ path: '/edux/42/tests/4/result/12', label: '12 Dec · 90%' }]);
  client.disconnect(); client.connect();
  await assert.rejects(read(42, 'tests'), /UNSUPPORTED_MARKUP/);
  assert.deepEqual(calls, ['GET /edux', 'GET /edux/42', 'GET /edux/42/materials', 'GET /edux/42/tests']);
});

test('web imports enforce course identity and keep test starts out of results', t => {
  const dom = new JSDOM();
  t.after(() => dom.window.close());
  const read = (id: number) => localFile('courseList', exams, false, dom.window.document, { id, section: 'tests' });
  assert.throws(() => read(43), /UNSUPPORTED_MARKUP/);
  assert.doesNotMatch(JSON.stringify(read(42)), /start|\/tests\/8/);
});
