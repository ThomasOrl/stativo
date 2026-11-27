/**
 * STATIVO normalized domain model.
 *
 * Every football provider (demo, API-Football, …) is mapped by the backend into
 * these shapes, so the frontend never depends on a provider's raw format.
 *
 * Convention: a value that the provider does not supply is `null`, never `0`.
 * The UI must render `null` as "unavailable", not as a number.
 */

export type DataSource = 'demo' | 'api-football' | 'sportscore';

export interface ClubColors {
  primary: string;
  secondary: string;
  /** Optional third colour (e.g. Real Madrid gold). */
  accent?: string;
}

export interface Venue {
  name: string;
  city: string | null;
  capacity: number | null;
}

export interface TeamRef {
  id: string;
  name: string;
  shortName: string | null;
  logo: string | null;
}

export interface ClubSummary extends TeamRef {
  country: string | null;
  countryFlag: string | null;
  /** Main domestic league, when the provider exposes it. */
  league: { id: string; name: string } | null;
  colors: ClubColors | null;
  founded: number | null;
  venue: Venue | null;
}

/** A league offered for browsing clubs during onboarding. */
export interface LeagueSummary {
  id: string;
  name: string;
  country: string | null;
  countryFlag: string | null;
  logo: string | null;
}

export type CompetitionType = 'league' | 'cup' | 'continental' | 'supercup' | 'other';

export interface CompetitionRef {
  id: string;
  name: string;
  type: CompetitionType;
  logo: string | null;
  round: string | null;
}

/** A competition the selected club takes part in during a given season. */
export interface ClubCompetition {
  id: string;
  name: string;
  type: CompetitionType;
  country: string | null;
  logo: string | null;
  season: number;
  /** League/group position, or null when not applicable / unavailable. */
  position: number | null;
  points: number | null;
  played: number | null;
  /** Number of teams in the table the position refers to. */
  tableSize: number | null;
  /** Free text such as "Round of 16" or "Group A". */
  stage: string | null;
  /** Whether the club is still involved (null = unknown). */
  active: boolean | null;
}

export type MatchStatus =
  | 'scheduled'
  | 'live'
  | 'halftime'
  | 'finished'
  | 'postponed'
  | 'cancelled'
  | 'unknown';

export interface Fixture {
  id: string;
  season: number;
  competition: CompetitionRef;
  /** ISO-8601 kickoff in UTC. */
  kickoff: string;
  status: MatchStatus;
  /** Current minute when live, null otherwise. */
  minute: number | null;
  venue: Venue | null;
  home: TeamRef;
  away: TeamRef;
  score: { home: number | null; away: number | null };
  /** Penalty shoot-out score for knockout ties, null otherwise. */
  penalties: { home: number; away: number } | null;
}

export interface PlayerRef {
  id: string;
  name: string;
}

export type MatchEventType =
  | 'goal'
  | 'own-goal'
  | 'penalty-goal'
  | 'missed-penalty'
  | 'yellow'
  | 'second-yellow'
  | 'red'
  | 'substitution';

export interface MatchEvent {
  minute: number;
  extraMinute: number | null;
  type: MatchEventType;
  teamId: string;
  /** Scorer, booked player, or player coming ON for a substitution. */
  player: PlayerRef | null;
  /** Assist provider for goals, or player going OFF for a substitution. */
  related: PlayerRef | null;
}

export type Position = 'GK' | 'DEF' | 'MID' | 'FWD';

export interface LineupPlayer {
  id: string;
  name: string;
  number: number | null;
  position: Position | null;
}

export interface Lineup {
  teamId: string;
  formation: string | null;
  coach: string | null;
  startXI: LineupPlayer[];
  substitutes: LineupPlayer[];
}

export interface StatPair {
  home: number | null;
  away: number | null;
}

export interface MatchStatistics {
  possession: StatPair;
  shots: StatPair;
  shotsOnTarget: StatPair;
  corners: StatPair;
  fouls: StatPair;
}

export interface FixtureDetail extends Fixture {
  events: MatchEvent[] | null;
  lineups: Lineup[] | null;
  statistics: MatchStatistics | null;
}

export interface StandingRow {
  rank: number;
  team: TeamRef;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
  /** Provider label for the table zone ("Relegation", "Champions League league stage"), or null. */
  zone: string | null;
}

export interface StandingTable {
  competitionId: string;
  group: string | null;
  rows: StandingRow[];
}

export interface Player {
  id: string;
  name: string;
  number: number | null;
  position: Position | null;
  nationality: string | null;
  photo: string | null;
  age: number | null;
}

export interface ProviderInfo {
  source: DataSource;
  isDemo: boolean;
  label: string;
  currentSeason: number;
  /** Credit the data source requires on every page that shows its data. */
  attribution: { text: string; href: string } | null;
  /** What the source can supply, so the UI never overstates its figures. */
  coverage: {
    /** False when only a recent window of fixtures is available, not the whole season. */
    fullSeason: boolean;
    previousSeasons: boolean;
    squads: boolean;
  };
}

export interface ApiMeta {
  source: DataSource;
  isDemo: boolean;
  /** When the backend obtained this data from the provider (ISO). */
  fetchedAt: string;
  /** Set when the data for this club is knowingly incomplete. */
  notice?: DataNotice;
}

/**
 * - `league-only`: the source's own schedule for the club is unusable, so it
 *   was rebuilt from league opponents' schedules (cups and Europe may be missing).
 */
export type DataNotice = 'league-only';

export interface ApiSuccess<T> {
  data: T;
  meta: ApiMeta;
}

export interface ApiErrorBody {
  error: { code: string; message: string };
}

export const LIVE_STATUSES: readonly MatchStatus[] = ['live', 'halftime'];

export function isLive(status: MatchStatus): boolean {
  return LIVE_STATUSES.includes(status);
}

/** Season label "2026/27" from the season start year. */
export function seasonLabel(season: number): string {
  return `${season}/${String((season + 1) % 100).padStart(2, '0')}`;
}

/** European season start year for a given date (seasons start in July). */
export function seasonForDate(date: Date): number {
  return date.getUTCMonth() >= 6 ? date.getUTCFullYear() : date.getUTCFullYear() - 1;
}
