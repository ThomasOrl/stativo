import type { Fixture, FixtureDetail } from '@shared/domain';
import { isLive } from '@shared/domain';
import { apiGet } from './footballApi';

export const fixtureService = {
  forClub: (clubId: string, season: number, signal?: AbortSignal) => apiGet<Fixture[]>(`/clubs/${encodeURIComponent(clubId)}/fixtures`, { season }, signal),
  get: (fixtureId: string, signal?: AbortSignal) => apiGet<FixtureDetail>(`/fixtures/${encodeURIComponent(fixtureId)}`, undefined, signal),
};

const MIN = 60_000;

/** Intervalle de rafraîchissement qui suit l'horloge du match et respecte les limites du fournisseur. */
export function refreshIntervalFor(fixtures: Fixture[] | undefined): number {
  if (!fixtures) return 5 * MIN;
  // 30 s pendant un direct : assez pour suivre le score sans surcharger SportScore.
  if (fixtures.some((f) => isLive(f.status))) return 30_000;
  const now = Date.now();
  // Un match prévu qui démarre dans moins de 10 min, ou qui aurait dû démarrer il y a moins de
  // 3 h sans être passé en direct (statut en retard chez la source) : on surveille de près.
  const imminent = fixtures.some((f) => {
    const t = new Date(f.kickoff).getTime();
    return f.status === 'scheduled' && t - now < 10 * MIN && now - t < 3 * 60 * MIN;
  });
  return imminent ? MIN : 5 * MIN;
}

/**
 * Le match affiché en vedette sur l'accueil : d'abord un match en direct, puis un match
 * terminé depuis quelques heures (pour que le score final reste visible), puis le
 * prochain match au programme.
 */
export function pickFeaturedFixture(fixtures: Fixture[], now = Date.now()): Fixture | null {
  const live = fixtures.find((f) => isLive(f.status));
  if (live) return live;
  const justFinished = finishedFixtures(fixtures).find((f) => now - new Date(f.kickoff).getTime() < 4 * 60 * MIN);
  if (justFinished) return justFinished;
  return fixtures.filter((f) => f.status === 'scheduled').sort((a, b) => a.kickoff.localeCompare(b.kickoff))[0] ?? null;
}

export function finishedFixtures(fixtures: Fixture[]): Fixture[] {
  return fixtures.filter((f) => f.status === 'finished' && f.score.home !== null && f.score.away !== null).sort((a, b) => b.kickoff.localeCompare(a.kickoff));
}
