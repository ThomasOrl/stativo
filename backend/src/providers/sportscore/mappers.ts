/**
 * Conversion SportScore → modèle Stativo. Fonctions pures, formats observés sur
 * l'API réelle (2026-11-26). Tout ce que SportScore n'envoie pas reste à `null`.
 */
import type {
  CompetitionType,
  Fixture,
  Lineup,
  LineupPlayer,
  MatchEvent,
  MatchEventType,
  MatchStatistics,
  MatchStatus,
  Position,
  StandingTable,
  TopScorer,
  PlayerProfile,
  TeamRef,
} from '../../../../shared/domain';
import { seasonForDate } from '../../../../shared/domain';

/* ---------- Formats bruts (champs utilisés) ---------- */

export interface RawMatch {
  home: string;
  away: string;
  home_logo: string;
  away_logo: string;
  home_score: string | null;
  away_score: string | null;
  status: string;
  status_text: string;
  live_minute: number | string | null;
  time: string;
  competition: string;
  competition_logo: string;
  url: string;
  home_slug: string;
  away_slug: string;
  competition_slug: string;
  country: string;
}

export interface RawTeamSchedule {
  team: { name: string; logo: string; slug: string };
  matches: RawMatch[];
  updated: string;
}

export interface RawIncident {
  time: number;
  type: string;
  side: 'home' | 'away';
  player: string;
  slug?: string;
  player_in?: string;
  player_out?: string;
}

export interface RawLineupPlayer {
  name: string;
  number: number | null;
  position: string | null;
  slug: string;
}

export interface RawMatchDetail {
  match: RawMatch & {
    incidents?: RawIncident[];
    stats?: unknown;
    lineups?: {
      home_formation: string | null;
      away_formation: string | null;
      home_coach: string | null;
      away_coach: string | null;
      home_xi?: RawLineupPlayer[];
      home_subs?: RawLineupPlayer[];
      away_xi?: RawLineupPlayer[];
      away_subs?: RawLineupPlayer[];
    } | null;
  };
  updated: string;
}

export interface RawStandings {
  competition: string;
  competition_logo: string;
  competition_slug: string;
  tables: Array<{
    group: string;
    rows: Array<{
      pos: number;
      team: string;
      team_logo: string;
      team_slug: string;
      p: number;
      w: number;
      d: number;
      l: number;
      gf: number;
      ga: number;
      gd: number;
      pts: number;
      promo_name?: string;
    }>;
  }>;
}

export interface RawTopScorers {
  scorers?: Array<{
    rank: number;
    player: string;
    player_logo: string;
    player_slug: string;
    team: string;
    team_logo: string;
    team_slug: string;
    goals: number;
    assists?: number | null;
    matches?: number | null;
  }>;
}

export interface RawPlayer {
  player?: { name: string; logo: string; slug: string };
  stats?: Partial<{
    team: string;
    team_logo: string;
    competition: string;
    matches: number;
    minutes: number;
    goals: number;
    assists: number;
    shots: number;
    shots_on_target: number;
    passes: number;
    passes_accuracy: number;
    key_passes: number;
    dribbles: number;
    tackles: number;
    interceptions: number;
    yellow_cards: number;
    red_cards: number;
  }>;
}

/* ---------- Utilitaires ---------- */

const orNull = (s: string | null | undefined) => (s && s.trim() ? s : null);

function toInt(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : parseInt(v, 10);
  return Number.isFinite(n) ? n : null;
}

/** Les URL de match SportScore ont la forme /football/match/{domicile-vs-exterieur}/{id}/ */
export function parseMatchUrl(url: string): { pair: string; matchId: string } | null {
  const m = /\/match\/([a-z0-9-]+)\/([a-z0-9]+)\/?$/i.exec(url);
  return m ? { pair: m[1]!, matchId: m[2]! } : null;
}

/** Notre identifiant de match : « {matchId}-{domicile-vs-exterieur} ». La partie id ne contient pas de tiret. */
export function fixtureIdFor(raw: RawMatch): string {
  const parsed = parseMatchUrl(raw.url);
  return parsed ? `${parsed.matchId}-${parsed.pair}` : `x-${raw.home_slug}-vs-${raw.away_slug}`;
}

export function splitFixtureId(id: string): { matchId: string; pair: string } | null {
  const i = id.indexOf('-');
  if (i <= 0) return null;
  return { matchId: id.slice(0, i), pair: id.slice(i + 1) };
}

