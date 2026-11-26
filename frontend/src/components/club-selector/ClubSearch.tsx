import type { ClubSummary } from '@shared/domain';
import clsx from 'clsx';
import { Check, Search } from 'lucide-react';
import { useId, useState } from 'react';
import { ClubLogo } from '@/components/common/ClubLogo';
import { ErrorState, Skeleton } from '@/components/common/States';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useClubSearch } from '@/hooks/useFootballData';

interface Props {
  onSelect: (club: ClubSummary) => void;
  selectedId?: string | null;
  /** "desktop" skips auto-focus on touch screens, where it would pop the keyboard over the list. */
  autoFocus?: boolean | 'desktop';
  /** "desktop": the list scrolls inside its box on large screens only and flows with the page on phones. */
  scrollList?: 'always' | 'desktop';
}

const hasFinePointer = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches;

export function ClubSearch({ onSelect, selectedId, autoFocus, scrollList = 'always' }: Props) {
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query.trim(), 250);
  const { data, isPending, isError, error, refetch, isFetching } = useClubSearch(debounced);
  const inputId = useId();
  const clubs = data?.data ?? [];

  return (
    <div className="flex flex-col gap-3">
      <label htmlFor={inputId} className="sr-only">
        Search for a club
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search clubs, countries, leagues"
          autoFocus={autoFocus === 'desktop' ? hasFinePointer() : autoFocus}
          enterKeyHint="search"
          autoComplete="off"
          className="w-full rounded-2xl border border-line bg-surface py-3.5 pr-4 pl-12 text-base text-ink placeholder:text-faint focus:border-brand focus:outline-none"
        />
      </div>

      <div aria-live="polite" className={clsx('transition-opacity', isFetching && !isPending && 'opacity-70')}>
        {isPending ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        ) : isError ? (
          <ErrorState error={error} onRetry={() => void refetch()} />
        ) : clubs.length === 0 ? (
          <p className="px-1 py-6 text-sm text-muted">
            {debounced.length > 0 && debounced.length < 3
              ? 'Type at least three letters to search.'
              : `No club matches "${debounced}". Check the spelling or try the club's city.`}
          </p>
        ) : (
          <ul
            className={clsx(
              'flex flex-col gap-1.5',
              scrollList === 'always' ? 'max-h-[min(26rem,52dvh)] overflow-y-auto pr-1' : 'lg:max-h-[min(26rem,52dvh)] lg:overflow-y-auto lg:pr-1',
            )}
            role="list"
          >
            {clubs.map((club) => {
              const selected = club.id === selectedId;
              return (
                <li key={club.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(club)}
                    aria-pressed={selected}
                    className={clsx(
                      'flex min-h-16 w-full items-center gap-4 rounded-2xl border px-4 py-3 text-left transition-colors active:scale-[0.99]',
                      selected ? 'border-brand bg-brand/10' : 'border-transparent bg-card hover:border-line hover:bg-card-hi',
                    )}
                  >
                    <ClubLogo src={club.logo} name={club.name} className="size-10" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{club.name}</span>
                      <span className="block truncate text-sm text-muted">
                        {club.countryFlag && <span aria-hidden="true">{club.countryFlag} </span>}
                        {[club.country, club.league?.name].filter(Boolean).join(', ') || 'Country unavailable'}
                      </span>
                    </span>
                    {club.colors && (
                      <span className="hidden items-center gap-1 sm:flex" aria-hidden="true">
                        <span className="size-3 rounded-full ring-1 ring-white/15" style={{ background: club.colors.primary }} />
                        <span className="size-3 rounded-full ring-1 ring-white/15" style={{ background: club.colors.secondary }} />
                      </span>
                    )}
                    {selected && <Check className="size-5 text-brand" aria-label="Selected" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
