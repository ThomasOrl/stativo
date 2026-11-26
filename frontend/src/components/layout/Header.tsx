import { seasonLabel } from '@shared/domain';
import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Settings } from 'lucide-react';
import { Link } from 'react-router';
import { ClubLogo } from '@/components/common/ClubLogo';
import { DemoNotice } from '@/components/common/DemoNotice';
import { StativoMark } from '@/components/common/StativoLogo';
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
  const synced = lastSync ? `synced ${formatRelative(lastSync, now)}` : 'not synced yet';
  const refresh = () => void queryClient.invalidateQueries();

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/90 pt-[env(safe-area-inset-top)] backdrop-blur supports-backdrop-filter:bg-bg/75">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 sm:px-6 lg:px-8 lg:py-4">
        <Link to="/" className="shrink-0 text-brand lg:hidden" aria-label="STATIVO dashboard">
          <StativoMark className="size-7" />
        </Link>

        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
          <ClubLogo src={club.logo} name={club.name} className="size-9 sm:size-11" />
          <div className="min-w-0">
            <p className="truncate font-display text-lg leading-tight font-semibold sm:text-2xl">{club.name}</p>
            <p className="truncate text-xs text-muted sm:hidden">
              {seasonLabel(season)}, {formatDate(new Date(now).toISOString())}
            </p>
            <p className="hidden truncate text-sm text-muted sm:block">
              Season {seasonLabel(season)}, {formatToday(new Date(now))}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <DemoNotice compact />
          <button
            type="button"
            onClick={refresh}
            className="flex items-center gap-1.5 rounded-full text-xs text-muted hover:text-ink max-sm:h-10 max-sm:border max-sm:border-line max-sm:px-3"
            title={lastSync ? `Last sync ${new Date(lastSync).toLocaleString()}` : undefined}
            aria-label={`Refresh data, ${synced}`}
          >
            <RefreshCw className={fetching ? 'size-4 animate-spin motion-reduce:animate-none sm:size-3.5' : 'size-4 sm:size-3.5'} aria-hidden="true" />
            {/* Phones get a compact age next to the icon; the full label is the accessible name. */}
            <span className="tabular sm:hidden" aria-hidden="true">
              {lastSync ? shortAge(lastSync, now) : '–'}
            </span>
            <span className="hidden sm:inline">{synced.charAt(0).toUpperCase() + synced.slice(1)}</span>
          </button>
          <Link
            to="/settings"
            className="hidden size-9 place-items-center rounded-full border border-line text-muted hover:bg-card hover:text-ink sm:grid"
            aria-label="Settings"
          >
            <Settings className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
