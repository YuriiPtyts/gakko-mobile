import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lessonTime, nextClass } from '../src/data/nextClass.ts';
const lesson = (time: string, course = 'Example') => ({ time, course, details: 'Room A101' });

test('accepts verified start-only seconds and complete same-day ranges, never invented end times', () => {
  assert.deepEqual(lessonTime('10:15:00'), { start: 36900, end: null });
  assert.deepEqual(lessonTime('9:00 – 10:30'), { start: 32400, end: 37800 });
  for (const time of ['24:00', '10:60', '10:15:60', '09:00 - 08:00', '09:00 - ?', 'tomorrow', '9am', '09:00-10:00-11:00']) {
    assert.equal(lessonTime(time), null, time);
  }
});

test('selects the nearest future class across unsorted records in Warsaw time', () => {
  const now = Date.parse('2026-12-14T08:30:01Z'); // 09:30 Warsaw
  const result = nextClass([lesson('12:15:00'), lesson('10:15:00'), lesson('09:00:00')], now, now);
  assert.equal(result.kind, 'next');
  if (result.kind === 'next') { assert.equal(result.lesson.time, '10:15:00'); assert.equal(result.startsInMinutes, 45); }
});

test('only explicit end times permit happening-now labels, including overlapping classes', () => {
  const now = Date.parse('2026-12-14T08:30:00Z');
  assert.equal(nextClass([lesson('09:00:00')], now, now).kind, 'no-later-starts');
  const active = nextClass([lesson('09:00–10:00'), lesson('09:15–09:45')], now, now);
  assert.equal(active.kind, 'current');
  if (active.kind === 'current') assert.equal(active.lessons.length, 2);
  assert.equal(nextClass([lesson('09:00–09:30')], now, now).kind, 'no-later-starts');
});

test('stale days, unknown formats and empty days cannot produce a fake next class', () => {
  const now = Date.parse('2026-12-14T12:00:00Z');
  assert.equal(nextClass([lesson('15:00')], now - 86400000, now).kind, 'stale');
  assert.equal(nextClass([lesson('15:00')], null, now).kind, 'stale');
  assert.equal(nextClass([lesson('15:00'), lesson('unrecognized')], now, now).kind, 'unknown');
  assert.equal(nextClass([], now, now).kind, 'empty');
});

test('Warsaw summer time and midnight are handled without the phone timezone', () => {
  const summer = Date.parse('2026-06-01T07:00:00Z');
  const result = nextClass([lesson('09:30:00')], summer, summer);
  assert.equal(result.kind, 'next');
  if (result.kind === 'next') assert.equal(result.startsInMinutes, 30);
  const midnight = Date.parse('2026-12-14T23:00:00Z');
  assert.equal(nextClass([lesson('23:30')], midnight - 1000, midnight).kind, 'stale');
});
