import assert from 'node:assert/strict';
import { test } from 'node:test';
import { services } from '../src/data/services.ts';
import { servicePaths } from '../src/data/serviceReads.ts';
import { parseService } from '../src/data/parseService.ts';
import { JSDOM } from 'jsdom';
import { ReadOnlyClient } from '../src/data/ReadOnlyClient.ts';
import { dictionaries } from '../src/i18n/messages.ts';

test('the hub includes every top-level service in the supplied sidebar, with translated destinations', () => {
  const ids = ['dashboard', 'bonsai', 'edux', 'regulations', 'deanery', 'classes', 'student-schedule', 'petitions', 'appointments', 'survey', 'internships', 'mobility', 'diploma', 'schedule', 'helpdesk', 'software', 'email', 'suggester', 'recruitment'];
  assert.deepEqual(services.map(service => service.id), ids);
  assert.equal(new Set(services.map(service => service.id)).size, services.length);
  for (const service of services) {
    assert.ok(dictionaries.en[service.title]);
    assert.ok(dictionaries.pl[service.title]);
    assert.ok(service.destinations.length);
    for (const destination of service.destinations) {
      assert.ok(dictionaries.en[destination.label]);
      assert.ok(dictionaries.pl[destination.label]);
      assert.equal('url' in destination, false);
      if ('reader' in destination) assert.match(servicePaths[destination.reader], /^\/(?!\/)/);
      if ('route' in destination) assert.ok(['/', '/grades', '/announcements', '/timetable'].includes(destination.route));
    }
  }
});

const html = (source: string) => new JSDOM(source).window.document;

test('petition history continues on the same GET route when another page exists', async t => {
  const dom = new JSDOM('', { url: 'https://gakko.pjwstk.edu.pl/dashboard', runScripts: 'outside-only' });
  const client = new ReadOnlyClient(script => dom.window.eval(script), 'history');
  t.after(() => { client.disconnect(); dom.window.close(); });
  const calls: string[] = [];
  Object.assign(dom.window, {
    ReactNativeWebView: { postMessage: (raw: string) => client.receive(raw, dom.window.location.href) },
    fetch: async (path: string, options: RequestInit) => {
      calls.push(`${options.method} ${path}`);
      const items = Array.from({ length: calls.length === 1 ? 10 : 1 }, () => ({ petitionType: 'Leave', petitionStatus: 'Pending', submittedAt: '2026-12-15' }));
      return Response.json({ items, totalCount: 11 });
    },
  });
  client.connect();
  const result = await client.read('submittedPetitions');
  assert.equal(result.rows.length, 11);
  assert.deepEqual(calls, [1,2].map(n => `GET /apiv2/api/petitions/my/submitted?pageNumber=${n}&pageSize=10`));
});

test('personal data shows student numbers and visible fields without masked values or external images', () => {
  const source = `<main class="kt-content"><span class="kt-widget__username">Example Student</span>
    <div class="kt-widget__media"><img src="https://example.org/private"></div>
    <table><tbody><tr><td>Index</td><td>123</td></tr></tbody></table>
    <div class="kt-widget12__info"><span class="kt-widget12__desc">Pierwsze imię</span><span class="kt-widget12__value">Example</span></div>
    <div class="kt-widget12__info"><span class="kt-widget12__desc">Numer PESEL</span><span class="kt-widget12__value blurred">private</span></div>
    <div class="kt-widget12__info"><span class="kt-widget12__desc">Bank account</span><span class="kt-widget12__value">private</span></div></main>`;
  const { rows } = parseService('personalData', source, false, html);
  assert.deepEqual(rows.map(r => [r.title, r.details]), [['Example Student',''], ['Index','123'], ['First name','Example'], ['PESEL','Hidden'], ['Bank account','Hidden']]);
  assert.doesNotMatch(JSON.stringify(rows), /private/);
});

test('contact form only reads the two designated contact fields', () => {
  const source = `<main class="kt-content"><div class="form-group"><input disabled type=email value="example@example.org">
    <input type=number id=phone-number value="123"><input id=deanery-password value="secret"></div></main>`;
  assert.deepEqual(parseService('contactDetails', source, false, html).rows.map(r => r.details), ['example@example.org', '123']);
});

test('contact details preserve columns without revealing masked or form values', () => {
  const source = `<main class="kt-content"><table><thead><tr></tr><tr><th>Account</th><th>Recovery</th><th>Email</th></tr></thead>
    <tbody><tr><td>Student</td><td class="blurred">private</td><td>mail@example.org<input value="secret"></td></tr></tbody></table></main>`;
  assert.deepEqual(parseService('contactDetails', source, false, html).rows, [{ title: 'Student', details: 'Email: mail@example.org' }]);
  assert.throws(() => parseService('contactDetails', '<main class="kt-content"></main>', false, html), /UNSUPPORTED_MARKUP/);
});

test('financial summaries exclude bank identifiers and reject missing amounts', () => {
  const body = JSON.stringify({ balance: -4, unpaidChargesAmount: 4, upcomingPaymentsInOneMonth: 0, individualPaymentsAccountNumber: 'private' });
  const result = parseService('fees', body, false, html);
  assert.equal(result.rows.length, 3);
  assert.doesNotMatch(JSON.stringify(result), /private/);
  assert.throws(() => parseService('fees', '{}', true, html), /UNSUPPORTED_MARKUP/);
});

test('pending lists distinguish a real empty response from an unknown record shape', () => {
  assert.deepEqual(parseService('myTheses', '[]', true, html).rows, []);
  assert.throws(() => parseService('myTheses', '[{"unknown":true}]', true, html), /UNSUPPORTED_MARKUP/);
  assert.throws(() => parseService('submittedPetitions', '{"items":[]}', true, html), /UNSUPPORTED_MARKUP/);
});

test('petition directory extracts visible instructions without applicants, controls or scripts', () => {
  const body = JSON.stringify({ applicant: { firstName: 'private' }, manuals: [
    { visible: false, englishName: 'private' }, { visible: true, englishName: 'Leave', polishName: 'Urlop',
      englishStudentManual: '<p>Part A</p><p>Part B</p><script>private</script>', polishStudentManual: 'Opis' },
  ] });
  assert.deepEqual(parseService('petitionManuals', body, false, html).rows, [{ title: 'Leave', details: 'Part A\nPart B' }]);
  assert.deepEqual(parseService('petitionManuals', body, true, html).rows, [{ title: 'Urlop', details: 'Opis' }]);
});

test('directories show category names, offices and active internship notices only', () => {
  const body = '<main class="kt-content"><select id="select-category"><option disabled>Choose</option><optgroup><option value="4">Email</option></optgroup></select></main>';
  assert.deepEqual(parseService('helpTopics', body, false, html).rows, [{ title: 'Email', details: '' }]);
  assert.deepEqual(parseService('appointmentOffices', '[{"name":"Office","id":42}]', false, html).rows, [{ title: 'Office', details: '' }]);
  const studies = JSON.stringify([{ name: 'Art', departmentHasLock: true, departmentLockAnnouncementEng: '<b>Closed</b>' }, { name: 'IT', departmentHasLock: false, departmentLockAnnouncementEng: 'old' }]);
  assert.deepEqual(parseService('internshipStudies', studies, false, html).rows.map(r => r.details), ['Restrictions\nClosed', '']);
});
