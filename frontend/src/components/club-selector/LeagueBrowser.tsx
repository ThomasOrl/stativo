import type { ClubSummary, LeagueSummary } from '@shared/domain';
import clsx from 'clsx';
import { ChevronRight } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { ClubLogo } from '@/components/common/ClubLogo';
import { CountryFlag } from '@/components/common/CountryFlag';
import { EmptyState, ErrorState, Skeleton } from '@/components/common/States';
import { useLeagueClubs, useLeagues } from '@/hooks/useFootballData';
import { useCurrentSeason } from '@/hooks/useSeason';
import { useI18n } from '@/i18n';
import { countryName } from '@/i18n/country';
import { ClubOption } from './ClubOption';

interface Props {
  onSelect: (club: ClubSummary) => void;
  selected: ClubSummary | null;
}

function LeagueClubs({ league, onSelect, selectedId }: { league: LeagueSummary; onSelect: Props['onSelect']; selectedId: string | null }) {
  const season = useCurrentSeason();
  const { t } = useI18n();
  const { data, isPending, isError, error, refetch } = useLeagueClubs(league.id, season, true);

  if (isPending) {
    return (
      <div className="flex flex-col gap-2 px-4 py-3">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-7" />
        ))}
      </div>
    );
  }
  if (isError) {
    return (
      <div className="px-4">
        <ErrorState compact error={error} onRetry={() => void refetch()} />
      </div>
    );
  }
  if (data.data.length === 0) {
    return (
      <div className="px-4">
        <EmptyState>{t.picker.noClubs}</EmptyState>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-line" role="list" aria-label={t.picker.leagueClubs(league.name)}>
      {data.data.map((club) => (
        <li key={club.id} className="pl-6">
          <ClubOption club={club} selected={club.id === selectedId} onSelect={onSelect} showMeta={false} />
        </li>
      ))}
    </ul>
  );
}

/**
 * Les championnats en liste groupée : on touche un championnat pour voir ses clubs,
 * puis on touche le club. Un seul championnat ouvert à la fois.
 */
export function LeagueBrowser({ onSelect, selected }: Props) {
  const { data, isPending, isError, error, refetch } = useLeagues();
  const { t } = useI18n();
  // On ouvre le championnat du club actuel : changer de club depuis les Réglages ne demande qu'un geste.
  const [openId, setOpenId] = useState<string | null>(selected?.league?.id ?? null);
  const baseId = useId();
  const headers = useRef(new Map<string, HTMLButtonElement>());

  const toggle = (id: string) => {
    const next = openId === id ? null : id;
    setOpenId(next);
    if (next) requestAnimationFrame(() => headers.current.get(next)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };

  if (isPending) {
    return (
      <div className="flex flex-col gap-3 rounded-card border border-line bg-card p-4">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-9" />
        ))}
      </div>
    );
  }
  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (data.data.length === 0) return <EmptyState>{t.picker.noLeagues}</EmptyState>;

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-card" role="list" aria-label={t.picker.leagues}>
      {data.data.map((league) => {
        const open = openId === league.id;
        const panelId = `${baseId}-${league.id}`;
        const holdsSelected = selected?.league?.id === league.id;
        return (
          <li key={league.id}>
            <button
              ref={(el) => {
                if (el) headers.current.set(league.id, el);
                else headers.current.delete(league.id);
              }}
              type="button"
              onClick={() => toggle(league.id)}
              aria-expanded={open}
              aria-controls={panelId}
              className="flex min-h-15 w-full scroll-mt-24 items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-card-hi active:bg-card-hi"
            >
              <ClubLogo kind="competition" src={league.logo} name={league.name} className="size-8" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.95rem] font-medium">{league.name}</span>
                <span className="flex items-center gap-1.5 text-[0.8rem] text-muted">
                  <CountryFlag flag={league.countryFlag} />
                  {countryName(league.country, t) ?? t.picker.international}
                  {holdsSelected && <span className="text-accent">, {t.picker.yourClub}</span>}
                </span>
              </span>
              <ChevronRight
                className={clsx('size-4.5 shrink-0 text-faint transition-transform duration-200 motion-reduce:transition-none', open && 'rotate-90')}
                aria-hidden="true"
              />
            </button>
            {open && (
              <div id={panelId} className="border-t border-line bg-bg/50">
                <LeagueClubs league={league} onSelect={onSelect} selectedId={selected?.id ?? null} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
