import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dictionaries, resolveLanguage, translate, type MessageKey } from '../src/i18n/messages.ts';
import { scheduleDate } from '../src/data/scheduleDate.ts';

test('English is available without changing the university account language', () => {
  assert.equal(resolveLanguage('en-US'), 'en');
  assert.equal(resolveLanguage('pl-PL'), 'pl');
  assert.equal(resolveLanguage('PL_pl'), 'pl');
  assert.equal(resolveLanguage('ja-JP'), 'en');
  assert.equal(resolveLanguage(undefined), 'en');
  assert.equal(translate('en', 'signIn'), 'Sign in with PJATK');
  assert.equal(translate('pl', 'signIn'), 'Zaloguj przez PJATK');
});

test('both languages cover the same whole messages and interpolation fields', () => {
  assert.deepEqual(Object.keys(dictionaries.en).sort(), Object.keys(dictionaries.pl).sort());
  for (const key of Object.keys(dictionaries.en) as MessageKey[]) {
    const fields = (value: string) => [...value.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
    assert.deepEqual(fields(dictionaries.en[key]), fields(dictionaries.pl[key]), key);
    const parameters = Object.fromEntries(fields(dictionaries.en[key]).map(field => [field, 'Example']));
    assert.doesNotMatch(translate('en', key, parameters), /\{\w+\}/);
    assert.doesNotMatch(translate('pl', key, parameters), /\{\w+\}/);
  }
});

test('content values are preserved while surrounding interface labels are translated', () => {
  assert.equal(translate('en', 'lecturerValue', { value: 'Łukasz Example' }), 'Lecturer: Łukasz Example');
  assert.equal(translate('en', 'gradesCount', { count: 24 }), 'Grades (24)');
});

test('translated schedule dates keep the university timezone', () => {
  const time = Date.parse('2026-12-14T23:30:00Z');
  assert.match(scheduleDate(time, time, 'en-GB').label, /Tuesday.*15 December/i);
  assert.match(scheduleDate(time, time, 'pl-PL').label, /wtorek.*15 grudnia/i);
});
