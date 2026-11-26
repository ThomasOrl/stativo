import { createContext, useContext, useLayoutEffect, useMemo, type ReactNode } from 'react';
import { resolveClubTheme, type ResolvedClubTheme } from '@/utils/color';
import { useClub } from './ClubContext';

const ThemeContext = createContext<ResolvedClubTheme | null>(null);

/**
 * Applies the selected club's colours as CSS variables. Components only use
 * the --club-* tokens, so no club-specific value is ever hardcoded in them.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const { club } = useClub();
  const theme = useMemo(() => resolveClubTheme(club?.colors), [club?.colors]);

  useLayoutEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--club-primary', theme.primary);
    root.setProperty('--club-secondary', theme.secondary);
    root.setProperty('--club-accent', theme.accent);
    root.setProperty('--club-on-accent', theme.onAccent);
  }, [theme]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useClubTheme(): ResolvedClubTheme {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useClubTheme must be used inside <ThemeProvider>');
  return ctx;
}
