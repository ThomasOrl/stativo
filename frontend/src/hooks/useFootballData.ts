import { isLive } from '@shared/domain';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { clubService } from '@/services/clubService';
import { competitionService, sortCompetitions } from '@/services/competitionService';
import { fixtureService, refreshIntervalFor } from '@/services/fixtureService';
import { playerService } from '@/services/playerService';

/** Le backend a servi une version en cache pendant qu'il recalcule : on revient la chercher quelques secondes plus tard. */
const REFRESHING_POLL_MS = 8_000;

export const queryKeys = {
  provider: ['provider'] as const,
  search: (q: string) => ['clubs', 'search', q] as const,
  club: (id: string) => ['clubs', id] as const,
  leagues: ['leagues'] as const,
  leagueClubs: (id: string, season: number) => ['leagues', id, 'clubs', season] as const,
  fixtures: (id: string, season: number) => ['clubs', id, 'fixtures', season] as const,
  competitions: (id: string, season: number) => ['clubs', id, 'competitions', season] as const,
  fixture: (id: string) => ['fixtures', id] as const,
  squad: (id: string, season: number) => ['clubs', id, 'squad', season] as const,
  player: (id: string) => ['players', id] as const,
  standings: (id: string, season: number) => ['competitions', id, 'standings', season] as const,
  competitionFixtures: (id: string, season: number) => ['competitions', id, 'fixtures', season] as const,
  topScorers: (id: string, season: number) => ['competitions', id, 'topscorers', season] as const,
};

export function useProviderInfo() {
  return useQuery({ queryKey: queryKeys.provider, queryFn: ({ signal }) => clubService.providerInfo(signal), staleTime: Infinity });
}

export function useClubSearch(query: string) {
  return useQuery({
    queryKey: queryKeys.search(query),
    queryFn: ({ signal }) => clubService.search(query, signal),
    placeholderData: keepPreviousData,
    staleTime: 10 * 60_000,
  });
}

export function useLeagues() {
  return useQuery({ queryKey: queryKeys.leagues, queryFn: ({ signal }) => clubService.leagues(signal), staleTime: 60 * 60_000 });
}

/** N'importe quel club, pas seulement le favori : sert la page d'une équipe adverse. */
export function useClubInfo(clubId: string) {
  return useQuery({ queryKey: queryKeys.club(clubId), queryFn: ({ signal }) => clubService.get(clubId, signal), staleTime: 24 * 60 * 60_000 });
}

/** Chargé à la demande, seulement quand on ouvre le championnat. */
export function useLeagueClubs(leagueId: string, season: number, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.leagueClubs(leagueId, season),
    queryFn: ({ signal }) => clubService.leagueClubs(leagueId, season, signal),
    enabled,
    staleTime: 60 * 60_000,
  });
}

export function useClubFixtures(clubId: string, season: number) {
  return useQuery({
    queryKey: queryKeys.fixtures(clubId, season),
    queryFn: ({ signal }) => fixtureService.forClub(clubId, season, signal),
    refetchInterval: (q) => refreshIntervalFor(q.state.data?.data),
    staleTime: 20_000,
  });
}

export function useClubCompetitions(clubId: string, season: number) {
  return useQuery({
    queryKey: queryKeys.competitions(clubId, season),
    queryFn: ({ signal }) => competitionService.forClub(clubId, season, signal),
    select: (res) => ({ ...res, data: sortCompetitions(res.data) }),
    staleTime: 5 * 60_000,
  });
}

/** Désactivé tant qu'aucune compétition n'est choisie. */
export function useTopScorers(competitionId: string | undefined, season: number) {
  return useQuery({
    queryKey: queryKeys.topScorers(competitionId ?? '', season),
    queryFn: ({ signal }) => competitionService.topScorers(competitionId!, season, signal),
    enabled: Boolean(competitionId),
    staleTime: 30 * 60_000,
  });
}

/** Désactivé tant qu'aucune compétition n'est choisie. */
export function useStandings(competitionId: string | undefined, season: number) {
  return useQuery({
    queryKey: queryKeys.standings(competitionId ?? '', season),
    queryFn: ({ signal }) => competitionService.standings(competitionId!, season, signal),
    enabled: Boolean(competitionId),
    staleTime: 5 * 60_000,
  });
}

/** Matchs de toute une compétition ; rafraîchis vite pendant un direct, comme le calendrier du club. */
export function useCompetitionFixtures(competitionId: string | undefined, season: number) {
  return useQuery({
    queryKey: queryKeys.competitionFixtures(competitionId ?? '', season),
    queryFn: ({ signal }) => competitionService.fixtures(competitionId!, season, signal),
    enabled: Boolean(competitionId),
    refetchInterval: (q) => (q.state.data?.meta.refreshing ? REFRESHING_POLL_MS : refreshIntervalFor(q.state.data?.data)),
    staleTime: 20_000,
  });
}

export function useFixture(fixtureId: string) {
  return useQuery({
    queryKey: queryKeys.fixture(fixtureId),
    queryFn: ({ signal }) => fixtureService.get(fixtureId, signal),
    refetchInterval: (q) => {
      const f = q.state.data?.data;
      if (!f) return false;
      if (isLive(f.status)) return 30_000;
      return f.status === 'scheduled' && new Date(f.kickoff).getTime() - Date.now() < 10 * 60_000 ? 60_000 : false;
    },
    staleTime: 20_000,
  });
}

/** Chargé seulement quand une fiche joueur s'ouvre. */
export function usePlayerProfile(playerId: string | null) {
  return useQuery({
    queryKey: queryKeys.player(playerId ?? ''),
    queryFn: ({ signal }) => playerService.profile(playerId!, signal),
    enabled: Boolean(playerId),
    staleTime: 60 * 60_000,
  });
}

export function useSquadReport(clubId: string, season: number) {
  return useQuery({
    queryKey: queryKeys.squad(clubId, season),
    queryFn: ({ signal }) => playerService.squadReport(clubId, season, signal),
    refetchInterval: (q) => (q.state.data?.meta.refreshing ? REFRESHING_POLL_MS : false),
    staleTime: 10 * 60_000,
  });
}
