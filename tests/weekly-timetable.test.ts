import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { parseWeeklyTimetable } from '../src/data/parseWeeklyTimetable.ts';
import { currentWeek, addDays, isWeekStart } from '../src/data/weekDates.ts';
import { ReadOnlyClient, readScript } from '../src/data/ReadOnlyClient.ts';

const row = { classId: 123, date: '2026-12-14T00:00:00', startTime: '10:15:00', endTime: '11:45:00', subjectName: 'Example course',
  subjectCode: 'EX', groupName: 'Example group', room: 'A101', classType: 'Lecture', isRemote: false, subjectPassed: false };

test('the verified attendance week contract becomes bounded native records, not account identifiers', () => {
  const result = parseWeeklyTimetable([row], '2026-12-14');
  assert.deepEqual(result, { kind: 'week', weekStart: '2026-12-14', lessons: [{ date: '2026-12-14', course: 'Example course', code: 'EX',
    start: '10:15:00', end: '11:45:00', group: 'Example group', room: 'A101', classType: 'Lecture', remote: false }] });
  assert.doesNotMatch(JSON.stringify(result), /classId|subjectPassed/);
  assert.deepEqual(parseWeeklyTimetable([], '2026-12-14').lessons, []);
});

test('changed JSON, impossible times and records outside the requested week fail closed', () => {
  for (const value of [{ data: [] }, null, [null], [{ ...row, date: '2026-12-21T00:00:00' }], [{ ...row, date: '2026-02-31T00:00:00' }],
    [{ ...row, startTime: '25:00:00' }], [{ ...row, endTime: '09:00:00' }], [{ ...row, isRemote: 'false' }], [{ ...row, subjectName: '' }],
    Array.from({ length: 1001 }, () => row)]) assert.throws(() => parseWeeklyTimetable(value, '2026-12-14'), /UNSUPPORTED_MARKUP/);
  assert.throws(() => parseWeeklyTimetable([], '2026-12-15'), /UNSUPPORTED_MARKUP/);
});

test('week selection uses Warsaw Mondays, including midnight, DST and year boundaries', () => {
  assert.equal(currentWeek(Date.parse('2026-12-13T23:30:00Z')), '2026-12-14');
  assert.equal(currentWeek(Date.parse('2026-12-13T22:30:00Z')), '2026-12-07');
  assert.equal(currentWeek(Date.parse('2026-06-07T22:30:00Z')), '2026-06-08');
  assert.equal(addDays('2026-12-28', 7), '2027-01-04');
  assert.equal(addDays('2026-03-23', 7), '2026-03-30');
  for (const invalid of ['2026-12-15', '2026-02-31', '2026-12-14&method=POST', 'tomorrow', '', undefined]) assert.equal(isWeekStart(invalid), false);
});

test('weekly loading uses exactly the observed GET and its validated date parameter', async t => {
  const dom = new JSDOM('', { url: 'https://gakko.pjwstk.edu.pl/dashboard', runScripts: 'outside-only' });
  t.after(() => dom.window.close());
  const calls: string[] = [];
  Object.defineProperty(dom.window, 'AbortController', { value: AbortController });
  Object.defineProperty(dom.window, 'fetch', { value: async (path: string, options: RequestInit) => {
    calls.push(path);
    assert.equal(options.method, 'GET');
    assert.equal(options.credentials, 'same-origin');
    assert.equal(options.redirect, 'manual');
    return new Response(JSON.stringify([row]), { headers: { 'content-type': 'application/json' } });
  } });
  const client = new ReadOnlyClient(script => dom.window.eval(script), 'week-test');
  t.after(() => client.disconnect());
  Object.defineProperty(dom.window, 'ReactNativeWebView', { value: { postMessage: (raw: string) => client.receive(raw, dom.window.location.href) } });
  client.connect();
  const result = await client.read('week', '2026-12-14');
  assert.equal(result.lessons[0].room, 'A101');
  assert.deepEqual(calls, ['/apiv2/api/attendance/student/week?weekStartDate=2026-12-14']);
  for (const invalid of [undefined, '2026-12-15', '2026-12-14&action=delete']) {
    await assert.rejects(client.read('week', invalid), /UNSUPPORTED_MARKUP/);
    assert.throws(() => readScript('week', 1, 'channel', invalid), /UNSUPPORTED_MARKUP/);
  }
  await assert.rejects(client.read('grades', '2026-12-14'), /UNSUPPORTED_MARKUP/);
  assert.equal(calls.length, 1);
});

test('a response for another week cannot populate the selected timetable', async t => {
  const client = new ReadOnlyClient(() => {}, 'week-identity');
  t.after(() => client.disconnect());
  client.connect();
  const pending = client.read('week', '2026-12-14');
  const message = (weekStart: string) => JSON.stringify({ type: 'response', channel: 'week-identity', id: 1, resource: 'week', ok: true, data: { kind: 'week', weekStart, lessons: [] } });
  assert.equal(client.receive(message('2026-12-21'), 'https://gakko.pjwstk.edu.pl/dashboard'), false);
  assert.equal(client.receive(message('2026-12-14'), 'https://gakko.pjwstk.edu.pl/dashboard'), true);
  assert.equal((await pending).weekStart, '2026-12-14');
});
