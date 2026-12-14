import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { locales, resolveLanguage, translate, type Language, type MessageKey } from './messages';

type I18nState = {
  language: Language; locale: string; setLanguage: (language: Language) => void;
  t: (key: MessageKey, parameters?: Record<string, string | number>) => string;
};
const Context = createContext<I18nState | null>(null);

export function I18nProvider({ children }: PropsWithChildren) {
  const [language, setLanguage] = useState<Language>(() => {
    try { return resolveLanguage(Intl.DateTimeFormat().resolvedOptions().locale); }
    catch { return 'en'; }
  });
  const value = useMemo(() => ({ language, locale: locales[language], setLanguage,
    t: (key: MessageKey, parameters?: Record<string, string | number>) => translate(language, key, parameters),
  }), [language]);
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
