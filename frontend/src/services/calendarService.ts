import type { Fixture } from '@shared/domain';
import { isLive } from '@shared/domain';

/*
 * Month calendar logic, in the viewer's local time zone. Months are keyed
 * "YYYY-MM" and days "YYYY-MM-DD" so they survive a trip through the URL.
 */

const pad = (n: number) => String(n).padStart(2, '0');

export const dayKeyOf = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const monthKeyOf = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;

export function isMonthKey(value: string | null): value is string {
  return value !== null && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

/** First day of the month at local midnight. */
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

/** Full weeks, Monday first, covering the whole month (5 or 6 rows). */
export function monthGrid(key: string): CalendarDay[][] {
  const first = monthStart(key);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
  const weeks: CalendarDay[][] = [];
  for (let w = 0; w < 6; w++) {
    const week: CalendarDay[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + i);
      week.push({ key: dayKeyOf(d), day: d.getDate(), inMonth: d.getMonth() === first.getMonth() });
    }
    // Stop once a week starts after the month has ended.
    if (w > 0 && !week[0]!.inMonth) break;
    weeks.push(week);
  }
  return weeks;
}

/** Fixtures grouped by local day, kickoff order. */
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

/** First and last months that hold a fixture, or null without fixtures. */
export function monthRange(fixtures: Fixture[]): { first: string; last: string } | null {
  if (fixtures.length === 0) return null;
  const keys = fixtures.map((f) => monthKeyOf(new Date(f.kickoff))).sort();
  return { first: keys[0]!, last: keys[keys.length - 1]! };
}

/**
 * The month to open on: the live match, else the next one, else the latest.
 * Falls back to the current month without fixtures.
 */
export function initialMonth(fixtures: Fixture[], now = Date.now()): string {
  const sorted = [...fixtures].sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  const live = sorted.find((f) => isLive(f.status));
  const next = sorted.find((f) => f.status === 'scheduled' && new Date(f.kickoff).getTime() >= now);
  const pick = live ?? next ?? sorted[sorted.length - 1];
  return monthKeyOf(pick ? new Date(pick.kickoff) : new Date(now));
}
