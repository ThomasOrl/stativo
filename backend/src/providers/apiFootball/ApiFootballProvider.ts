/**
 * Adaptateur API-Football (v3).
 *
 * ÉTAT : écrit d'après la documentation publique v3, PAS encore vérifié avec une
 * vraie clé. Avant de s'appuyer dessus (phase 2), contrôler chaque correspondance
 * marquée « À VÉRIFIER » sur des réponses réelles et confirmer ce que couvre
 * l'abonnement (saisons, compétitions, statistiques, compositions).
 */
import type {
  ClubCompetition,
  ClubSummary,
  CompetitionType,
  Fixture,
  FixtureDetail,
  LeagueSummary,
  Lineup,
  LineupPlayer,
  MatchEvent,
  MatchEventType,
  MatchStatistics,
  MatchStatus,
  Player,
  Position,
  ProviderInfo,
  StandingTable,
  TeamRef,
  TopScorer,
  PlayerProfile,
} from '../../../../shared/domain';
import { seasonForDate } from '../../../../shared/domain';
import { colorsForApiFootballTeam } from '../../config/clubColors';
import { FEATURED_API_FOOTBALL_LEAGUES } from '../../config/leagues';
import { ProviderError, type FootballProvider } from '../FootballProvider';

/* ---------- Formes brutes des réponses (seulement les champs utilisés) ---------- */

interface RawEnvelope<T> {
  errors: unknown[] | Record<string, string>;
  response: T;
}
interface RawTeam {
  team: { id: number; name: string; code: string | null; country: string | null; founded: number | null; logo: string };
  venue: { name: string | null; city: string | null; capacity: number | null } | null;
}
interface RawLeague {
  league: { id: number; name: string; type: 'League' | 'Cup'; logo: string };
  country: { name: string; code: string | null; flag: string | null };
}
interface RawFixture {
  fixture: { id: number; date: string; venue: { name: string | null; city: string | null }; status: { short: string; elapsed: number | null } };
  league: { id: number; name: string; logo: string; round: string | null; season: number; country?: string };
  teams: { home: { id: number; name: string; logo: string }; away: { id: number; name: string; logo: string } };
  goals: { home: number | null; away: number | null };
  score: { penalty: { home: number | null; away: number | null } };
  events?: Array<{
    time: { elapsed: number; extra: number | null };
    team: { id: number };
    player: { id: number | null; name: string | null };
    assist: { id: number | null; name: string | null };
    type: string;
    detail: string;
  }>;
  lineups?: Array<{
    team: { id: number };
    formation: string | null;
    coach: { name: string | null } | null;
    startXI: Array<{ player: RawLineupPlayer }>;
    substitutes: Array<{ player: RawLineupPlayer }>;
  }>;
  statistics?: Array<{ team: { id: number }; statistics: Array<{ type: string; value: number | string | null }> }>;
}
interface RawLineupPlayer {
  id: number;
  name: string;
  number: number | null;
  pos: string | null;
}
interface RawStanding {
  league: {
    id: number;
    standings: Array<
      Array<{
        rank: number;
        team: { id: number; name: string; logo: string };
        points: number;
        goalsDiff: number;
        group: string | null;
        description?: string | null;
        all: { played: number; win: number; draw: number; lose: number; goals: { for: number; against: number } };
      }>
    >;
  };
}
interface RawTopScorer {
  player: { id: number; name: string; photo: string | null };
  statistics: Array<{
    team: { id: number; name: string; logo: string };
    games: { appearences: number | null };
    goals: { total: number | null; assists: number | null };
  }>;
}
interface RawSquad {
  players: Array<{ id: number; name: string; age: number | null; number: number | null; position: string | null; photo: string | null }>;
}

/* ---------- Fonctions de conversion ---------- */

const STATUS: Record<string, MatchStatus> = {
  TBD: 'scheduled',
  NS: 'scheduled',
  '1H': 'live',
  '2H': 'live',
  ET: 'live',
  BT: 'live',
  P: 'live',
  LIVE: 'live',
  INT: 'live',
  HT: 'halftime',
  FT: 'finished',
  AET: 'finished',
  PEN: 'finished',
  PST: 'postponed',
  SUSP: 'postponed',
  CANC: 'cancelled',
  ABD: 'cancelled',
  AWD: 'finished',
  WO: 'finished',
};

