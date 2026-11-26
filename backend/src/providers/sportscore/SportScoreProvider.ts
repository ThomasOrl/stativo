/**
 * SportScore provider (https://sportscore.com, free, no key).
 *
 * Coverage limits, verified on the live API (2026-11-26):
 * - no club search or league directory: clubs come from the standings of
 *   the leagues in config/sportscore.ts;
 * - a team's schedule is a recent window (about 15 past + 8 upcoming
 *   matches), not the whole season, and there are no previous seasons;
 * - no squads, venues, rounds or assists; match statistics are usually empty.
 * Free tier terms: a visible "Powered by SportScore" link on pages showing data.
 */
import type {
  ClubCompetition,
  ClubSummary,
  Fixture,
  FixtureDetail,
  LeagueSummary,
  Player,
  ProviderInfo,
  StandingTable,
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
  mapStatistics,
  parseMatchUrl,
  splitFixtureId,
  type RawMatchDetail,
  type RawStandings,
  type RawTeamSchedule,
} from './mappers';

const MIN = 60_000;

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

export class SportScoreProvider implements FootballProvider {
  private readonly client: SportScoreClient;
  /** Raw standings are reused by several methods (league lists, search, positions). */
  private readonly raw = new MemoryCache(200);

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
    };
  }

  private async standings(slug: string): Promise<RawStandings | null> {
    const { value } = await this.raw.getOrLoad(`standings:${slug}`, 15 * MIN, () => this.client.get<RawStandings>('standings', { slug }));
    return value;
  }

  private async schedule(slug: string): Promise<RawTeamSchedule | null> {
    const { value } = await this.raw.getOrLoad(`team:${slug}`, (v) => (v?.matches.some((m) => /live|play/i.test(m.status)) ? 30_000 : 5 * MIN), () =>
      this.client.get<RawTeamSchedule>('team', { slug, limit: 50 }),
    );
    return value;
  }

  /** Clubs of every browsable league, with the league they belong to. */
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

  /** Searches the clubs of the browsable leagues (SportScore has no search endpoint). */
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
    // Club outside the browsable leagues: basic identity from its schedule.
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
    if (!schedule) return [];
    return schedule.matches.map(mapMatch).sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  }

  async getFixture(fixtureId: string): Promise<FixtureDetail | null> {
    const parts = splitFixtureId(fixtureId);
    if (!parts) return null;
    const raw = await this.client.get<RawMatchDetail>('match', { slug: parts.pair });
    if (!raw) return null;
    // The endpoint looks matches up by "home-vs-away" only; make sure it is the same meeting.
    if (parseMatchUrl(raw.match.url)?.matchId !== parts.matchId) return null;

    const m = raw.match;
    return {
      ...mapMatch(m),
      events: m.incidents ? mapIncidents(m.incidents, m.home_slug, m.away_slug).sort((a, b) => a.minute - b.minute) : null,
      lineups: mapLineups(m.lineups, m.home_slug, m.away_slug),
      statistics: mapStatistics(m.stats),
    };
  }

  async getStandings(competitionId: string, _season: number): Promise<StandingTable[]> {
    const raw = await this.standings(competitionId);
    return raw ? mapStandings(raw) : [];
  }

  async getClubCompetitions(clubId: string, season: number): Promise<ClubCompetition[]> {
    const fixtures = await this.getClubFixtures(clubId, season);
    const byId = new Map<string, Fixture['competition']>();
    for (const f of fixtures) if (f.competition.type !== 'other') byId.set(f.competition.id, f.competition);

    return Promise.all(
      [...byId.values()].map(async (comp): Promise<ClubCompetition> => {
        const ofComp = fixtures.filter((f) => f.competition.id === comp.id);
        const upcoming = ofComp.some((f) => f.status === 'scheduled' || f.status === 'live' || f.status === 'halftime');
        // Only leagues and league-phase competitions have tables; cups 404 quietly.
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

  /** SportScore exposes no squad endpoint. */
  async getSquad(_clubId: string): Promise<Player[]> {
    return [];
  }
}
