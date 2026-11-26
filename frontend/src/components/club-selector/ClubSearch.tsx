import type { ClubSummary } from '@shared/domain';
import clsx from 'clsx';
import { Search, X } from 'lucide-react';
import { useId, useState } from 'react';
import { ErrorState, Skeleton } from '@/components/common/States';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useClubSearch } from '@/hooks/useFootballData';
import { ClubOption } from './ClubOption';
import { LeagueBrowser } from './LeagueBrowser';

interface Props {
  onSelect: (club: ClubSummary) => void;
  selected?: ClubSummary | null;
  /** "desktop" skips auto-focus on touch screens, where it would pop the keyboard over the list. */
  autoFocus?: boolean | 'desktop';
}

const hasFinePointer = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches;

function SearchResults({ query, onSelect, selectedId }: { query: string; onSelect: Props['onSelect']; selectedId: string | null }) {
  const { data, isPending, isError, error, refetch, isFetching } = useClubSearch(query);
  const clubs = data?.data ?? [];

  if (isPending) {
    return (
      <div className="flex flex-col gap-3 rounded-card border border-line bg-card p-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-8" />
        ))}
      </div>
    );
  }
  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (clubs.length === 0) {
    return (
      <p className="px-1 py-4 text-sm text-muted">
        {query.length < 3 ? 'Type at least three letters to search.' : `No club matches "${query}". Check the spelling or browse by league.`}
      </p>
    );
  }
  return (
    <ul
      className={clsx('divide-y divide-line overflow-hidden rounded-card border border-line bg-card transition-opacity', isFetching && 'opacity-70')}
      role="list"
      aria-label="Search results"
    >
      {clubs.map((club) => (
        <li key={club.id}>
          <ClubOption club={club} selected={club.id === selectedId} onSelect={onSelect} />
        </li>
      ))}
    </ul>
  );
}

/**
 * Club picker: browse leagues (open one, pick the club) or search by name.
 * Typing switches from the league list to search results.
 */
export function ClubSearch({ onSelect, selected = null, autoFocus }: Props) {
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query.trim(), 250);
  const inputId = useId();
  const searching = query.trim().length > 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="relative">
        <label htmlFor={inputId} className="sr-only">
          Search for a club
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-faint" aria-hidden="true" />
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search a club"
          autoFocus={autoFocus === 'desktop' ? hasFinePointer() : autoFocus}
          enterKeyHint="search"
          autoComplete="off"
          className="h-12 w-full rounded-xl border border-line bg-card pr-11 pl-10 text-base text-ink transition-colors placeholder:text-faint focus:border-accent focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {searching && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center rounded-full text-faint hover:text-ink"
            aria-label="Clear search and browse leagues"
          >
            <X className="size-4.5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div aria-live="polite">
        {searching && debounced && <SearchResults query={debounced} onSelect={onSelect} selectedId={selected?.id ?? null} />}
        {/* Stays mounted while searching so the open league is still open after clearing the search. */}
        <section hidden={searching} aria-labelledby={`${inputId}-leagues`}>
          <h3 id={`${inputId}-leagues`} className="mb-2 px-1 text-[0.8rem] font-medium text-muted">
            Leagues
          </h3>
          <LeagueBrowser onSelect={onSelect} selected={selected} />
        </section>
      </div>
    </div>
  );
}
