import type { ApiSuccess } from '@shared/domain';
import { useQueryClient } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

/** Most recent provider sync time across all loaded club data. */
export function useLastSync(): string | null {
  const client = useQueryClient();
  const cache = client.getQueryCache();
  return useSyncExternalStore(
    (onChange) => cache.subscribe(onChange),
    () => {
      let latest: string | null = null;
      for (const q of cache.findAll()) {
        if (q.queryKey[1] === 'search') continue;
        const fetchedAt = (q.state.data as ApiSuccess<unknown> | undefined)?.meta?.fetchedAt;
        if (fetchedAt && (!latest || fetchedAt > latest)) latest = fetchedAt;
      }
      return latest;
    },
  );
}
