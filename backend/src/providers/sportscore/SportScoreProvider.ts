/**
 * Fournisseur SportScore (https://sportscore.com, gratuit, sans clé).
 *
 * Limites de couverture, vérifiées sur l'API réelle (2026-11-26) :
 * - ni recherche de club ni annuaire de ligues : les clubs viennent des classements
 *   des championnats listés dans config/sportscore.ts ;
 * - le calendrier d'une équipe est une fenêtre récente (environ 15 matchs passés et
 *   8 à venir), pas la saison entière, et il n'y a pas de saisons précédentes ;
 * - pas d'effectifs, de stades, de journées ni de passes décisives ; les statistiques
 *   de match sont généralement vides ;
 * - le détail d'un match se cherche uniquement par « domicile-vs-exterieur » et renvoie
 *   une confrontation plus ancienne quand les équipes se sont déjà affrontées (presque
 *   toujours en championnat) : on n'affiche donc le détail que si l'identifiant renvoyé
 *   correspond, sinon on renvoie le match de base du calendrier, sans événements ni compositions ;
 * - les cotes n'apparaissent que sur certains matchs passés, jamais sur les matchs à venir ;
 * - certains slugs pointent vers une équipe « fantôme » en double (par exemple « arsenal »,
 *   « chelsea » : pas de logo, un seul match), alors que les classements et les matchs des
 *   autres équipes utilisent ce même slug pour le vrai club. Ces calendriers sont
 *   reconstruits à partir de ceux des adversaires en championnat (voir `rebuiltSchedule`).
 * Conditions de l'offre gratuite : un lien « Powered by SportScore » visible sur les pages qui affichent ses données.
 */
import type {
  ClubCompetition,
  ClubSummary,
  Fixture,
  FixtureDetail,
  DataNotice,
  LeagueSummary,
  Player,
  ProviderInfo,
  StandingTable,
  TopScorer,
  PlayerProfile,
} from '../../../../shared/domain';
import { seasonForDate } from '../../../../shared/domain';
import { MemoryCache } from '../../cache/MemoryCache';
import { colorsForSportScoreTeam } from '../../config/clubColors';
import { SPORTSCORE_LEAGUES, type SportScoreLeague } from '../../config/sportscore';
import type { FootballProvider } from '../FootballProvider';
import { SportScoreClient } from './client';
import {
  mapIncidents,
  mapLineups,
  mapMatch,
  mapStandings,
  mapTopScorers,
  mapPlayer,
  mapStatistics,
  parseMatchUrl,
  splitFixtureId,
  fixtureIdFor,
  type RawMatch,
  type RawMatchDetail,
  type RawStandings,
  type RawTopScorers,
  type RawPlayer,
  type RawTeamSchedule,
} from './mappers';

const MIN = 60_000;

