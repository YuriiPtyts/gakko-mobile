import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keyedRecords, matchesSearch, normalizeSearch } from '../src/data/listSearch.ts';
import type { Announcement, Grade } from '../src/data/models.ts';

test('English-keyboard queries match Polish names, codes and combined search terms', () => {
  assert.equal(normalizeSearch('  ŁÓDŹ ĄĘŚĆŃŻŹ  '), 'lodz aescnzz');
  assert.equal(matchesSearch('  lodz   lukasz ', 'Matematyka Łódź', 'Łukasz Example'), true);
  assert.equal(matchesSearch('żółć', 'ZOLC'), true);
  assert.equal(matchesSearch('EX-42', 'Example', 'ex-42'), true);
  assert.equal(matchesSearch('   ', 'Example'), true);
  assert.equal(matchesSearch('lodz missing', 'Łódź'), false);
  assert.equal(matchesSearch('.*', 'Anything'), false);
  assert.equal(matchesSearch('e\u0301', 'é'), true);
});

test('announcement search includes title, author and expanded body, without altering text', () => {
  const item: Announcement = { title: 'Ważny termin', author: 'Łukasz', body: 'Dokumenty do środy.', links: [] };
  const before = JSON.stringify(item);
  assert.equal(matchesSearch('termin srody', item.title, item.author, item.body), true);
  assert.equal(matchesSearch('lukasz', item.title, item.author, item.body), true);
  assert.equal(JSON.stringify(item), before);
});

test('expanded-row identities survive reorder and inserts, and never deduplicate assessments', () => {
  const a: Grade = { course: 'Example A', code: 'A', grade: '4', assessment: 'Exam', hours: '30', date: '01.06.2026', lecturer: 'Example', semester: '1' };
  const b: Grade = { ...a, course: 'Example B' };
  const old = keyedRecords([a, b]);
  const refreshed = keyedRecords([{ ...a, course: 'Inserted' }, { ...b }, { ...a }]);
  assert.equal(old[0].key, refreshed[2].key);
  assert.equal(old[1].key, refreshed[1].key);
  const duplicates = keyedRecords([a, { ...a }, b]);
  assert.equal(duplicates.length, 3);
  assert.notEqual(duplicates[0].key, duplicates[1].key);
  assert.notEqual(keyedRecords([{ ...a, grade: '5' }])[0].key, old[0].key);
  assert.equal(keyedRecords([{ ...b, ...a }])[0].key, old[0].key);
});

test('announcement identity cannot move expansion to a different item after refresh', () => {
  const a: Announcement = { title: 'A', author: 'Example', body: 'First body', links: [] };
  const b: Announcement = { ...a, title: 'B' };
  const old = keyedRecords([a, b]);
  assert.equal(keyedRecords([b, a])[1].key, old[0].key);
  assert.notEqual(keyedRecords([{ ...a, body: 'Updated body' }])[0].key, old[0].key);
});
