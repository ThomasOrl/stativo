import type { Fixture, StandingRow } from '@shared/domain';
import { describe, expect, it } from 'vitest';
import { pickFeaturedFixture } from './fixtureService';
import { compareWithLeague, computeSeasonStats, recentForm } from './statisticsService';

const team = (id: string) => ({ id, name: id, shortName: null, logo: null });
let n = 0;
function fx(home: string, away: string, score: [number | null, number | null], status: Fixture['status'], kickoff: string): Fixture {
  return {
    id: `f${n++}`,
    season: 2026,
    kickoff,
    status,
    minute: null,
    venue: null,
    penalties: null,
    competition: { id: 'c', name: 'League', type: 'league', logo: null, round: null },
    home: team(home),
    away: team(away),
    score: { home: score[0], away: score[1] },
  };
}

describe('computeSeasonStats', () => {
  const fixtures = [
    fx('us', 'a', [2, 0], 'finished', '2026-08-01T15:00:00Z'),
    fx('b', 'us', [1, 1], 'finished', '2026-08-08T15:00:00Z'),
    fx('c', 'us', [3, 1], 'finished', '2026-08-15T15:00:00Z'),
    fx('us', 'd', [null, null], 'scheduled', '2030-01-01T15:00:00Z'),
  ];

  it('derives the record from finished matches only', () => {
    const s = computeSeasonStats(fixtures, 'us');
    expect([s.played, s.won, s.drawn, s.lost]).toEqual([3, 1, 1, 1]);
    expect([s.goalsFor, s.goalsAgainst, s.goalDiff]).toEqual([4, 4, 0]);
    expect(s.cleanSheets).toBe(1);
    expect(s.home.played).toBe(1);
    expect(s.away.played).toBe(2);
  });

  it('reports rates as unavailable, not zero, before any match', () => {
    const s = computeSeasonStats([fixtures[3]!], 'us');
    expect(s.winRate).toBeNull();
    expect(s.avgScored).toBeNull();
  });

  it('lists recent form most recent first', () => {
    expect(recentForm(fixtures, 'us', 5).map((m) => m.result)).toEqual(['L', 'D', 'W']);
  });
});

describe('pickFeaturedFixture', () => {
  it('prefers a live match, then the next scheduled one', () => {
    const now = Date.parse('2026-09-01T12:00:00Z');
    const next = fx('us', 'x', [null, null], 'scheduled', '2026-09-05T15:00:00Z');
    const later = fx('us', 'y', [null, null], 'scheduled', '2026-09-12T15:00:00Z');
    expect(pickFeaturedFixture([later, next], now)?.id).toBe(next.id);
    const live = { ...fx('us', 'z', [1, 0], 'live', '2026-09-01T11:30:00Z'), minute: 31 };
    expect(pickFeaturedFixture([later, next, live], now)?.id).toBe(live.id);
  });
});

describe('compareWithLeague', () => {
  const row = (id: string, goalsFor: number, goalsAgainst: number, points: number): StandingRow => ({
    rank: 0,
    team: { id, name: id, shortName: null, logo: null },
    played: 10,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor,
    goalsAgainst,
    goalDiff: goalsFor - goalsAgainst,
    points,
    zone: null,
  });
  const table = { competitionId: 'liga', group: null, rows: [row('a', 30, 8, 25), row('club', 30, 10, 22), row('c', 12, 20, 10), row('d', 8, 22, 3)] };

  it('ranks attack and defence, sharing ranks on ties', () => {
    const c = compareWithLeague(table, 'club')!;
    expect(c.attackRank).toBe(1);
    expect(c.defenseRank).toBe(2);
    expect(c.teams).toBe(4);
  });

  it('compares points and goals per match with the league average', () => {
    const c = compareWithLeague(table, 'club')!;
    expect(c.pointsPerMatch).toBeCloseTo(2.2);
    expect(c.leaguePointsPerMatch).toBeCloseTo(60 / 40);
    expect(c.leagueGoalsPerMatch).toBeCloseTo(80 / 40);
  });

  it('returns null when the club is not in the table', () => {
    expect(compareWithLeague(table, 'other')).toBeNull();
  });
});
