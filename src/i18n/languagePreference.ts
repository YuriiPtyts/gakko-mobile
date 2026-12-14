import { resolveLanguage, type Language } from './messages.ts';

export const LANGUAGE_KEY = 'gakko.interface-language.v1';
export type PreferenceStorage = { getItemSync: (key: string) => string | null; setItemSync: (key: string, value: string) => void };

export function readLanguagePreference(storage: PreferenceStorage, locale?: string): { language: Language; storageError: boolean } {
  try {
    const stored = storage.getItemSync(LANGUAGE_KEY);
    return { language: stored === 'en' || stored === 'pl' ? stored : resolveLanguage(locale), storageError: false };
  } catch { return { language: resolveLanguage(locale), storageError: true }; }
}

export function writeLanguagePreference(storage: PreferenceStorage, language: Language): boolean {
  if (language !== 'en' && language !== 'pl') return false;
  try { storage.setItemSync(LANGUAGE_KEY, language); return true; }
  catch { return false; }
}
