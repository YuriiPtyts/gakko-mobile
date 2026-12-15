import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { parseService } from '../src/data/parseService.ts';
import { ReadOnlyClient } from '../src/data/ReadOnlyClient.ts';
import { localFile } from '../src/data/localFile.ts';

const course = { classId: 31, subjectName: 'Design', subjectCode: 'DS', classType: 'Lab', groupName: 'A',
  markedMeetings: 6, totalMeetings: 15, absentCount: 1, excusedCount: 2, cancelledCount: 1, subjectPassed: false };
const history = { student: { sNumber: 'private' }, records: [1, 2, 4, undefined, 77].map(statusId => ({
  date: '2026-12-07T00:00:00', startTime: '10:15:00', endTime: '11:45:00', statusId,
})) };
const parse = (data: unknown, pl = false) => parseService('attendance', JSON.stringify(data), pl, () => { throw new Error('Unexpected HTML'); });

test('upcoming meetings exclude past sessions even when they have no marks', () => {
  const row = parse([{ ...course, pastMeetings: 11, nextClassDate: '2026-12-18T00:00:00', room: 'A/101', startTime: '08:30:00', endTime: '10:00:00' }]).rows[0];
  assert.equal(row.title, 'DS – Design');
  assert.deepEqual(row.meeting, { type: 'Lab', group: 'A', date: '2026-12-18', room: 'A/101', time: '08:30 – 10:00', upcoming: 4 });
});

test('saved Classes cards retain visible counts and location without inventing a semester total', t => {
  const dom = new JSDOM();
  t.after(() => dom.window.close());
  const card = `<main class="kt-content"><button class="flex-col"><div><div>EX – Example</div><div><span>Group A</span><div>Tutorial</div></div>
    <div class="italic">Friday, 12/18</div><div><span>08:30 – 10:00</span><div>A/101</div></div></div>
    <div class="mt-auto"><span>Present: 10</span><span>Absence: 1</span><span>Upcoming: 4</span></div></button></main>`;
  for (const html of [card, card.replace('Present:', 'Obecność:').replace('Absence:', 'Nieobecność:').replace('Upcoming:', 'Przyszłe zajęcia:')]) {
    const data = localFile('attendance', html, false, dom.window.document);
    assert.ok(data.kind === 'attendance');
    assert.equal(data.rows[0].attendance?.marked, 11);
    assert.equal(data.rows[0].attendance?.total, null);
    assert.equal(data.rows[0].meeting?.upcoming, 4);
    assert.equal(data.rows[0].meeting?.room, 'A/101');
  }
  assert.throws(() => localFile('attendance', '<main class="kt-content">Calendar</main>', false, dom.window.document), /FORMAT/);
});

test('only marked meetings contribute to attendance, and invalid counts fail closed', () => {
  assert.deepEqual(parse([course]).rows[0].attendance, { classId: 31, present: 3, absent: 1, excused: 2, cancelled: 1, marked: 6, total: 15 });
  for (const fields of [{ classId: 0 }, { markedMeetings: 2 }, { absentCount: -1 }, { totalMeetings: 3 }, { excusedCount: 0.5 }]) {
    assert.throws(() => parse([{ ...course, ...fields }]), /UNSUPPORTED_MARKUP/);
  }
  assert.deepEqual(parse(history).rows.map(r => r.details), ['Present', 'Absent', 'Present (late)', 'Not marked', 'Other GAKKO status']);
  assert.equal(parse(history, true).rows[2].details, 'Obecność (spóźnienie)');
  assert.doesNotMatch(JSON.stringify(parse(history)), /private|sNumber/);
});

test('meeting history is a GET limited to classes in the active session’s semester list', async t => {
  const dom = new JSDOM('', { url: 'https://gakko.pjwstk.edu.pl/dashboard', runScripts: 'outside-only' });
  const client = new ReadOnlyClient(script => dom.window.eval(script), 'attendance-test');
  t.after(() => { client.disconnect(); dom.window.close(); });
  const calls: string[] = [];
  Object.assign(dom.window, {
    ReactNativeWebView: { postMessage: (raw: string) => client.receive(raw, dom.window.location.href) },
    fetch: async (path: string, options: RequestInit) => {
      calls.push(`${options.method} ${path}`);
      if (path.includes('/assessment-rules/')) return Response.json(path.endsWith('/published')
        ? { subjectName: 'Design', text: '<p>Submit a portfolio</p><script>private</script>', teacherLogin: 'private' }
        : { totalItems: 1, items: [{ subjectName: 'Design', classId: 32, publicationStatus: 'published', publishedAt: '2026-12-01', groups: 'A', classMode: 'Full time', classType: 'Lab' }] });
      return Response.json(path.endsWith('/semester-classes') ? [course] : history);
    },
  });
  client.connect();
  const read = (id: number) => client.read('attendance', undefined, false, id);
  await assert.rejects(read(31), /UNSUPPORTED_MARKUP/);
  const semester = await client.read('attendance');
  assert.equal(semester.rows[0].attendance?.present, 3);
  await assert.rejects(read(32), /UNSUPPORTED_MARKUP/);
  const details = await read(31);
  assert.equal(details.rows[0].title, '2026-12-07 · 10:15–11:45');
  assert.equal(details.rows[3].details, 'Not marked');
  await assert.rejects(client.read('assessmentRules', undefined, false, 31), /UNSUPPORTED_MARKUP/);
  await client.read('assessmentRules');
  await assert.rejects(read(32), /UNSUPPORTED_MARKUP/);
  const rule = await client.read('assessmentRules', undefined, false, 32);
  assert.deepEqual(rule.rows, [{ title: 'Design', details: 'Submit a portfolio' }]);
  client.disconnect();
  client.connect();
  await assert.rejects(read(31), /UNSUPPORTED_MARKUP/);
  await assert.rejects(client.read('assessmentRules', undefined, false, 32), /UNSUPPORTED_MARKUP/);
  assert.deepEqual(calls, ['GET /apiv2/api/attendance/student/semester-classes', 'GET /apiv2/api/attendance/student/31/attendance',
    'GET /apiv2/api/assessment-rules/student/classes?page=1&pageSize=25', 'GET /apiv2/api/assessment-rules/student/classes/32/published']);
});
