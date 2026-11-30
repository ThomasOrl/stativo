import type { ClubCompetition } from '@shared/domain';
import { seasonLabel } from '@shared/domain';
import clsx from 'clsx';
import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Card } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { EmptyState, ErrorState, Skeleton } from '@/components/common/States';
import { Page } from '@/components/layout/Page';
import { useSelectedClub } from '@/context/ClubContext';
import { SegmentedButtons } from '@/components/common/SegmentedButtons';
import { useClubStandings } from '@/components/standings/Standings';
import { TopScorers } from '@/components/standings/TopScorers';
import { useClubCompetitions, useProviderInfo } from '@/hooks/useFootballData';
import { useCurrentSeason } from '@/hooks/useSeason';
import { useI18n } from '@/i18n';

/* ---------- Choix de la compétition ---------- */

function CompetitionPicker({ list, selectedId, onSelect }: { list: ClubCompetition[]; selectedId: string; onSelect: (id: string) => void }) {
  const { t } = useI18n();
  const fits = list.length <= 3;
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label={t.standings.competitions}>
      <div className={clsx('flex gap-1 rounded-xl bg-card-hi p-1', fits ? 'w-full' : 'w-max')}>
        {list.map((c) => {
          const active = c.id === selectedId;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelect(c.id)}
              aria-pressed={active}
              className={clsx(
                'flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-[0.8rem] transition-colors',
                fits ? 'min-w-0 flex-1' : 'shrink-0',
                active ? 'bg-card font-medium text-ink shadow-xs' : 'text-muted hover:text-ink',
              )}
            >
              <ClubLogo kind="competition" src={c.logo} name={c.name} className="size-5" />
              <span className="max-w-full truncate">{c.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Sur desktop, le même choix en liste verticale dans la colonne de droite : la place permet
 * d'afficher la position du club dans chaque compétition. Même état d'URL (?c=) que le sélecteur mobile.
 */
function CompetitionList({ list, selectedId, onSelect }: { list: ClubCompetition[]; selectedId: string; onSelect: (id: string) => void }) {
  const { t } = useI18n();
  return (
    <Card title={t.standings.competitions} flush>
      <ul className="divide-y divide-line">
        {list.map((c) => {
          const active = c.id === selectedId;
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onSelect(c.id)}
                aria-pressed={active}
                className={clsx(
                  'flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors sm:px-5',
                  active ? 'bg-accent/8' : 'hover:bg-card-hi',
                )}
              >
                <ClubLogo kind="competition" src={c.logo} name={c.name} className="size-7" />
                <span className={clsx('min-w-0 flex-1 truncate text-[0.95rem]', active && 'font-medium')} title={c.name}>
                  {c.name}
                </span>
                {c.position !== null ? (
                  <span className="shrink-0 text-right">
                    <span className={clsx('figure block text-xl', active && 'text-accent')}>{t.ordinal(c.position)}</span>
                    {c.tableSize && <span className="block text-[0.7rem] text-muted">{t.competitions.of(c.tableSize)}</span>}
                  </span>
                ) : (
                  c.stage && <span className="max-w-32 shrink-0 text-right text-[0.8rem] leading-snug text-muted">{c.stage}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/* ---------- Page ---------- */

function SeasonSkeleton() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label={t.standings.loading}>
      <Skeleton className="h-40 rounded-hero" />
      <Skeleton className="h-[28rem] rounded-card" />
    </div>
  );
}

type StandingsView = 'table' | 'scorers';

export function StandingsPage() {
  const club = useSelectedClub();
  const season = useCurrentSeason();
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const { data: provider, isPending: providerPending } = useProviderInfo();

  // La compétition vedette (la Ligue des champions chez SportScore) a son propre onglet, classement compris :
  // elle n'est pas répétée ici.
  const featured = provider?.featuredCompetition ?? null;
  const competitionsQuery = useClubCompetitions(club.id, season);
  const all = competitionsQuery.data?.data ?? [];
  const list = all.filter((c) => c.id !== featured?.id);
  const featuredEntry = featured ? all.find((c) => c.id === featured.id) : undefined;
  const selected = list.find((c) => c.id === params.get('c')) ?? list[0];
  const { main, position } = useClubStandings(selected, season, club);

  // Classement ou buteurs (?v=scorers) : la vue est gardée quand on change de compétition, et inversement.
  const view: StandingsView = params.get('v') === 'scorers' ? 'scorers' : 'table';
  const update = (key: 'c' | 'v', value: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === null) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );
  const select = (id: string) => update('c', id);
  const changeView = (v: StandingsView) => update('v', v === 'scorers' ? 'scorers' : null);

  // Le club joue la compétition vedette : un lien mène à son classement dans l'onglet dédié.
  const featuredLink = featuredEntry && (
    <Link to="/champions-league?v=table" className="flex min-h-11 items-center gap-2.5 px-1 text-sm text-muted transition-colors hover:text-ink">
      <ClubLogo kind="competition" src={featuredEntry.logo} name={featuredEntry.name} className="size-5" />
      <span className="min-w-0 flex-1">{t.standings.featuredElsewhere(featuredEntry.name)}</span>
      <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
    </Link>
  );

  let body: ReactNode;
  if (competitionsQuery.isPending || providerPending) {
    body = <SeasonSkeleton />;
  } else if (competitionsQuery.isError) {
    body = (
      <Card title={t.standings.loadError}>
        <ErrorState error={competitionsQuery.error} onRetry={() => void competitionsQuery.refetch()} />
      </Card>
    );
  } else if (!selected) {
    body = (
      <div className="flex flex-col gap-4">
        <Card>
          <EmptyState>{t.standings.noCompetition}</EmptyState>
        </Card>
        {featuredLink}
      </div>
    );
  } else {
    // Le classement (contenu principal) à gauche, et à partir de xl une colonne de droite qui reste
    // visible au défilement : choix de la compétition et position du club. Sur téléphone, une seule
    // pile (position puis classement) : les colonnes sont « contents » et l'ordre suit les classes order-*.
    body = (
      <div className="flex flex-col gap-7 xl:grid xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] xl:items-start xl:gap-x-6">
        <div className="order-2 flex flex-col gap-7 xl:order-none">
          {view === 'scorers' ? <TopScorers competition={selected} season={season} clubId={club.id} /> : main}
        </div>
        <aside className="contents xl:sticky xl:top-28 xl:flex xl:flex-col xl:gap-7">
          {list.length > 1 && (
            <div className="hidden xl:block">
              <CompetitionList list={list} selectedId={selected.id} onSelect={select} />
            </div>
          )}
          {/* Sur téléphone, la vue Buteurs ne montre que les buteurs ; la colonne de droite reste sur desktop. */}
          {position && <div className={clsx('order-1 xl:order-none', view === 'scorers' && 'max-xl:hidden')}>{position}</div>}
          {featuredLink && <div className="order-3 -mt-3 xl:order-none xl:mt-0">{featuredLink}</div>}
        </aside>
      </div>
    );
  }

  return (
    <Page title={t.standings.title} subtitle={t.standings.subtitle(seasonLabel(season))}>
      {list.length > 1 && selected && (
        <div className="xl:hidden">
          <CompetitionPicker list={list} selectedId={selected.id} onSelect={select} />
        </div>
      )}
      {selected && (
        <SegmentedButtons
          label={t.standings.viewLabel}
          value={view}
          onChange={changeView}
          options={[
            { id: 'table', label: t.standings.views.table },
            { id: 'scorers', label: t.standings.views.scorers },
          ]}
          className="sm:max-w-sm"
        />
      )}
      {body}
    </Page>
  );
}
