import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { ReadOnlyClient, readScript } from '../src/data/ReadOnlyClient.ts';
import { localFile } from '../src/data/localFile.ts';
import type { ScheduleQuery } from '../src/data/serviceReads.ts';

const week = '2026-12-14';
const lesson = { date: '2026-12-18T00:00:00', startTime: '10:15:00', endTime: '11:45:00', subjectName: 'Example', subjectCode: 'EX',
  building: 'B', room: 'B201', groupName: 'A', classType: 'Tutorial', isReservation: false, scheduleEntryId: 55, studentCount: 30 };

test('student schedule uses its own week, search and selected teacher/group GETs', async t => {
  const dom = new JSDOM('', { url: 'https://gakko.pjwstk.edu.pl/dashboard', runScripts: 'outside-only' });
  const client = new ReadOnlyClient(script => dom.window.eval(script), 'schedule');
  t.after(() => { client.disconnect(); dom.window.close(); });
  const calls: string[] = [];
  Object.assign(dom.window, {
    ReactNativeWebView: { postMessage: (raw: string) => client.receive(raw, dom.window.location.href) },
    fetch: async (path: string, opts: RequestInit) => {
      calls.push(`${opts.method} ${path}`);
      return Response.json(path.includes('/targets?') ? [{ id: 42, displayName: 'Example', description: 'Test' }] : [lesson]);
    },
  });
  client.connect();
  const read = (query: ScheduleQuery) => client.read('studentSchedule', undefined, false, undefined, undefined, query);
  const data = await read({ week });
  assert.deepEqual(data.rows[0], { title: 'EX – Example', details: 'Tutorial', slot: { date: '2026-12-18', start: '10:15', end: '11:45', building: 'B', room: 'B201', group: 'A' } });
  await assert.rejects(read({ search: 'a', type: 2 }), /UNSUPPORTED_MARKUP/);
  assert.throws(() => readScript('studentSchedule', 1, 'schedule', undefined, false, undefined, undefined, { week: '2026-12-15' }), /UNSUPPORTED_MARKUP/);
  for (const type of [2,3] as const) {
    const target = { type, id: 42 };
    await assert.rejects(read({ week, target }), /UNSUPPORTED_MARKUP/);
    assert.equal((await read({ search: 'A&B', type })).rows[0].targetId, 42);
    assert.equal((await read({ week, target })).rows[0].slot?.room, 'B201');
  }
  client.disconnect(); client.connect();
  await assert.rejects(read({ week, target: { type: 3, id: 42 } }), /UNSUPPORTED_MARKUP/);
  assert.deepEqual(calls, [`GET /apiv2/api/student-schedule/week?weekStartDate=${week}`, ...[2,3].flatMap(type => [
    `GET /apiv2/api/student-schedule/targets?search=A%26B&targetType=${type}`,
    `GET /apiv2/api/student-schedule/browse/week?weekStartDate=${week}&targetType=${type}&targetId=42`,
  ])]);
});

test('saved schedule accepts empty weeks and reservations, rejects mixed weeks and invalid entries', t => {
  const dom = new JSDOM();
  t.after(() => dom.window.close());
  const read = (rows: unknown[]) => localFile('studentSchedule', JSON.stringify(rows), true, dom.window.document);
  assert.deepEqual(read([]), { kind: 'studentSchedule', rows: [] });
  assert.match(JSON.stringify(read([{ ...lesson, isReservation: true, subjectName: '', subjectCode: '' }])), /Rezerwacja/);
  for (const fields of [{ date: '2026-12-21T00:00:00' }, { date: '2026-02-31T00:00:00' }, { endTime: '08:00:00' }, { isReservation: 1 }]) {
    assert.throws(() => read([lesson, { ...lesson, ...fields }]));
  }
});
