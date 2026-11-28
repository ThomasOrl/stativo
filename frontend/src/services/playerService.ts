import type { PlayerProfile, SquadReport } from '@shared/domain';
import { apiGet } from './footballApi';

export const playerService = {
  /** Effectif reconstitué à partir des compositions des matchs récents. */
  squadReport: (clubId: string, season: number, signal?: AbortSignal) =>
    apiGet<SquadReport>(`/clubs/${encodeURIComponent(clubId)}/squad-report`, { season }, signal),
  profile: (playerId: string, signal?: AbortSignal) => apiGet<PlayerProfile>(`/players/${encodeURIComponent(playerId)}`, undefined, signal),
};