/** Avancement d'un match, pour départager deux copies du même match : terminé > en cours (minute) > à venir. */
function progress(f: Fixture): number {
  if (f.status === 'finished') return 1000;
  if (f.status === 'scheduled' || f.status === 'postponed' || f.status === 'cancelled') return 0;
  return 1 + (f.minute ?? 0);
}

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export class SportScoreProvider implements FootballProvider {
  private readonly client: SportScoreClient;
  /** Les classements bruts servent à plusieurs méthodes (listes de ligues, recherche, positions). */
  private readonly raw = new MemoryCache(200);
  /** Matchs vus dans les calendriers, pour qu'une page de match marche même quand la recherche de détail échoue. */
  private readonly known = new Map<string, RawMatch>();
  /** Clubs dont le calendrier a dû être reconstruit à partir des adversaires en championnat. */
  private readonly rebuilt = new Set<string>();

  constructor(baseUrl: string, userAgent: string) {
    this.client = new SportScoreClient(baseUrl, userAgent);
  }

  info(): ProviderInfo {
    return {
      source: 'sportscore',
      isDemo: false,
      label: 'SportScore',
      currentSeason: seasonForDate(new Date()),
      attribution: { text: 'Powered by SportScore', href: 'https://sportscore.com/' },
      coverage: { fullSeason: false, previousSeasons: false, squads: false },
      featuredCompetition: { id: 'uefa-champions-league', name: 'UEFA Champions League' },
    };
  }

  private async standings(slug: string): Promise<RawStandings | null> {
    const { value } = await this.raw.getOrLoad(`standings:${slug}`, 15 * MIN, () => this.client.get<RawStandings>('standings', { slug }));
    return value;
  }

  private async schedule(slug: string): Promise<RawTeamSchedule | null> {
    const { value } = await this.raw.getOrLoad(
      `team:${slug}`,
      (v) => (v?.matches.some((m) => /live|play/i.test(m.status)) ? 30_000 : 5 * MIN),
      () => this.client.get<RawTeamSchedule>('team', { slug, limit: 50 }),
    );
    for (const m of value?.matches ?? []) this.remember(m);
    return value;
  }

  /** Calendrier qui appartient à une équipe « fantôme » en double plutôt qu'au vrai club. */
  private static looksBroken(s: RawTeamSchedule | null): boolean {
    return !s || s.matches.length < 5 || !s.team.logo;
  }

  /**
   * Reconstruit le calendrier d'un club à partir de ceux de ses adversaires en
   * championnat (leurs fenêtres incluent leurs matchs contre ce club). Couvre le
   * championnat, plus toute autre confrontation avec ces mêmes adversaires.
   */
  private async rebuiltSchedule(clubId: string): Promise<RawMatch[] | null> {
    const { value } = await this.raw.getOrLoad(`rebuilt:${clubId}`, 10 * MIN, async () => {
      const entry = (await this.directory()).find(({ standings }) => standings.tables.some((t) => t.rows.some((r) => r.team_slug === clubId)));
      if (!entry) return null;
      const opponents = entry.standings.tables.flatMap((t) => t.rows.map((r) => r.team_slug)).filter((s) => s !== clubId);
      const schedules = await Promise.allSettled(opponents.map((o) => this.schedule(o)));
      const byId = new Map<string, RawMatch>();
      for (const r of schedules) {
        if (r.status !== 'fulfilled' || SportScoreProvider.looksBroken(r.value)) continue;
        for (const m of r.value!.matches) if (m.home_slug === clubId || m.away_slug === clubId) byId.set(fixtureIdFor(m), m);
      }
      return [...byId.values()];
    });
    return value;
  }

  clubNotice(clubId: string): DataNotice | null {
    return this.rebuilt.has(clubId) ? 'league-only' : null;
  }

  private remember(m: RawMatch) {
    const id = fixtureIdFor(m);
    this.known.delete(id);
    this.known.set(id, m);
    if (this.known.size > 5000) this.known.delete(this.known.keys().next().value!);
  }

  /** Les clubs de chaque championnat parcourable, avec leur championnat. */
  private async directory(): Promise<Array<{ league: SportScoreLeague; standings: RawStandings }>> {
    const results = await Promise.allSettled(SPORTSCORE_LEAGUES.map(async (league) => ({ league, standings: await this.standings(league.slug) })));
    return results.flatMap((r) => (r.status === 'fulfilled' && r.value.standings ? [{ league: r.value.league, standings: r.value.standings }] : []));
  }

  private clubFrom(row: RawStandings['tables'][number]['rows'][number], league: SportScoreLeague, standings: RawStandings): ClubSummary {
    return {
      id: row.team_slug,
      name: row.team,
      shortName: null,
      logo: row.team_logo || null,
      country: league.country,
      countryFlag: league.flag,
      league: { id: standings.competition_slug, name: standings.competition },
      colors: colorsForSportScoreTeam(row.team_slug),
      founded: null,
      venue: null,
    };
  }

  async listLeagues(): Promise<LeagueSummary[]> {
    const dir = await this.directory();
    return dir.map(({ league, standings }) => ({
      id: standings.competition_slug,
      name: standings.competition,
      country: league.country,
      countryFlag: league.flag,
      logo: standings.competition_logo || null,
    }));
  }

  async getLeagueClubs(leagueId: string, _season: number): Promise<ClubSummary[]> {
    const league = SPORTSCORE_LEAGUES.find((l) => l.slug === leagueId);
    const standings = league ? await this.standings(leagueId) : null;
    if (!league || !standings) return [];
    return standings.tables
      .flatMap((t) => t.rows)
      .map((row) => this.clubFrom(row, league, standings))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  /** Cherche parmi les clubs des championnats parcourables (SportScore n'a pas d'endpoint de recherche). */
  async searchClubs(query: string): Promise<ClubSummary[]> {
    const q = normalize(query.trim());
    if (q.length < 2) return [];
    const dir = await this.directory();
    return dir
      .flatMap(({ league, standings }) => standings.tables.flatMap((t) => t.rows).map((row) => this.clubFrom(row, league, standings)))
      .filter((c) => normalize(c.name).includes(q) || c.id.includes(q.replace(/\s+/g, '-')))
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, 30);
  }

  async getClub(clubId: string): Promise<ClubSummary | null> {
    for (const { league, standings } of await this.directory()) {
      const row = standings.tables.flatMap((t) => t.rows).find((r) => r.team_slug === clubId);
      if (row) return this.clubFrom(row, league, standings);
    }
    // Club hors des championnats parcourables : identité minimale tirée de son calendrier.
    const schedule = await this.schedule(clubId);
    if (!schedule) return null;
    const country = schedule.matches.find((m) => m.country)?.country ?? null;
    return {
      id: schedule.team.slug,
      name: schedule.team.name,
      shortName: null,
      logo: schedule.team.logo || null,
      country,
      countryFlag: null,
      league: null,
      colors: colorsForSportScoreTeam(schedule.team.slug),
      founded: null,
      venue: null,
    };
  }

  async getClubSeasons(clubId: string): Promise<number[]> {
    return (await this.schedule(clubId)) ? [this.info().currentSeason] : [];
  }

  async getClubFixtures(clubId: string, season: number): Promise<Fixture[]> {
    if (season !== this.info().currentSeason) return [];
    const schedule = await this.schedule(clubId);
    let matches = schedule?.matches ?? [];
    if (SportScoreProvider.looksBroken(schedule)) {
      const rebuilt = await this.rebuiltSchedule(clubId);
      if (rebuilt && rebuilt.length > matches.length) {
        matches = rebuilt;
        this.rebuilt.add(clubId);
      }
    } else {
      this.rebuilt.delete(clubId);
    }
    return matches.map(mapMatch).sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  }

  async getFixture(fixtureId: string): Promise<FixtureDetail | null> {
    const parts = splitFixtureId(fixtureId);
    if (!parts) return null;
    const raw = await this.client.get<RawMatchDetail>('match', { slug: parts.pair });
    // L'endpoint cherche le match par « domicile-vs-exterieur » seulement, et peut renvoyer une confrontation plus ancienne.
    if (!raw || parseMatchUrl(raw.match.url)?.matchId !== parts.matchId) {
      // Plan B : le match tel qu'on l'a vu dans un calendrier, sans événements ni compositions.
      // Mieux vaut une page partielle et honnête que le détail d'un autre match.
      const base = this.known.get(fixtureId);
      return base ? { ...mapMatch(base), events: null, lineups: null, statistics: null } : null;
    }

    const m = raw.match;
    return {
      ...mapMatch(m),
      events: m.incidents ? mapIncidents(m.incidents, m.home_slug, m.away_slug).sort((a, b) => a.minute - b.minute) : null,
      lineups: mapLineups(m.lineups, m.home_slug, m.away_slug),
      statistics: mapStatistics(m.stats),
    };
  }

  /**
   * SportScore n'a pas de liste de matchs par compétition (le widget « matches » ne donne que le jour même,
   * toutes compétitions, 50 au plus, sans filtre). On part donc des clubs du classement et de leurs calendriers
   * (déjà en cache pour le reste de l'app) : chaque match y figure deux fois, une par équipe.
   * La couverture suit la fenêtre de chaque club (environ 15 matchs passés et 8 à venir).
   */
  async getCompetitionFixtures(competitionId: string, season: number): Promise<Fixture[]> {
    if (season !== this.info().currentSeason) return [];
    const raw = await this.standings(competitionId);
    if (!raw) return [];
    const slugs = [...new Set(raw.tables.flatMap((t) => t.rows.map((r) => r.team_slug)))];
    const schedules = await Promise.allSettled(slugs.map((slug) => this.schedule(slug)));
    const byId = new Map<string, Fixture>();
    for (const r of schedules) {
      if (r.status !== 'fulfilled' || !r.value) continue;
      for (const m of r.value.matches) {
        if (m.competition_slug !== competitionId) continue;
        const f = mapMatch(m);
        const prev = byId.get(f.id);
        // Les deux copies peuvent venir de caches d'âges différents : on garde la plus avancée.
        if (!prev || progress(f) > progress(prev)) byId.set(f.id, f);
      }
    }
    return [...byId.values()].sort((a, b) => a.kickoff.localeCompare(b.kickoff) || a.home.name.localeCompare(b.home.name));
  }

  async getStandings(competitionId: string, _season: number): Promise<StandingTable[]> {
    const raw = await this.standings(competitionId);
    return raw ? mapStandings(raw) : [];
  }

  async getTopScorers(competitionId: string, _season: number): Promise<TopScorer[]> {
    const { value } = await this.raw.getOrLoad(`topscorers:${competitionId}`, 30 * MIN, () =>
      this.client.get<RawTopScorers>('topscorers', { slug: competitionId }),
    );
    return value ? mapTopScorers(value) : [];
  }

  async getPlayer(playerId: string): Promise<PlayerProfile | null> {
    const raw = await this.client.get<RawPlayer>('player', { slug: playerId });
    return raw ? mapPlayer(raw) : null;
  }

  async getClubCompetitions(clubId: string, season: number): Promise<ClubCompetition[]> {
    const fixtures = await this.getClubFixtures(clubId, season);
    const byId = new Map<string, Fixture['competition']>();
    for (const f of fixtures) if (f.competition.type !== 'other') byId.set(f.competition.id, f.competition);

    return Promise.all(
      [...byId.values()].map(async (comp): Promise<ClubCompetition> => {
        const ofComp = fixtures.filter((f) => f.competition.id === comp.id);
        const upcoming = ofComp.some((f) => f.status === 'scheduled' || f.status === 'live' || f.status === 'halftime');
        // Seuls les championnats et les phases de ligue ont un classement ; les coupes renvoient un 404 sans bruit.
        const raw = comp.type === 'league' || comp.type === 'continental' ? await this.standings(comp.id).catch(() => null) : null;
        const table = raw?.tables.find((t) => t.rows.some((r) => r.team_slug === clubId));
        const row = table?.rows.find((r) => r.team_slug === clubId);
        return {
          id: comp.id,
          name: comp.name,
          type: comp.type,
          country: SPORTSCORE_LEAGUES.find((l) => l.slug === comp.id)?.country ?? null,
          logo: comp.logo,
          season,
          position: row?.pos ?? null,
          points: row?.pts ?? null,
          played: row?.p ?? null,
          tableSize: table?.rows.length ?? null,
          stage: table?.group || null,
          active: upcoming ? true : null,
        };
      }),
    );
  }

  /** SportScore n'expose aucun endpoint d'effectif. */
  async getSquad(_clubId: string): Promise<Player[]> {
    return [];
  }
}
