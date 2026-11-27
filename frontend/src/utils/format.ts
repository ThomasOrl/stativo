/** Les dates suivent la langue de l'interface (réglée par I18nProvider), dans le fuseau horaire de l'utilisateur. */
let LOCALE = 'en-GB';

export function setFormatLocale(locale: string) {
  LOCALE = locale;
}

export const formatDate = (iso: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Intl.DateTimeFormat(LOCALE, opts).format(new Date(iso));

export const formatLongDate = (iso: string) => formatDate(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const formatTime = (iso: string) => new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

/** « Décembre 2026 », avec une majuscule pour les titres (en français et en espagnol, les mois s'écrivent en minuscules). */
export function formatMonth(date: Date): string {
  const text = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' }).format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Noms des jours de la semaine, lundi en premier. Le 1er janvier 2024 était un lundi. */
export function weekdayNames(style: 'narrow' | 'short' | 'long'): string[] {
  const f = new Intl.DateTimeFormat(LOCALE, { weekday: style });
  return Array.from({ length: 7 }, (_, i) => f.format(new Date(2024, 0, 1 + i)));
}

export const formatToday = (now: Date) => new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' }).format(now);

export function formatRelative(iso: string, now = Date.now()): string {
  const diff = Math.round((now - new Date(iso).getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });
  if (diff < 45) return rtf.format(0, 'second');
  if (diff < 3600) return rtf.format(-Math.round(diff / 60), 'minute');
  if (diff < 86400) return rtf.format(-Math.round(diff / 3600), 'hour');
  return rtf.format(-Math.round(diff / 86400), 'day');
}

/** Âge compact pour les espaces réduits, dans la langue de l'interface (« maintenant », « 5 min », « 2 h »). */
export function shortAge(
  iso: string,
  labels: { now: string; min: (n: number) => string; h: (n: number) => string; d: (n: number) => string },
  now = Date.now(),
): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return labels.now;
  if (s < 3600) return labels.min(Math.round(s / 60));
  if (s < 86400) return labels.h(Math.round(s / 3600));
  return labels.d(Math.round(s / 86400));
}

export const formatPercent = (value: number | null) => (value === null ? null : `${Math.round(value)}%`);

export const formatDecimal = (value: number | null, digits = 2) => (value === null ? null : value.toFixed(digits));

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  done: boolean;
}

export function countdownTo(iso: string, now: number): Countdown {
  const ms = Math.max(0, new Date(iso).getTime() - now);
  const total = Math.floor(ms / 1000);
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
    done: ms === 0,
  };
}