function competitionType(name: string, type: string, country: string | null | undefined): CompetitionType {
  if (/super\s?cup|supercopa|supercoppa|supercup|community shield|trophée des champions/i.test(name)) return 'supercup';
  if (country === 'World' || /uefa|champions league|europa|conference league|libertadores|sudamericana/i.test(name)) return 'continental';
  return type === 'League' ? 'league' : 'cup';
}

const POSITION: Record<string, Position> = { G: 'GK', D: 'DEF', M: 'MID', F: 'FWD', Goalkeeper: 'GK', Defender: 'DEF', Midfielder: 'MID', Attacker: 'FWD' };

const teamRef = (t: { id: number; name: string; logo: string }): TeamRef => ({ id: String(t.id), name: t.name, shortName: null, logo: t.logo });

function toFixture(f: RawFixture): Fixture {
  const status = STATUS[f.fixture.status.short] ?? 'unknown';
  const pen = f.score.penalty;
  return {
    id: String(f.fixture.id),
    season: f.league.season,
    competition: {
      id: String(f.league.id),
      name: f.league.name,
      type: competitionType(f.league.name, 'League', f.league.country),
      logo: f.league.logo,
      round: f.league.round,
    },
    kickoff: f.fixture.date,
    status,
    minute: status === 'live' || status === 'halftime' ? f.fixture.status.elapsed : null,
    venue: f.fixture.venue.name ? { name: f.fixture.venue.name, city: f.fixture.venue.city, capacity: null } : null,
    home: teamRef(f.teams.home),
    away: teamRef(f.teams.away),
    score: { home: f.goals.home, away: f.goals.away },
    penalties: pen.home !== null && pen.away !== null ? { home: pen.home, away: pen.away } : null,
  };
}

function toEvent(e: NonNullable<RawFixture['events']>[number]): MatchEvent | null {
  let type: MatchEventType | null = null;
  if (e.type === 'Goal') {
    type = e.detail === 'Own Goal' ? 'own-goal' : e.detail === 'Penalty' ? 'penalty-goal' : e.detail === 'Missed Penalty' ? 'missed-penalty' : 'goal';
  } else if (e.type === 'Card') {
    type = /second yellow/i.test(e.detail) ? 'second-yellow' : /red/i.test(e.detail) ? 'red' : 'yellow';
  } else if (e.type === 'subst') {
    type = 'substitution';
  }
  if (!type) return null;
  const p = (x: { id: number | null; name: string | null }) => (x.name ? { id: String(x.id ?? x.name), name: x.name } : null);
  // À VÉRIFIER : pour un remplacement, la doc d'API-Football indique player = joueur SORTANT, assist = ENTRANT.
  const isSub = type === 'substitution';
  return {
    minute: e.time.elapsed,
    extraMinute: e.time.extra,
    type,
    teamId: String(e.team.id),
    player: isSub ? p(e.assist) : p(e.player),
    related: isSub ? p(e.player) : p(e.assist),
  };
}

function toLineup(l: NonNullable<RawFixture['lineups']>[number]): Lineup {
  const pl = ({ player }: { player: RawLineupPlayer }): LineupPlayer => ({
    id: String(player.id),
    name: player.name,
    number: player.number,
    position: player.pos ? (POSITION[player.pos] ?? null) : null,
  });
  return { teamId: String(l.team.id), formation: l.formation, coach: l.coach?.name ?? null, startXI: l.startXI.map(pl), substitutes: l.substitutes.map(pl) };
}

function toStatistics(raw: RawFixture['statistics'], homeId: number): MatchStatistics | null {
  if (!raw || raw.length < 2) return null;
  const home = raw.find((s) => s.team.id === homeId);
  const away = raw.find((s) => s.team.id !== homeId);
  const read = (side: typeof home, type: string): number | null => {
    const v = side?.statistics.find((s) => s.type === type)?.value;
    if (v === null || v === undefined) return null;
    const n = typeof v === 'number' ? v : parseFloat(v);
    return Number.isFinite(n) ? n : null;
  };
  const pair = (type: string) => ({ home: read(home, type), away: read(away, type) });
  return {
    possession: pair('Ball Possession'),
    shots: pair('Total Shots'),
    shotsOnTarget: pair('Shots on Goal'),
    corners: pair('Corner Kicks'),
    fouls: pair('Fouls'),
  };
}

