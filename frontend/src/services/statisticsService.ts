import type { Fixture } from '@shared/domain';
import { finishedFixtures } from './fixtureService';

export type Result = 'W' | 'D' | 'L';

export interface ClubPerspective {
  fixture: Fixture;
  isHome: boolean;
  opponent: Fixture['home'];
  goalsFor: number;
  goalsAgainst: number;
  /** Result over the match itself; a penalty shoot-out counts as a draw. */
  result: Result;
}

export function fromClubPerspective(fixture: Fixture, clubId: string): ClubPerspective | null {
  const { home, away } = fixture.score;
  if (home === null || away === null) return null;
  const isHome = fixture.home.id === clubId;
  const goalsFor = isHome ? home : away;
  const goalsAgainst = isHome ? away : home;
  return {
    fixture,
    isHome,
    opponent: isHome ? fixture.away : fixture.home,
    goalsFor,
    goalsAgainst,
    result: goalsFor > goalsAgainst ? 'W' : goalsFor < goalsAgainst ? 'L' : 'D',
  };
}

export interface Record3 {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  /** null when no match has been played: a rate of nothing is unavailable, not 0. */
  winRate: number | null;
}

export interface SeasonStats extends Record3 {
  goalDiff: number;
  avgScored: number | null;
  avgConceded: number | null;
  cleanSheets: number;
  home: Record3;
  away: Record3;
}

function record(matches: ClubPerspective[]): Record3 {
  const won = matches.filter((m) => m.result === 'W').length;
  return {
    played: matches.length,
    won,
    drawn: matches.filter((m) => m.result === 'D').length,
    lost: matches.filter((m) => m.result === 'L').length,
    goalsFor: matches.reduce((s, m) => s + m.goalsFor, 0),
    goalsAgainst: matches.reduce((s, m) => s + m.goalsAgainst, 0),
    winRate: matches.length ? (won / matches.length) * 100 : null,
  };
}

/** All figures are derived from finished matches only. */
export function computeSeasonStats(fixtures: Fixture[], clubId: string): SeasonStats {
  const matches = finishedFixtures(fixtures)
    .map((f) => fromClubPerspective(f, clubId))
    .filter((m): m is ClubPerspective => m !== null);
  const all = record(matches);
  return {
    ...all,
    goalDiff: all.goalsFor - all.goalsAgainst,
    avgScored: all.played ? all.goalsFor / all.played : null,
    avgConceded: all.played ? all.goalsAgainst / all.played : null,
    cleanSheets: matches.filter((m) => m.goalsAgainst === 0).length,
    home: record(matches.filter((m) => m.isHome)),
    away: record(matches.filter((m) => !m.isHome)),
  };
}

/** Most recent first. */
export function recentForm(fixtures: Fixture[], clubId: string, count: number): ClubPerspective[] {
  return finishedFixtures(fixtures)
    .map((f) => fromClubPerspective(f, clubId))
    .filter((m): m is ClubPerspective => m !== null)
    .slice(0, count);
}
