import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { localFile } from '../src/data/localFile.ts';

test('a saved page is parsed without mounting scripts or forms in the live document', t => {
  const dom = new JSDOM('<main>App</main>', { runScripts: 'dangerously' });
  t.after(() => dom.window.close());
  const doc = dom.window.document;
  const html = `<main class="kt-content"><div class="kt-portlet"><h3>Schedule for today</h3>
    <div class="alert"><div class="alert-text">Schedule for today is empty</div></div></div>
    <script>document.body.innerHTML='replaced'</script><form><input value="hidden"></form></main>`;
  assert.deepEqual(localFile('dashboard', html, false, doc), { kind: 'dashboard', schedule: [] });
  assert.equal(doc.body.innerHTML, '<main>App</main>');
  assert.throws(() => localFile('dashboard', html + '<input type="password">', false, doc), /FORMAT/);
  assert.throws(() => localFile('grades', html, false, doc), /UNSUPPORTED_MARKUP/);
  assert.throws(() => localFile('fees', html, false, doc), /FORMAT/);
});

test('a local calendar derives Monday and rejects mixed weeks and undated empty lists', t => {
  const dom = new JSDOM();
  t.after(() => dom.window.close());
  const lesson = { date: '2026-12-20T00:00:00', startTime: '09:00:00', endTime: '10:00:00', subjectName: 'Example', subjectCode: 'EX', groupName: '', classType: '', room: '', isRemote: false };
  const read = (rows: unknown[]) => localFile('week', JSON.stringify(rows), false, dom.window.document);
  const data = read([lesson]);
  assert.ok(data.kind === 'week' && data.weekStart === '2026-12-14');
  assert.throws(() => read([]), /FORMAT/);
  assert.throws(() => read([lesson, { ...lesson, date: '2026-12-21T00:00:00' }]), /UNSUPPORTED_MARKUP/);
});
