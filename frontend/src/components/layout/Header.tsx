import { seasonLabel } from '@shared/domain';
import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { ClubLogo } from '@/components/common/ClubLogo';
import { DemoNotice } from '@/components/common/DemoNotice';
import { useSelectedClub } from '@/context/ClubContext';
import { useLastSync } from '@/hooks/useLastSync';
import { useNow } from '@/hooks/useNow';
import { useCurrentSeason } from '@/hooks/useSeason';
import { formatDate, formatRelative, formatToday, shortAge } from '@/utils/format';

export function Header() {
  const club = useSelectedClub();
  const season = useCurrentSeason();
  const now = useNow(30_000);
  const lastSync = useLastSync();
  const fetching = useIsFetching() > 0;
  const queryClient = useQueryClient();
  const synced = lastSync ? `Synced ${formatRelative(lastSync, now)}` : 'Not synced yet';

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl supports-backdrop-filter:bg-bg/70">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:px-6 lg:px-10 lg:py-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <ClubLogo src={club.logo} name={club.name} className="size-9 sm:size-10" />
          <div className="min-w-0">
            <p className="truncate text-[1.05rem] leading-tight font-semibold tracking-[-0.01em] sm:text-lg">{club.name}</p>
            <p className="truncate text-xs text-muted sm:text-[0.8rem]">
              <span className="sm:hidden">
                {seasonLabel(season)}, {formatDate(new Date(now).toISOString())}
              </span>
              <span className="hidden sm:inline">
                Season {seasonLabel(season)}, {formatToday(new Date(now))}
              </span>
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <DemoNotice />
          <button
            type="button"
            onClick={() => void queryClient.invalidateQueries()}
            className="flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-xs text-muted transition-colors hover:text-ink"
            title={lastSync ? `Last sync ${new Date(lastSync).toLocaleString()}` : undefined}
            aria-label={`Refresh data. ${synced}`}
          >
            <RefreshCw className={fetching ? 'size-3.5 animate-spin motion-reduce:animate-none' : 'size-3.5'} aria-hidden="true" />
            <span className="tabular sm:hidden" aria-hidden="true">
              {lastSync ? shortAge(lastSync, now) : '–'}
            </span>
            <span className="hidden sm:inline" aria-hidden="true">
              {synced}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