export function mapStatus(status: string, statusText: string, liveMinute: number | null): MatchStatus {
  const s = `${status} ${statusText}`.toLowerCase();
  if (/half[\s-]?time|\bht\b/.test(s)) return 'halftime';
  if (/postpon|delay|suspend|interrupt/.test(s)) return 'postponed';
  if (/cancel|abandon/.test(s)) return 'cancelled';
  if (/finish|ended|full[\s-]?time|after|aet|penalt/.test(s)) return 'finished';
  if (/live|play|progress|1st|2nd|first half|second half|extra/.test(s)) return 'live';
  if (/upcoming|not started|scheduled|tbd/.test(s)) return 'scheduled';
  return liveMinute !== null ? 'live' : 'unknown';
}

export function competitionType(name: string): CompetitionType {
  if (/super\s?cup|supercopa|supercoppa|supercup|community shield|trophée des champions|intercontinental/i.test(name)) return 'supercup';
  if (/uefa|champions league|europa|conference league|libertadores|sudamericana|concacaf|afc |caf /i.test(name)) return 'continental';
  if (/cup|copa|coppa|pokal|coupe|taça|beker|trophy|shield/i.test(name)) return 'cup';
  if (/friendly/i.test(name)) return 'other';
  return 'league';
}

const teamRef = (name: string, slug: string, logo: string): TeamRef => ({ id: slug, name, shortName: null, logo: orNull(logo) });

/* ---------- Conversions ---------- */

export function mapMatch(raw: RawMatch): Fixture {
  const minute = toInt(raw.live_minute);
  const status = mapStatus(raw.status, raw.status_text, minute);
  const started = status !== 'scheduled' && status !== 'postponed' && status !== 'cancelled' && status !== 'unknown';
  return {
    id: fixtureIdFor(raw),
    season: seasonForDate(new Date(raw.time)),
    competition: {
      id: raw.competition_slug,
      name: raw.competition,
      type: competitionType(raw.competition),
      logo: orNull(raw.competition_logo),
      round: null,
    },
    kickoff: new Date(raw.time).toISOString(),
    status,
    minute: status === 'live' || status === 'halftime' ? minute : null,
    venue: null,
    home: teamRef(raw.home, raw.home_slug, raw.home_logo),
    away: teamRef(raw.away, raw.away_slug, raw.away_logo),
    score: started ? { home: toInt(raw.home_score), away: toInt(raw.away_score) } : { home: null, away: null },
    penalties: null,
  };
}

function eventType(type: string): MatchEventType | null {
  const t = type.toLowerCase();
  if (t.includes('substitution')) return 'substitution';
  if (t.includes('own goal')) return 'own-goal';
  if (t.includes('missed') || t.includes('saved penalty')) return 'missed-penalty';
  if (t.includes('penalty') && t.includes('goal')) return 'penalty-goal';
  if (t === 'penalty') return 'penalty-goal';
  if (t.includes('goal')) return 'goal';
  if (t.includes('second yellow') || t.includes('yellow/red') || t.includes('yellow red')) return 'second-yellow';
  if (t.includes('red')) return 'red';
  if (t.includes('yellow')) return 'yellow';
  return null;
}

export function mapIncidents(incidents: RawIncident[], homeSlug: string, awaySlug: string): MatchEvent[] {
  const ref = (name: string | undefined, slug?: string) => (name && name.trim() ? { id: slug || name, name } : null);
  return incidents.flatMap((i): MatchEvent[] => {
    const type = eventType(i.type);
    if (!type) return [];
    // Un but contre son camp est compté pour l'équipe qui en profite ; le `side` de SportScore désigne cette équipe.
    const teamId = i.side === 'home' ? homeSlug : awaySlug;
    if (type === 'substitution') {
      return [{ minute: i.time, extraMinute: null, type, teamId, player: ref(i.player_in), related: ref(i.player_out) }];
    }
    // SportScore ne fournit pas les passes décisives : `related` reste à null.
    return [{ minute: i.time, extraMinute: null, type, teamId, player: ref(i.player, i.slug), related: null }];
  });
}

const POSITIONS: Record<string, Position> = { G: 'GK', D: 'DEF', M: 'MID', F: 'FWD' };

function lineupPlayer(p: RawLineupPlayer): LineupPlayer {
  // SportScore met 0 quand il ne connaît pas le numéro : aucun maillot ne porte le 0, c'est donc « inconnu ».
  return { id: p.slug || p.name, name: p.name, number: p.number ? p.number : null, position: p.position ? (POSITIONS[p.position] ?? null) : null };
}

