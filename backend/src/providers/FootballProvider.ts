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
} from '../../../shared/domain';

/**
 * Contract every football data source must fulfil. Implementations return
 * STATIVO's normalized domain objects and use `null` for unavailable data.
 */
export interface FootballProvider {
  info(): ProviderInfo;
  searchClubs(query: string): Promise<ClubSummary[]>;
  /** Leagues offered to browse clubs from (onboarding). */
  listLeagues(): Promise<LeagueSummary[]>;
  getLeagueClubs(leagueId: string, season: number): Promise<ClubSummary[]>;
  getClub(clubId: string): Promise<ClubSummary | null>;
  getClubSeasons(clubId: string): Promise<number[]>;
  getClubCompetitions(clubId: string, season: number): Promise<ClubCompetition[]>;
  getClubFixtures(clubId: string, season: number): Promise<Fixture[]>;
  getFixture(fixtureId: string): Promise<FixtureDetail | null>;
  getStandings(competitionId: string, season: number): Promise<StandingTable[]>;
  getSquad(clubId: string): Promise<Player[]>;
  /** Known gaps in a club's data, reported alongside its fixtures. */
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
