import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scheduleDate } from '../src/data/scheduleDate.ts';

test('a cached timetable from yesterday is not labelled today after midnight in Warsaw', () => {
  const before = Date.parse('2026-12-14T22:59:00Z');
  const after = Date.parse('2026-12-14T23:01:00Z');
  assert.equal(scheduleDate(before, after).stale, true);
  assert.equal(scheduleDate(before, before).stale, false);
  assert.equal(scheduleDate(null, after).stale, false);
});
