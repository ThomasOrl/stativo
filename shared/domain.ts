/**
 * Modèle de domaine normalisé de Stativo.
 *
 * Chaque fournisseur (démo, SportScore, API-Football…) est converti par le backend
 * vers ces formes : le frontend ne dépend jamais du format brut d'un fournisseur.
 *
 * Convention : une valeur que le fournisseur ne donne pas vaut `null`, jamais `0`.
 * L'interface doit afficher `null` comme « non disponible », pas comme un nombre.
 */

export type DataSource = 'demo' | 'api-football' | 'sportscore';

export interface ClubColors {
  primary: string;
  secondary: string;
  /** Troisième couleur facultative (par exemple l'or du Real Madrid). */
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
  /** Championnat national principal, quand le fournisseur l'indique. */
  league: { id: string; name: string } | null;
  colors: ClubColors | null;
  founded: number | null;
  venue: Venue | null;
}

/** Un championnat proposé pour parcourir les clubs pendant l'accueil. */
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

/** Une compétition à laquelle le club participe pendant une saison donnée. */
export interface ClubCompetition {
  id: string;
  name: string;
  type: CompetitionType;
  country: string | null;
  logo: string | null;
  season: number;
  /** Position au classement ou dans le groupe, ou null si sans objet ou indisponible. */
  position: number | null;
  points: number | null;
  played: number | null;
  /** Nombre d'équipes du classement auquel la position se rapporte. */
  tableSize: number | null;
  /** Texte libre, comme « Huitièmes de finale » ou « Groupe A ». */
  stage: string | null;
  /** Le club est-il encore en lice (null = inconnu). */
  active: boolean | null;
}

export type MatchStatus = 'scheduled' | 'live' | 'halftime' | 'finished' | 'postponed' | 'cancelled' | 'unknown';

export interface Fixture {
  id: string;
  season: number;
  competition: CompetitionRef;
  /** Coup d'envoi au format ISO-8601, en UTC. */
  kickoff: string;
  status: MatchStatus;
  /** Minute en cours pendant le direct, null sinon. */
  minute: number | null;
  venue: Venue | null;
  home: TeamRef;
  away: TeamRef;
  score: { home: number | null; away: number | null };
  /** Score de la séance de tirs au but pour les matchs à élimination directe, null sinon. */
  penalties: { home: number; away: number } | null;
}

export interface PlayerRef {
  id: string;
  name: string;
}

export type MatchEventType = 'goal' | 'own-goal' | 'penalty-goal' | 'missed-penalty' | 'yellow' | 'second-yellow' | 'red' | 'substitution';

export interface MatchEvent {
  minute: number;
  extraMinute: number | null;
  type: MatchEventType;
  teamId: string;
  /** Buteur, joueur averti, ou joueur qui ENTRE lors d'un remplacement. */
  player: PlayerRef | null;
  /** Passeur décisif pour un but, ou joueur qui SORT lors d'un remplacement. */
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
  /** Libellé de zone du fournisseur (« Relegation », « Champions League league stage »), ou null. */
  zone: string | null;
}

export interface StandingTable {
  competitionId: string;
  group: string | null;
  rows: StandingRow[];
}

/**
 * Un joueur vu dans les compositions récentes du club. Quand la source n'a pas
 * d'effectif officiel (SportScore), c'est la seule façon honnête de le reconstituer.
 */
export interface SquadPlayer {
  id: string;
  name: string;
  /** Numéro et poste lors de sa dernière apparition. */
  number: number | null;
  position: Position | null;
  starts: number;
  /** Entrées en jeu en cours de match. */
  cameOn: number;
  /** Matchs passés sur le banc sans entrer. */
  unusedSub: number;
  goals: number;
  /** null quand la source ne fournit jamais les passes décisives. */
  assists: number | null;
  yellowCards: number;
  redCards: number;
  /** Coup d'envoi de son dernier match dans la feuille de match (ISO). */
  lastSeen: string;
}

/**
 * Fiche d'un joueur. Chez SportScore, les statistiques détaillées ne portent que sur
 * une seule compétition (celle de son dernier match) : `competition` le dit toujours.
 */
export interface PlayerProfile {
  id: string;
  name: string;
  photo: string | null;
  team: TeamRef | null;
  /** Compétition à laquelle se rapportent les statistiques, null sans statistiques. */
  competition: string | null;
  stats: PlayerStats | null;
}

/** Chaque valeur vaut null quand la source ne la fournit pas. */
export interface PlayerStats {
  matches: number | null;
  minutes: number | null;
  goals: number | null;
  assists: number | null;
  shots: number | null;
  shotsOnTarget: number | null;
  passes: number | null;
  /** Nombre de passes réussies (et non un pourcentage, malgré le nom du champ chez SportScore). */
  accuratePasses: number | null;
  keyPasses: number | null;
  dribbles: number | null;
  tackles: number | null;
  interceptions: number | null;
  yellowCards: number | null;
  redCards: number | null;
}

export interface SquadReport {
  /** Matchs terminés dont la composition du club est connue. */
  matchesWithLineups: number;
  /** Matchs terminés dans la fenêtre de la source. */
  matchesPlayed: number;
  players: SquadPlayer[];
}

/** Un joueur de la liste des meilleurs buteurs d'une compétition. */
export interface TopScorer {
  rank: number;
  player: { id: string; name: string; photo: string | null };
  team: TeamRef;
  goals: number;
  assists: number | null;
  matches: number | null;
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
  /** Mention que la source de données exige sur chaque page qui affiche ses données. */
  attribution: { text: string; href: string } | null;
  /** Ce que la source peut fournir, pour que l'interface n'exagère jamais ses chiffres. */
  coverage: {
    /** Faux quand seule une fenêtre récente de matchs est disponible, pas la saison entière. */
    fullSeason: boolean;
    previousSeasons: boolean;
    squads: boolean;
  };
  /**
   * Compétition de l'onglet dédié, ouverte à tous les clubs quel que soit le club favori
   * (la Ligue des champions chez SportScore, une coupe fictive en démo), ou null si la source n'en propose pas.
   */
  featuredCompetition: { id: string; name: string } | null;
}

export interface ApiMeta {
  source: DataSource;
  isDemo: boolean;
  /** Moment où le backend a obtenu ces données auprès du fournisseur (ISO). */
  fetchedAt: string;
  /** Données servies depuis le cache alors qu'une version plus récente est en cours de calcul : à redemander bientôt. */
  refreshing?: boolean;
  /** Renseigné quand on sait que les données de ce club sont incomplètes. */
  notice?: DataNotice;
}

/**
 * - `league-only` : le calendrier propre au club est inutilisable chez la source ; il a été
 *   reconstruit à partir de ceux des adversaires en championnat (coupes et Europe peuvent manquer).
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

/** Libellé de saison « 2026/27 » à partir de l'année de début. */
export function seasonLabel(season: number): string {
  return `${season}/${String((season + 1) % 100).padStart(2, '0')}`;
}

/** Année de début de la saison européenne pour une date donnée (les saisons commencent en juillet). */
export function seasonForDate(date: Date): number {
  return date.getUTCMonth() >= 6 ? date.getUTCFullYear() : date.getUTCFullYear() - 1;
}
