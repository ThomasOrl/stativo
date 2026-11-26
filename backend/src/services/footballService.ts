import type { ApiSuccess, Fixture, ProviderInfo } from '../../../shared/domain';
import { isLive } from '../../../shared/domain';
import { MemoryCache } from '../cache/MemoryCache';
import type { FootballProvider } from '../providers/FootballProvider';

const SEC = 1000;
const MIN = 60 * SEC;
const HOUR = 60 * MIN;

/** Refresh quickly around live or imminent matches, slowly otherwise. */
function fixturesTtl(fixtures: Fixture[]): number {
  const now = Date.now();
  const hot = fixtures.some((f) => {
    if (isLive(f.status)) return true;
    const kickoff = new Date(f.kickoff).getTime();
    return f.status === 'scheduled' && kickoff - now < 15 * MIN && now - kickoff < 3 * HOUR;
  });
  return hot ? 30 * SEC : 10 * MIN;
}

/**
 * Single entry point used by routes. Adds caching (to respect provider rate
 * limits) and wraps every payload with provenance metadata.
 */
export class FootballService {
  private readonly cache = new MemoryCache();

  constructor(private readonly provider: FootballProvider) {}

  info(): ProviderInfo {
    return this.provider.info();
  }

  private async wrap<T>(key: string, ttl: number | ((v: T) => number), load: () => Promise<T>, clubId?: string): Promise<ApiSuccess<T>> {
    const { value, fetchedAt } = await this.cache.getOrLoad(key, ttl, load);
    const info = this.provider.info();
    const notice = clubId ? (this.provider.clubNotice?.(clubId) ?? undefined) : undefined;
    return { data: value, meta: { source: info.source, isDemo: info.isDemo, fetchedAt: fetchedAt.toISOString(), ...(notice ? { notice } : {}) } };
  }

  searchClubs(query: string) {
    return this.wrap(`search:${query.toLowerCase()}`, 24 * HOUR, () => this.provider.searchClubs(query));
  }

  listLeagues() {
    return this.wrap('leagues', 24 * HOUR, () => this.provider.listLeagues());
  }

  getLeagueClubs(leagueId: string, season: number) {
    return this.wrap(`league-clubs:${leagueId}:${season}`, 24 * HOUR, () => this.provider.getLeagueClubs(leagueId, season));
  }

  getClub(id: string) {
    return this.wrap(`club:${id}`, 24 * HOUR, () => this.provider.getClub(id));
  }

  getClubSeasons(id: string) {
    return this.wrap(`seasons:${id}`, 24 * HOUR, () => this.provider.getClubSeasons(id));
  }

  getClubCompetitions(id: string, season: number) {
    return this.wrap(`competitions:${id}:${season}`, 30 * MIN, () => this.provider.getClubCompetitions(id, season), id);
  }

  getClubFixtures(id: string, season: number) {
    return this.wrap(`fixtures:${id}:${season}`, fixturesTtl, () => this.provider.getClubFixtures(id, season), id);
  }

  getFixture(id: string) {
    return this.wrap(
      `fixture:${id}`,
      (f) => (f && f.status !== 'finished' ? (isLive(f.status) ? 30 * SEC : 5 * MIN) : 6 * HOUR),
      () => this.provider.getFixture(id),
    );
  }

  getStandings(competitionId: string, season: number) {
    return this.wrap(`standings:${competitionId}:${season}`, 15 * MIN, () => this.provider.getStandings(competitionId, season));
  }

  getSquad(id: string) {
    return this.wrap(`squad:${id}`, 24 * HOUR, () => this.provider.getSquad(id));
  }
}
