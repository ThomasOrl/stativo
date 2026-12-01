import type { ClubSummary } from '@shared/domain';
import clsx from 'clsx';
import { Search, X } from 'lucide-react';
import { useId, useState } from 'react';
import { ErrorState, Skeleton } from '@/components/common/States';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useClubSearch } from '@/hooks/useFootballData';
import { useI18n } from '@/i18n';
import { ClubOption } from './ClubOption';
import { LeagueBrowser } from './LeagueBrowser';

interface Props {
  onSelect: (club: ClubSummary) => void;
  selected?: ClubSummary | null;
  /** « desktop » évite le focus automatique sur écran tactile, où le clavier masquerait la liste. */
  autoFocus?: boolean | 'desktop';
}

const hasFinePointer = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches;

function SearchResults({ query, onSelect, selectedId }: { query: string; onSelect: Props['onSelect']; selectedId: string | null }) {
  const { data, isPending, isError, error, refetch, isFetching } = useClubSearch(query);
  const { t } = useI18n();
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
    return <p className="px-1 py-4 text-sm text-muted">{query.length < 2 ? t.picker.typeMore : t.picker.noMatch(query)}</p>;
  }
  return (
    <ul
      className={clsx('divide-y divide-line overflow-hidden rounded-card border border-line bg-card transition-opacity', isFetching && 'opacity-70')}
      role="list"
      aria-label={t.picker.results}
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
 * Choix du club : parcourir les championnats (en ouvrir un, choisir le club) ou chercher par nom.
 * Dès qu'on tape, la liste des championnats laisse place aux résultats de recherche.
 */
export function ClubSearch({ onSelect, selected = null, autoFocus }: Props) {
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query.trim(), 250);
  const inputId = useId();
  const searching = query.trim().length > 0;
  const { t } = useI18n();

  return (
    <div className="flex flex-col gap-5">
      <div className="relative">
        <label htmlFor={inputId} className="sr-only">
          {t.picker.searchLabel}
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-faint" aria-hidden="true" />
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.picker.searchPlaceholder}
          autoFocus={autoFocus === 'desktop' ? hasFinePointer() : autoFocus}
          enterKeyHint="search"
          autoComplete="off"
          className="h-12 w-full rounded-xl border border-line bg-card pr-11 pl-10 text-base text-ink transition-colors placeholder:text-subtle focus:border-accent focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {searching && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute top-1/2 right-0.5 grid size-11 -translate-y-1/2 place-items-center rounded-full text-faint hover:text-ink"
            aria-label={t.picker.clear}
          >
            <X className="size-4.5" aria-hidden="true" />
          </button>
        )}
      </div>

      <div aria-live="polite">
        {searching && debounced && <SearchResults query={debounced} onSelect={onSelect} selectedId={selected?.id ?? null} />}
        {/* Reste monté pendant la recherche, pour que le championnat ouvert le soit encore après avoir effacé la saisie. */}
        <section hidden={searching} aria-labelledby={`${inputId}-leagues`}>
          <h3 id={`${inputId}-leagues`} className="mb-2 px-1 text-[0.8rem] font-medium text-muted">
            {t.picker.leagues}
          </h3>
          <LeagueBrowser onSelect={onSelect} selected={selected} />
        </section>
      </div>
    </div>
  );
}
