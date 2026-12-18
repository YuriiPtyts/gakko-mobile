import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { localFile } from '../src/data/localFile.ts';
import { archiveHtml, universityPage } from '../src/data/safariArchive.ts';
import { servicePaths, type Reader } from '../src/data/serviceReads.ts';

test('web sign-in only opens GAKKO pages and never sends a user to an API or another host', () => {
  const home = 'https://gakko.pjwstk.edu.pl/dashboard';
  assert.equal(universityPage('week'), home);
  assert.equal(universityPage('grades'), 'https://gakko.pjwstk.edu.pl/deanery/grades-history');
  for (const [reader, path] of Object.entries(servicePaths)) {
    const url = new URL(universityPage(reader as Reader));
    assert.equal(url.origin, new URL(home).origin);
    assert.equal(url.pathname, reader === 'studentSchedule' ? '/attendance/my-student-schedule' : ['attendance', 'assessmentRules'].includes(reader) ? '/attendance/my-attendance' : path.startsWith('/apiv2/') ? '/dashboard' : path);
    assert.equal(url.search, '');
  }
});

test('Safari binary archives expose only the matching portal page, never subresources', () => {
  // Synthetic binary plist: one HTML main resource and one ignored subresource.
  const bytes = Uint8Array.from(Buffer.from('YnBsaXN0MDDSAQIDCl8QD1dlYk1haW5SZXNvdXJjZV8QD1dlYlN1YnJlc291cmNlc9MEBQYHCAlfEA9XZWJSZXNvdXJjZURhdGFfEBNXZWJSZXNvdXJjZU1JTUVUeXBlXldlYlJlc291cmNlVVJMTxARPGgxPlNjaGVkdWxlPC9oMT5ZdGV4dC9odG1sXxAlaHR0cHM6Ly9nYWtrby5wandzdGsuZWR1LnBsL2Rhc2hib2FyZKEL0QQMR2lnbm9yZWQIDR8xOEpgb4ONtbe6AAAAAAAAAQEAAAAAAAAADQAAAAAAAAAAAAAAAAAAAMI=', 'base64'));
  assert.equal(archiveHtml(bytes.buffer, 'dashboard'), '<h1>Schedule</h1>');
  assert.throws(() => archiveHtml(bytes.buffer, 'grades'), /FORMAT/);
  const host = Buffer.from(bytes).indexOf('gakko.pjwstk.edu.pl');
  bytes[host] = 'x'.charCodeAt(0);
  assert.throws(() => archiveHtml(bytes.buffer, 'dashboard'), /FORMAT/);
});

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

test('rendered archive tables reject missing content and redact student and masked columns', t => {
  const dom = new JSDOM();
  t.after(() => dom.window.close());
  const doc = dom.window.document;
  const table = `<main class="kt-content"><table><thead><tr><th>Student</th><th>Studies</th><th>Year</th><th>Term</th><th>Mode</th><th>Status</th><th>Decision</th></tr></thead><tbody><tr><td>private</td><td>Design</td><td>2026</td><td></td><td></td><td>Open</td><td class="blurred">private</td></tr></tbody></table></main>`;
  assert.deepEqual(localFile('myApplications', table, false, doc), { kind: 'myApplications', rows: [{ title: 'Design', details: 'Year: 2026\nStatus: Open' }] });
  assert.throws(() => localFile('appointmentArchive', table, false, doc), /FORMAT/);
  assert.throws(() => localFile('myApplications', '<main class="kt-content"></main>', false, doc), /FORMAT/);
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