/* ---------- Fournisseur ---------- */

export class ApiFootballProvider implements FootballProvider {
  constructor(
    private readonly apiKey: string,
    private readonly baseUrl: string,
  ) {}

  info(): ProviderInfo {
    return {
      source: 'api-football',
      isDemo: false,
      label: 'API-Football',
      currentSeason: seasonForDate(new Date()),
      attribution: null,
      coverage: { fullSeason: true, previousSeasons: true, squads: true },
      featuredCompetition: { id: '2', name: 'UEFA Champions League' },
    };
  }

  private async get<T>(path: string, params: Record<string, string | number>): Promise<T> {
    const url = new URL(path, this.baseUrl);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
    const res = await fetch(url, { headers: { 'x-apisports-key': this.apiKey }, signal: AbortSignal.timeout(10_000) });
    if (res.status === 429) throw new ProviderError('rate_limited', 'Football data provider rate limit reached. Try again shortly.', 503);
    if (!res.ok) throw new ProviderError('provider_http_error', `Football data provider responded with HTTP ${res.status}.`);
    const body = (await res.json()) as RawEnvelope<T>;
    // API-Football signale les problèmes d'abonnement ou de couverture par un HTTP 200 avec un objet `errors`.
    const errors = Array.isArray(body.errors) ? body.errors : Object.values(body.errors ?? {});
    if (errors.length > 0) throw new ProviderError('provider_error', `Football data provider error: ${errors.map(String).join('; ')}`);
    return body.response;
  }

  async searchClubs(query: string): Promise<ClubSummary[]> {
    // Le fournisseur exige au moins 3 caractères.
    if (query.trim().length < 3) return [];
    const teams = await this.get<RawTeam[]>('/teams', { search: query.trim() });
    return teams.map((t) => this.toSummary(t, null));
  }

  async listLeagues(): Promise<LeagueSummary[]> {
    // Une seule requête pour toutes les ligues en cours, puis on garde notre sélection dans l'ordre d'affichage.
    const leagues = await this.get<RawLeague[]>('/leagues', { current: 'true', type: 'league' });
    const byId = new Map(leagues.map((l) => [l.league.id, l]));
    return FEATURED_API_FOOTBALL_LEAGUES.flatMap((id) => {
      const l = byId.get(id);
      return l ? [{ id: String(id), name: l.league.name, country: l.country.name, countryFlag: l.country.flag, logo: l.league.logo }] : [];
    });
  }

  async getLeagueClubs(leagueId: string, season: number): Promise<ClubSummary[]> {
    const teams = await this.get<RawTeam[]>('/teams', { league: leagueId, season });
    return teams.map((t) => this.toSummary(t, null)).sort((a, b) => a.name.localeCompare(b.name));
  }

  async getClub(clubId: string): Promise<ClubSummary | null> {
    const [team] = await this.get<RawTeam[]>('/teams', { id: clubId });
    if (!team) return null;
    const leagues = await this.get<RawLeague[]>('/leagues', { team: clubId, season: this.info().currentSeason, type: 'league' });
    const domestic = leagues.find((l) => l.country.name === team.team.country) ?? leagues[0];
    return this.toSummary(team, domestic ? { id: String(domestic.league.id), name: domestic.league.name } : null, domestic?.country.flag ?? null);
  }

  async getClubSeasons(clubId: string): Promise<number[]> {
    const seasons = await this.get<number[]>('/teams/seasons', { team: clubId });
    return [...seasons].sort((a, b) => b - a);
  }

