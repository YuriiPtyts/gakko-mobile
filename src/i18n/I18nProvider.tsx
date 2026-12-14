import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { locales, translate, type Language, type MessageKey } from './messages';
import { readLanguagePreference, writeLanguagePreference } from './languagePreference';
import { preferenceStorage } from './preferenceStorage';

type I18nState = {
  language: Language; locale: string; setLanguage: (language: Language) => void;
  storageError: boolean;
  t: (key: MessageKey, parameters?: Record<string, string | number>) => string;
};
const Context = createContext<I18nState | null>(null);

export function I18nProvider({ children }: PropsWithChildren) {
  const [preference, setPreference] = useState(() => {
    let locale: string | undefined;
    try { locale = Intl.DateTimeFormat().resolvedOptions().locale; } catch { /* English fallback. */ }
    return readLanguagePreference(preferenceStorage, locale);
  });
  const { language, storageError } = preference;
  const value = useMemo(() => ({ language, storageError, locale: locales[language],
    setLanguage: (next: Language) => setPreference({ language: next, storageError: !writeLanguagePreference(preferenceStorage, next) }),
    t: (key: MessageKey, parameters?: Record<string, string | number>) => translate(language, key, parameters),
  }), [language, storageError]);
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const previous = document.documentElement.lang;
    document.documentElement.lang = locales[language];
    return () => { document.documentElement.lang = previous; };
  }, [language]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useI18n() {
  const context = useContext(Context);
  if (!context) throw new Error('I18nProvider is missing');
  return context;
}
