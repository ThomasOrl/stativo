import type { Fixture } from '@shared/domain';
import { isLive } from '@shared/domain';

/*
 * Logique du calendrier mensuel, dans le fuseau horaire de l'utilisateur. Les mois ont pour
 * clé « AAAA-MM » et les jours « AAAA-MM-JJ », pour passer sans encombre par l'URL.
 */

const pad = (n: number) => String(n).padStart(2, '0');

export const dayKeyOf = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const monthKeyOf = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;

export function isMonthKey(value: string | null): value is string {
  return value !== null && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

/** Premier jour du mois, à minuit heure locale. */
export function monthStart(key: string): Date {
  const [y, m] = key.split('-').map(Number) as [number, number];
  return new Date(y, m - 1, 1);
}

export function shiftMonth(key: string, delta: number): string {
  const d = monthStart(key);
  return monthKeyOf(new Date(d.getFullYear(), d.getMonth() + delta, 1));
}

export interface CalendarDay {
  key: string;
  day: number;
  inMonth: boolean;
}

/** Semaines complètes, du lundi au dimanche, couvrant tout le mois (5 ou 6 lignes). */
export function monthGrid(key: string): CalendarDay[][] {
  const first = monthStart(key);
  const offset = (first.getDay() + 6) % 7; // lundi = 0
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
  const weeks: CalendarDay[][] = [];
  for (let w = 0; w < 6; w++) {
    const week: CalendarDay[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + i);
      week.push({ key: dayKeyOf(d), day: d.getDate(), inMonth: d.getMonth() === first.getMonth() });
    }
    // On s'arrête dès qu'une semaine commence après la fin du mois.
    if (w > 0 && !week[0]!.inMonth) break;
    weeks.push(week);
  }
  return weeks;
}

/** Matchs regroupés par jour local, dans l'ordre des coups d'envoi. */
export function fixturesByDay(fixtures: Fixture[]): Map<string, Fixture[]> {
  const map = new Map<string, Fixture[]>();
  for (const f of [...fixtures].sort((a, b) => a.kickoff.localeCompare(b.kickoff))) {
    const key = dayKeyOf(new Date(f.kickoff));
    map.set(key, [...(map.get(key) ?? []), f]);
  }
  return map;
}

export function fixturesInMonth(fixtures: Fixture[], key: string): Fixture[] {
  return fixtures.filter((f) => monthKeyOf(new Date(f.kickoff)) === key).sort((a, b) => a.kickoff.localeCompare(b.kickoff));
}

/** Premier et dernier mois qui contiennent un match, ou null sans aucun match. */
export function monthRange(fixtures: Fixture[]): { first: string; last: string } | null {
  if (fixtures.length === 0) return null;
  const keys = fixtures.map((f) => monthKeyOf(new Date(f.kickoff))).sort();
  return { first: keys[0]!, last: keys[keys.length - 1]! };
}

/**
 * Le mois d'ouverture : celui du match en direct, sinon du prochain, sinon du dernier.
 * À défaut de match, le mois en cours.
 */
export function initialMonth(fixtures: Fixture[], now = Date.now()): string {
  const sorted = [...fixtures].sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  const live = sorted.find((f) => isLive(f.status));
  const next = sorted.find((f) => f.status === 'scheduled' && new Date(f.kickoff).getTime() >= now);
  const pick = live ?? next ?? sorted[sorted.length - 1];
  return monthKeyOf(pick ? new Date(pick.kickoff) : new Date(now));
}