  async getClubCompetitions(clubId: string, season: number): Promise<ClubCompetition[]> {
    const [leagues, standings] = await Promise.all([
      this.get<RawLeague[]>('/leagues', { team: clubId, season }),
      this.get<RawStanding[]>('/standings', { team: clubId, season }).catch(() => [] as RawStanding[]),
    ]);
    return leagues.map((l) => {
      const table = standings.find((s) => s.league.id === l.league.id);
      const group = table?.league.standings.find((g) => g.some((r) => String(r.team.id) === clubId));
      const row = group?.find((r) => String(r.team.id) === clubId);
      return {
        id: String(l.league.id),
        name: l.league.name,
        type: competitionType(l.league.name, l.league.type, l.country.name),
        country: l.country.name === 'World' ? null : l.country.name,
        logo: l.league.logo,
        season,
        position: row?.rank ?? null,
        points: row?.points ?? null,
        played: row?.all.played ?? null,
        tableSize: group?.length ?? null,
        stage: row?.group && group && group.length < 10 ? row.group : null,
        active: null,
      };
    });
  }

  async getClubFixtures(clubId: string, season: number): Promise<Fixture[]> {
    const fixtures = await this.get<RawFixture[]>('/fixtures', { team: clubId, season });
    return fixtures.map(toFixture).sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  }

  async getCompetitionFixtures(competitionId: string, season: number): Promise<Fixture[]> {
    const fixtures = await this.get<RawFixture[]>('/fixtures', { league: competitionId, season });
    return fixtures.map(toFixture).sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  }

  async getFixture(fixtureId: string): Promise<FixtureDetail | null> {
    const [f] = await this.get<RawFixture[]>('/fixtures', { id: fixtureId });
    if (!f) return null;
    return {
      ...toFixture(f),
      events: f.events ? f.events.map(toEvent).filter((e): e is MatchEvent => e !== null) : null,
      lineups: f.lineups && f.lineups.length > 0 ? f.lineups.map(toLineup) : null,
      statistics: toStatistics(f.statistics, f.teams.home.id),
    };
  }

  async getStandings(competitionId: string, season: number): Promise<StandingTable[]> {
    const [entry] = await this.get<RawStanding[]>('/standings', { league: competitionId, season });
    if (!entry) return [];
    return entry.league.standings.map((group) => ({
      competitionId,
      group: group.length > 0 && group.length < 10 ? (group[0]!.group ?? null) : null,
      rows: group.map((r) => ({
        rank: r.rank,
        team: teamRef(r.team),
        played: r.all.played,
        won: r.all.win,
        drawn: r.all.draw,
        lost: r.all.lose,
        goalsFor: r.all.goals.for,
        goalsAgainst: r.all.goals.against,
        goalDiff: r.goalsDiff,
        points: r.points,
        zone: r.description ?? null,
      })),
    }));
  }

  async getTopScorers(competitionId: string, season: number): Promise<TopScorer[]> {
    const list = await this.get<RawTopScorer[]>('/players/topscorers', { league: competitionId, season });
    return list.flatMap((r, i) => {
      const s = r.statistics[0];
      if (!s) return [];
      return [
        {
          rank: i + 1,
          player: { id: String(r.player.id), name: r.player.name, photo: r.player.photo },
          team: teamRef(s.team),
          goals: s.goals.total ?? 0,
          assists: s.goals.assists,
          matches: s.games.appearences,
        },
      ];
    });
  }

  /** Pas encore branché : /players demande une saison et renvoie une ligne par compétition (À VÉRIFIER). */
  async getPlayer(_playerId: string): Promise<PlayerProfile | null> {
    return null;
  }

  async getSquad(clubId: string): Promise<Player[]> {
    const [squad] = await this.get<RawSquad[]>('/players/squads', { team: clubId });
    return (squad?.players ?? []).map((p) => ({
      id: String(p.id),
      name: p.name,
      number: p.number,
      position: p.position ? (POSITION[p.position] ?? null) : null,
      nationality: null, // absent de /players/squads
      photo: p.photo,
      age: p.age,
    }));
  }

  private toSummary(t: RawTeam, league: ClubSummary['league'], flag: string | null = null): ClubSummary {
    return {
      id: String(t.team.id),
      name: t.team.name,
      shortName: t.team.code,
      logo: t.team.logo,
      country: t.team.country,
      countryFlag: flag,
      league,
      colors: colorsForApiFootballTeam(t.team.id),
      founded: t.team.founded,
      venue: t.venue?.name ? { name: t.venue.name, city: t.venue.city, capacity: t.venue.capacity } : null,
    };
  }
}
