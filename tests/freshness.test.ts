import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatUpdatedTime, resourcesToRevalidate } from '../src/data/freshness.ts';

test('returning to the app revalidates stale loaded resources only, without duplicating requests', () => {
  const now = Date.parse('2026-12-14T12:00:00Z');
  const old = { data: {}, loading: false, updatedAt: now - 120000 };
  const unseen = { data: null, loading: false, updatedAt: null };
  assert.deepEqual(resourcesToRevalidate({ dashboard: old, grades: old, announcements: old }, now), ['dashboard', 'grades', 'announcements']);
  assert.deepEqual(resourcesToRevalidate({ dashboard: unseen, grades: unseen, announcements: unseen }, now), ['dashboard']);
  assert.deepEqual(resourcesToRevalidate({ dashboard: { ...old, loading: true }, grades: old, announcements: unseen }, now), ['grades']);
  const recent = { ...old, updatedAt: now - 30000 };
  assert.deepEqual(resourcesToRevalidate({ dashboard: recent, grades: recent, announcements: recent }, now), []);
});

test('crossing Warsaw midnight triggers a fresh timetable even after a short background interval', () => {
  const midnight = Date.parse('2026-12-14T23:00:10Z');
  const oldDay = { data: {}, loading: false, updatedAt: midnight - 20000 };
  assert.deepEqual(resourcesToRevalidate({ dashboard: oldDay, grades: oldDay, announcements: oldDay }, midnight), ['dashboard', 'grades', 'announcements']);
});

test('old update labels include their date and preserve Warsaw time in both languages', () => {
  const yesterday = Date.parse('2026-12-13T23:30:00Z');
  const today = Date.parse('2026-12-15T00:00:00Z');
  assert.match(formatUpdatedTime(yesterday, 'en-GB', today), /14 Dec 2026.*00:30/);
  assert.match(formatUpdatedTime(yesterday, 'pl-PL', today), /14 gru 2026.*00:30/);
  assert.equal(formatUpdatedTime(yesterday, 'en-GB', yesterday + 1000), '00:30');
});
