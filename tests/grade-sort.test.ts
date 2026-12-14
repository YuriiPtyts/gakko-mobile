import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gradeDate, sortGrades } from '../src/data/gradeSort.ts';
import type { Grade } from '../src/data/models.ts';
const row = (course: string, date: string) => ({ item: { course, date, code: '', grade: '5', assessment: 'Exam', hours: '30', lecturer: '', semester: '1' } satisfies Grade, key: course });

test('grade dates support actual Polish dates and ISO dates, rejecting ambiguous or impossible dates', () => {
  assert.equal(gradeDate('14.12.2026'), Date.UTC(2026, 11, 14));
  assert.equal(gradeDate('2026-12-14'), gradeDate('14.12.2026'));
  assert.equal(gradeDate('29.02.2024'), Date.UTC(2024, 1, 29));
  for (const date of ['29.02.2026', '31.04.2026', '12/14/26', '', '—', '2026-13-01']) assert.equal(gradeDate(date), null);
});

test('sorts without mutating portal order, retaining duplicates and unknown dates', () => {
  const rows = [row('B', '01.06.2026'), row('A', '03.06.2026'), row('Unknown', '—'), row('Duplicate', '01.06.2026')];
  const keys = (value: typeof rows) => value.map(r => r.key);
  assert.deepEqual(keys(sortGrades(rows, 'newest', 'en-GB')), ['A', 'B', 'Duplicate', 'Unknown']);
  assert.deepEqual(keys(sortGrades(rows, 'oldest', 'en-GB')), ['B', 'Duplicate', 'A', 'Unknown']);
  assert.deepEqual(keys(sortGrades(rows, 'course', 'en-GB')), ['A', 'B', 'Duplicate', 'Unknown']);
  assert.deepEqual(keys(sortGrades(rows, 'portal', 'en-GB')), ['B', 'A', 'Unknown', 'Duplicate']);
  assert.deepEqual(keys(rows), ['B', 'A', 'Unknown', 'Duplicate']);
});
