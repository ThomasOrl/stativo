import type { Fixture } from '@shared/domain';
import { describe, expect, it } from 'vitest';
import { fixturesByDay, fixturesInMonth, initialMonth, isMonthKey, monthGrid, monthRange, shiftMonth } from './calendarService';

const team = (id: string) => ({ id, name: id, shortName: null, logo: null });
const fixture = (id: string, kickoff: string, status: Fixture['status'] = 'finished'): Fixture => ({
  id,
  season: 2026,
  competition: { id: 'liga', name: 'Liga', type: 'league', logo: null, round: null },
  kickoff,
  status,
  minute: null,
  venue: null,
  home: team('a'),
  away: team('b'),
  score: { home: null, away: null },
  penalties: null,
});

describe('month keys', () => {
  it('validates keys from the URL', () => {
    expect(isMonthKey('2026-12')).toBe(true);
    expect(isMonthKey('2026-13')).toBe(false);
    expect(isMonthKey('dec')).toBe(false);
    expect(isMonthKey(null)).toBe(false);
  });

  it('shifts across years', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2027-01', -1)).toBe('2026-12');
  });
});

describe('monthGrid', () => {
  it('starts on Monday and covers the month in full weeks', () => {
    const weeks = monthGrid('2026-12'); // le 1er décembre 2026 est un mardi
    expect(weeks[0]!.map((d) => d.day)).toEqual([30, 1, 2, 3, 4, 5, 6]);
    expect(weeks[0]![0]!.inMonth).toBe(false);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    const days = weeks.flat().filter((d) => d.inMonth);
    expect(days).toHaveLength(31);
    expect(weeks.at(-1)!.some((d) => d.key === '2026-12-31')).toBe(true);
  });

  it('does not add a week that starts after the month', () => {
    // Février 2027 commence un lundi 1er et finit un dimanche 28 : exactement quatre semaines.
    expect(monthGrid('2027-02')).toHaveLength(4);
  });
});

describe('fixtures by month and day', () => {
  const list = [fixture('late', '2026-12-08T20:00:00'), fixture('early', '2026-12-02T20:30:00'), fixture('jan', '2027-01-03T16:00:00')];

  it('keeps only the month, in kickoff order', () => {
    expect(fixturesInMonth(list, '2026-12').map((f) => f.id)).toEqual(['early', 'late']);
  });

  it('groups by local day', () => {
    expect(
      fixturesByDay(list)
        .get('2026-12-08')
        ?.map((f) => f.id),
    ).toEqual(['late']);
  });

  it('gives the first and last months', () => {
    expect(monthRange(list)).toEqual({ first: '2026-12', last: '2027-01' });
    expect(monthRange([])).toBeNull();
  });
});

describe('initialMonth', () => {
  const now = new Date('2026-11-27T12:00:00').getTime();

  it('opens on the next match', () => {
    const list = [fixture('past', '2026-11-25T18:00:00'), fixture('next', '2026-12-02T20:00:00', 'scheduled')];
    expect(initialMonth(list, now)).toBe('2026-12');
  });

  it('prefers a live match', () => {
    const list = [fixture('live', '2026-11-27T11:00:00', 'live'), fixture('next', '2026-12-02T20:00:00', 'scheduled')];
    expect(initialMonth(list, now)).toBe('2026-11');
  });

  it('falls back to the latest match, then to the current month', () => {
    expect(initialMonth([fixture('old', '2026-10-01T18:00:00')], now)).toBe('2026-10');
    expect(initialMonth([], now)).toBe('2026-11');
  });
});
