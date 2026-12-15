import assert from 'node:assert/strict';
import { test } from 'node:test';
import { services } from '../src/data/services.ts';
import { servicePaths } from '../src/data/serviceReads.ts';
import { parseService } from '../src/data/parseService.ts';
import { JSDOM } from 'jsdom';
import { dictionaries } from '../src/i18n/messages.ts';

test('the hub includes every top-level service in the supplied sidebar, with translated destinations', () => {
  const ids = ['dashboard', 'bonsai', 'edux', 'regulations', 'deanery', 'classes', 'petitions', 'appointments', 'survey', 'internships', 'mobility', 'diploma', 'schedule', 'helpdesk', 'software', 'email', 'suggester', 'recruitment'];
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
