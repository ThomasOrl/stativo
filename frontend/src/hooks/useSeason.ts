import { seasonForDate } from '@shared/domain';
import { useProviderInfo } from './useFootballData';

/** The provider's current season, falling back to the calendar season. */
export function useCurrentSeason(): number {
  const { data } = useProviderInfo();
  return data?.currentSeason ?? seasonForDate(new Date());
}
