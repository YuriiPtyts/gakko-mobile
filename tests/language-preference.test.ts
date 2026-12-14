import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LANGUAGE_KEY, readLanguagePreference, writeLanguagePreference } from '../src/i18n/languagePreference.ts';

test('only an explicit en/pl preference survives a restart and overrides runtime language', () => {
  const values = new Map<string, string>();
  const storage = { getItemSync: (key: string) => values.get(key) ?? null, setItemSync: (key: string, value: string) => { values.set(key, value); } };
  assert.equal(readLanguagePreference(storage, 'pl-PL').language, 'pl');
  assert.equal(writeLanguagePreference(storage, 'en'), true);
  assert.deepEqual(readLanguagePreference(storage, 'pl-PL'), { language: 'en', storageError: false });
  assert.deepEqual([...values], [[LANGUAGE_KEY, 'en']]);
  assert.equal(writeLanguagePreference(storage, 'pl'), true);
  assert.equal(readLanguagePreference(storage, 'en-US').language, 'pl');
});

test('corrupt preferences and denied storage never prevent startup or claim a successful save', () => {
  const invalid = { getItemSync: () => '{not a language}', setItemSync: () => {} };
  assert.deepEqual(readLanguagePreference(invalid, 'pl-PL'), { language: 'pl', storageError: false });
  const denied = { getItemSync: (): null => { throw new Error('denied'); }, setItemSync: () => { throw new Error('denied'); } };
  assert.deepEqual(readLanguagePreference(denied, 'en-GB'), { language: 'en', storageError: true });
  assert.equal(writeLanguagePreference(denied, 'pl'), false);
});
