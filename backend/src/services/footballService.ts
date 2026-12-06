import type { ApiSuccess, Fixture, ProviderInfo } from '../../../shared/domain';
import { isLive } from '../../../shared/domain';
import { MemoryCache, type LoadOptions } from '../cache/MemoryCache';
import { buildSquadReport } from './squadReport';
import type { FootballProvider } from '../providers/FootballProvider';

const SEC = 1000;
const MIN = 60 * SEC;
const HOUR = 60 * MIN;

/** Rafraîchit vite autour d'un match en direct ou imminent, lentement le reste du temps. */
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
 * Point d'entrée unique utilisé par les routes. Ajoute le cache (pour respecter les
 * limites du fournisseur) et enveloppe chaque réponse avec ses métadonnées de provenance.
 */
export class FootballService {
  private readonly cache = new MemoryCache();

  constructor(private readonly provider: FootballProvider) {}

  info(): ProviderInfo {
    return this.provider.info();
  }

  // Toutes les routes passent par ici : la clé de cache décide de ce qui est partagé entre
  // utilisateurs, et `fetchedAt` remonte l'âge réel de la donnée, même servie depuis le cache.
  private async wrap<T>(key: string, ttl: number | ((v: T) => number), load: () => Promise<T>, clubId?: string, options?: LoadOptions): Promise<ApiSuccess<T>> {
    const { value, fetchedAt, refreshing } = await this.cache.getOrLoad(key, ttl, load, options);
    const info = this.provider.info();
    const notice = clubId ? (this.provider.clubNotice?.(clubId) ?? undefined) : undefined;
    return {
      data: value,
      meta: {
        source: info.source,
        isDemo: info.isDemo,
        fetchedAt: fetchedAt.toISOString(),
        ...(refreshing ? { refreshing } : {}),
        ...(notice ? { notice } : {}),
      },
    };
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
      // Un match terminé ne bouge plus : le garder un jour évite de tout redemander pour l'effectif.
      (f) => (f && f.status !== 'finished' ? (isLive(f.status) ? 30 * SEC : 5 * MIN) : 24 * HOUR),
      () => this.provider.getFixture(id),
    );
  }

  /**
   * Recalcul lent (un calendrier par club, une dizaine de secondes) : une version expirée depuis
   * moins de 12 h est servie tout de suite, marquée `refreshing`, pendant le recalcul en arrière-plan.
   */
  getCompetitionFixtures(competitionId: string, season: number) {
    return this.wrap(
      `competition-fixtures:${competitionId}:${season}`,
      fixturesTtl,
      () => this.provider.getCompetitionFixtures(competitionId, season),
      undefined,
      { staleWhileRevalidateMs: 12 * HOUR },
    );
  }

  getStandings(competitionId: string, season: number) {
    return this.wrap(`standings:${competitionId}:${season}`, 15 * MIN, () => this.provider.getStandings(competitionId, season));
  }

  getTopScorers(competitionId: string, season: number) {
    return this.wrap(`topscorers:${competitionId}:${season}`, 30 * MIN, () => this.provider.getTopScorers(competitionId, season));
  }

  /**
   * Effectif reconstitué à partir des feuilles de match récentes. Chaque détail de match passe
   * par le cache habituel : seul le premier calcul interroge vraiment le fournisseur.
   */
  getSquadReport(id: string, season: number) {
    return this.wrap(
      `squad-report:${id}:${season}`,
      30 * MIN,
      async () => {
        const { data: fixtures } = await this.getClubFixtures(id, season);
        const finished = fixtures.filter((f) => f.status === 'finished');
        // Un match introuvable ne doit pas faire échouer tout l'effectif : il est simplement ignoré.
        const details = await Promise.all(
          finished.map((f) =>
            this.getFixture(f.id).then(
              (r) => r.data,
              () => null,
            ),
          ),
        );
        return buildSquadReport(details, id);
      },
      id,
      // Même principe que les matchs d'une compétition : l'effectif bouge peu, on ne fait pas attendre.
      { staleWhileRevalidateMs: 24 * HOUR },
    );
  }

  getPlayer(id: string) {
    return this.wrap(`player:${id}`, 6 * HOUR, () => this.provider.getPlayer(id));
  }

  getSquad(id: string) {
    return this.wrap(`squad:${id}`, 24 * HOUR, () => this.provider.getSquad(id));
  }
}
