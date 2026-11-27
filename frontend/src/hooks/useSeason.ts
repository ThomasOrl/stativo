import { seasonForDate } from '@shared/domain';
import { useProviderInfo } from './useFootballData';

/** La saison en cours chez le fournisseur, ou à défaut la saison du calendrier. */
export function useCurrentSeason(): number {
  const { data } = useProviderInfo();
  return data?.currentSeason ?? seasonForDate(new Date());
}
