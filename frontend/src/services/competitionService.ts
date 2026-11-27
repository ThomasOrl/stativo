import type { ClubCompetition, StandingTable, TopScorer } from '@shared/domain';
import { apiGet } from './footballApi';

export const competitionService = {
  forClub: (clubId: string, season: number, signal?: AbortSignal) =>
    apiGet<ClubCompetition[]>(`/clubs/${encodeURIComponent(clubId)}/competitions`, { season }, signal),
  standings: (competitionId: string, season: number, signal?: AbortSignal) =>
    apiGet<StandingTable[]>(`/competitions/${encodeURIComponent(competitionId)}/standings`, { season }, signal),
  topScorers: (competitionId: string, season: number, signal?: AbortSignal) =>
    apiGet<TopScorer[]>(`/competitions/${encodeURIComponent(competitionId)}/topscorers`, { season }, signal),
};

const ORDER = { league: 0, continental: 1, cup: 2, supercup: 3, other: 4 } as const;

export function sortCompetitions(list: ClubCompetition[]): ClubCompetition[] {
  return [...list].sort((a, b) => ORDER[a.type] - ORDER[b.type] || a.name.localeCompare(b.name));
}