export function mapLineups(raw: RawMatchDetail['match']['lineups'], homeSlug: string, awaySlug: string): Lineup[] | null {
  if (!raw || !raw.home_xi?.length || !raw.away_xi?.length) return null;
  return [
    {
      teamId: homeSlug,
      formation: raw.home_formation,
      coach: raw.home_coach,
      startXI: raw.home_xi.map(lineupPlayer),
      substitutes: (raw.home_subs ?? []).map(lineupPlayer),
    },
    {
      teamId: awaySlug,
      formation: raw.away_formation,
      coach: raw.away_coach,
      startXI: raw.away_xi.map(lineupPlayer),
      substitutes: (raw.away_subs ?? []).map(lineupPlayer),
    },
  ];
}

/**
 * Statistiques de match. Tous les matchs testés jusqu'ici renvoient `stats: []`,
 * donc le format des éléments n'est pas confirmé : on accepte { type|name|label, home, away }
 * et on renvoie null quand rien de reconnaissable n'est présent.
 */
export function mapStatistics(raw: unknown): MatchStatistics | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const items = raw.filter((x): x is Record<string, unknown> => typeof x === 'object' && x !== null);
  const find = (re: RegExp) => {
    const item = items.find((x) => re.test(String(x.type ?? x.name ?? x.label ?? '')));
    const num = (v: unknown) => (v === null || v === undefined ? null : Number.isFinite(parseFloat(String(v))) ? parseFloat(String(v)) : null);
    return { home: num(item?.home), away: num(item?.away) };
  };
  const stats: MatchStatistics = {
    possession: find(/possession/i),
    shots: find(/^(total )?shots$|shots total/i),
    shotsOnTarget: find(/on target|on goal/i),
    corners: find(/corner/i),
    fouls: find(/foul/i),
  };
  const any = Object.values(stats).some((p) => p.home !== null || p.away !== null);
  return any ? stats : null;
}

export function mapStandings(raw: RawStandings): StandingTable[] {
  return raw.tables.map((t) => ({
    competitionId: raw.competition_slug,
    group: orNull(t.group),
    rows: t.rows.map((r) => ({
      rank: r.pos,
      team: teamRef(r.team, r.team_slug, r.team_logo),
      played: r.p,
      won: r.w,
      drawn: r.d,
      lost: r.l,
      goalsFor: r.gf,
      goalsAgainst: r.ga,
      goalDiff: r.gd,
      points: r.pts,
      zone: orNull(r.promo_name),
    })),
  }));
}

export function mapTopScorers(raw: RawTopScorers): TopScorer[] {
  return (raw.scorers ?? []).map((s) => ({
    rank: s.rank,
    player: { id: s.player_slug || s.player, name: s.player, photo: orNull(s.player_logo) },
    team: teamRef(s.team, s.team_slug, s.team_logo),
    goals: s.goals,
    assists: typeof s.assists === 'number' ? s.assists : null,
    matches: typeof s.matches === 'number' ? s.matches : null,
  }));
}

/** Un nombre, ou null : on ne transforme jamais une valeur absente en 0. */
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export function mapPlayer(raw: RawPlayer): PlayerProfile | null {
  if (!raw.player) return null;
  const s = raw.stats ?? {};
  // Les gardiens et les jeunes joueurs reviennent souvent avec `stats: {}` : pas de statistiques.
  const hasStats = Object.keys(s).length > 0;
  const teamSlug = (s.team ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return {
    id: raw.player.slug,
    name: raw.player.name,
    photo: orNull(raw.player.logo),
    team: s.team ? teamRef(s.team, teamSlug, s.team_logo ?? '') : null,
    competition: hasStats ? orNull(s.competition) : null,
    stats: hasStats
      ? {
          matches: num(s.matches),
          minutes: num(s.minutes),
          goals: num(s.goals),
          assists: num(s.assists),
          shots: num(s.shots),
          shotsOnTarget: num(s.shots_on_target),
          passes: num(s.passes),
          // `passes_accuracy` est un nombre de passes réussies (79 sur 87 pour un joueur testé), pas un %.
          accuratePasses: num(s.passes_accuracy),
          keyPasses: num(s.key_passes),
          dribbles: num(s.dribbles),
          tackles: num(s.tackles),
          interceptions: num(s.interceptions),
          yellowCards: num(s.yellow_cards),
          redCards: num(s.red_cards),
        }
      : null,
  };
}
