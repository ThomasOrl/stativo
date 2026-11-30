import type {
  ClubCompetition,
  ClubSummary,
  Fixture,
  FixtureDetail,
  LeagueSummary,
  Player,
  DataNotice,
  ProviderInfo,
  StandingTable,
  TopScorer,
  PlayerProfile,
} from '../../../shared/domain';

/**
 * Contrat que doit respecter chaque source de données foot. Les implémentations
 * renvoient les objets normalisés de Stativo et utilisent `null` pour toute donnée indisponible.
 */
export interface FootballProvider {
  info(): ProviderInfo;
  searchClubs(query: string): Promise<ClubSummary[]>;
  /** Championnats dans lesquels on peut parcourir les clubs (accueil). */
  listLeagues(): Promise<LeagueSummary[]>;
  getLeagueClubs(leagueId: string, season: number): Promise<ClubSummary[]>;
  getClub(clubId: string): Promise<ClubSummary | null>;
  getClubSeasons(clubId: string): Promise<number[]>;
  getClubCompetitions(clubId: string, season: number): Promise<ClubCompetition[]>;
  getClubFixtures(clubId: string, season: number): Promise<Fixture[]>;
  getFixture(fixtureId: string): Promise<FixtureDetail | null>;
  getStandings(competitionId: string, season: number): Promise<StandingTable[]>;
  /** Tous les matchs connus d'une compétition, tous clubs confondus, triés par coup d'envoi. */
  getCompetitionFixtures(competitionId: string, season: number): Promise<Fixture[]>;
  /** Meilleurs buteurs de la compétition, du premier au dernier ; vide si la source n'en a pas. */
  getTopScorers(competitionId: string, season: number): Promise<TopScorer[]>;
  /** Fiche d'un joueur, ou null si la source ne le connaît pas. */
  getPlayer(playerId: string): Promise<PlayerProfile | null>;
  getSquad(clubId: string): Promise<Player[]>;
  /** Lacunes connues dans les données d'un club, renvoyées avec ses matchs. */
  clubNotice?(clubId: string): DataNotice | null;
}

export class ProviderError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status = 502,
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}
