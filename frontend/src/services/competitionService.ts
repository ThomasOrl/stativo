import type { ClubCompetition, Fixture, StandingTable } from '@shared/domain';
import { apiGet } from './footballApi';

export const competitionService = {
  forClub: (clubId: string, season: number, signal?: AbortSignal) =>
    apiGet<ClubCompetition[]>(`/clubs/${encodeURIComponent(clubId)}/competitions`, { season }, signal),
  standings: (competitionId: string, season: number, signal?: AbortSignal) =>
    apiGet<StandingTable[]>(`/competitions/${encodeURIComponent(competitionId)}/standings`, { season }, signal),
  /** Tous les matchs connus de la compétition, tous clubs confondus. */
  fixtures: (competitionId: string, season: number, signal?: AbortSignal) =>
    apiGet<Fixture[]>(`/competitions/${encodeURIComponent(competitionId)}/fixtures`, { season }, signal),
};

const ORDER = { league: 0, continental: 1, cup: 2, supercup: 3, other: 4 } as const;

export function sortCompetitions(list: ClubCompetition[]): ClubCompetition[] {
  return [...list].sort((a, b) => ORDER[a.type] - ORDER[b.type] || a.name.localeCompare(b.name));
}
