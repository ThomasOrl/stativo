import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { setFormatLocale } from '@/utils/format';
import { readJson, writeJson } from '@/utils/storage';
import { en, type Messages } from './en';
import { es } from './es';
import { fr } from './fr';

export type Language = 'en' | 'fr' | 'es';
export const LANGUAGES: Record<Language, Messages> = { en, fr, es };
export const LANGUAGE_ORDER: Language[] = ['fr', 'en', 'es'];

const STORAGE_KEY = 'stativo:language:v1';
const isLanguage = (v: unknown): v is Language => v === 'en' || v === 'fr' || v === 'es';

/** D'abord le choix enregistré, puis les langues de l'appareil, puis l'anglais. */
function detectLanguage(): Language {
  const saved = readJson(STORAGE_KEY, isLanguage);
  if (saved) return saved;
  const prefs = typeof navigator !== 'undefined' ? (navigator.languages ?? [navigator.language]) : [];
  for (const tag of prefs) {
    const base = tag?.slice(0, 2).toLowerCase();
    if (isLanguage(base)) return base;
  }
  return 'en';
}

interface I18nValue {
  lang: Language;
  t: Messages;
  setLang: (l: Language) => void;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(detectLanguage);
  const t = LANGUAGES[lang];
  // Les dates et les nombres suivent la langue de l'interface ; on la règle avant le rendu des enfants.
  setFormatLocale(t.locale);

  const setLang = useCallback((l: Language) => {
    writeJson(STORAGE_KEY, l);
    setLangState(l);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(() => ({ lang, t, setLang }), [lang, t, setLang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
