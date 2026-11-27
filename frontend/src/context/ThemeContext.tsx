import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { resolveClubTheme, type ResolvedClubTheme } from '@/utils/color';
import { readJson, writeJson } from '@/utils/storage';
import { useClub } from './ClubContext';

export type Appearance = 'light' | 'dark';

/** Doit correspondre au script en ligne d'index.html, qui l'applique avant le premier affichage. */
const APPEARANCE_KEY = 'stativo:appearance:v1';

const isAppearance = (v: unknown): v is Appearance => v === 'light' || v === 'dark';

interface ThemeContextValue {
  club: ResolvedClubTheme;
  appearance: Appearance;
  setAppearance: (a: Appearance) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/**
 * Applique l'apparence (claire par défaut) et les couleurs du club choisi sous forme de
 * variables CSS. Les composants n'utilisent que des jetons, jamais de valeurs propres à un club.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const { club } = useClub();
  const theme = useMemo(() => resolveClubTheme(club?.colors), [club?.colors]);
  const [appearance, setAppearanceState] = useState<Appearance>(() => readJson(APPEARANCE_KEY, isAppearance) ?? 'light');

  const setAppearance = useCallback((a: Appearance) => {
    writeJson(APPEARANCE_KEY, a);
    setAppearanceState(a);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = appearance;
    // La barre du navigateur mobile prend la même teinte de club que l'en-tête de l'app.
    const bar = club ? (appearance === 'dark' ? theme.tintDark : theme.tintLight) : appearance === 'dark' ? '#000000' : '#F5F6F8';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bar);
  }, [appearance, club, theme]);

  useLayoutEffect(() => {
    const s = document.documentElement.style;
    s.setProperty('--club-primary', theme.primary);
    s.setProperty('--club-secondary', theme.secondary);
    s.setProperty('--club-accent-light', theme.accentLight);
    s.setProperty('--club-on-accent-light', theme.onAccentLight);
    s.setProperty('--club-accent-dark', theme.accentDark);
    s.setProperty('--club-on-accent-dark', theme.onAccentDark);
    s.setProperty('--club-band-1-light', theme.bandLight[0]);
    s.setProperty('--club-band-2-light', theme.bandLight[1]);
    s.setProperty('--club-band-1-dark', theme.bandDark[0]);
    s.setProperty('--club-band-2-dark', theme.bandDark[1]);
  }, [theme]);

  const value = useMemo(() => ({ club: theme, appearance, setAppearance }), [theme, appearance, setAppearance]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}
