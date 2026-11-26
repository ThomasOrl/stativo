import type { Fixture, FixtureDetail } from '@shared/domain';
import { isLive } from '@shared/domain';
import { apiGet } from './footballApi';

export const fixtureService = {
  forClub: (clubId: string, season: number, signal?: AbortSignal) =>
    apiGet<Fixture[]>(`/clubs/${encodeURIComponent(clubId)}/fixtures`, { season }, signal),
  get: (fixtureId: string, signal?: AbortSignal) => apiGet<FixtureDetail>(`/fixtures/${encodeURIComponent(fixtureId)}`, undefined, signal),
};

const MIN = 60_000;

/** Polling interval that follows the match clock and respects provider limits. */
export function refreshIntervalFor(fixtures: Fixture[] | undefined): number {
  if (!fixtures) return 5 * MIN;
  if (fixtures.some((f) => isLive(f.status))) return 30_000;
  const now = Date.now();
  const imminent = fixtures.some((f) => {
    const t = new Date(f.kickoff).getTime();
    return f.status === 'scheduled' && t - now < 10 * MIN && now - t < 3 * 60 * MIN;
  });
  return imminent ? MIN : 5 * MIN;
}

/**
 * The match the dashboard hero shows: a live match first, then a match that
 * finished in the last few hours (so the final score stays visible), then the
 * next scheduled match.
 */
export function pickFeaturedFixture(fixtures: Fixture[], now = Date.now()): Fixture | null {
  const live = fixtures.find((f) => isLive(f.status));
  if (live) return live;
  const justFinished = finishedFixtures(fixtures).find((f) => now - new Date(f.kickoff).getTime() < 4 * 60 * MIN);
  if (justFinished) return justFinished;
  return fixtures.filter((f) => f.status === 'scheduled').sort((a, b) => a.kickoff.localeCompare(b.kickoff))[0] ?? null;
}

export function finishedFixtures(fixtures: Fixture[]): Fixture[] {
  return fixtures
    .filter((f) => f.status === 'finished' && f.score.home !== null && f.score.away !== null)
    .sort((a, b) => b.kickoff.localeCompare(a.kickoff));
}
