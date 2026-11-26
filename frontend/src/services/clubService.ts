import type { ClubSummary, LeagueSummary, ProviderInfo } from '@shared/domain';
import { apiGet } from './footballApi';

export const clubService = {
  search: (query: string, signal?: AbortSignal) => apiGet<ClubSummary[]>('/clubs/search', { q: query }, signal),
  leagues: (signal?: AbortSignal) => apiGet<LeagueSummary[]>('/leagues', undefined, signal),
  leagueClubs: (leagueId: string, season: number, signal?: AbortSignal) =>
    apiGet<ClubSummary[]>(`/leagues/${encodeURIComponent(leagueId)}/clubs`, { season }, signal),
  get: (clubId: string, signal?: AbortSignal) => apiGet<ClubSummary>(`/clubs/${encodeURIComponent(clubId)}`, undefined, signal),
  seasons: (clubId: string, signal?: AbortSignal) => apiGet<number[]>(`/clubs/${encodeURIComponent(clubId)}/seasons`, undefined, signal),
  providerInfo: async (signal?: AbortSignal) => (await apiGet<ProviderInfo>('/meta', undefined, signal)).data,
};
