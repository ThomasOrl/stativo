import type { Player } from '@shared/domain';
import { apiGet } from './footballApi';

export const playerService = {
  squad: (clubId: string, signal?: AbortSignal) => apiGet<Player[]>(`/clubs/${encodeURIComponent(clubId)}/squad`, undefined, signal),
};
