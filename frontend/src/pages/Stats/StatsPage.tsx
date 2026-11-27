import clsx from 'clsx';
import { useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { Card } from '@/components/common/Card';
import { EmptyState, ErrorState, Skeleton } from '@/components/common/States';
import { GoalsView } from '@/components/stats/GoalsView';
import { LeagueView } from '@/components/stats/LeagueView';
import { ResultsView } from '@/components/stats/ResultsView';
import { useSelectedClub } from '@/context/ClubContext';
import { useClubCompetitions, useClubFixtures, useStandings, useTopScorers } from '@/hooks/useFootballData';
import { useCurrentSeason } from '@/hooks/useSeason';
import { useI18n } from '@/i18n';
import { chronological, computeSeasonStats } from '@/services/statisticsService';

const VIEWS = ['goals', 'results', 'league'] as const;
type View = (typeof VIEWS)[number];
const isView = (v: string | null): v is View => VIEWS.includes(v as View);

function ViewSkeleton() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-7" aria-busy="true" aria-label={t.stats.loading}>
      <Skeleton className="h-44 rounded-card" />
      <Skeleton className="h-72 rounded-card" />
    </div>
  );
}

function League({ clubId }: { clubId: string }) {
  const { t } = useI18n();
  const season = useCurrentSeason();
  const competitions = useClubCompetitions(clubId, season);
  const league = competitions.data?.data.find((c) => c.type === 'league');
  const standings = useStandings(league?.id, season);
  const scorers = useTopScorers(league?.id, season);

  if (competitions.isPending || (league && standings.isPending)) return <ViewSkeleton />;
  const error = competitions.error ?? standings.error;
  if (error) {
    return (
      <Card title={t.stats.loadError}>
        <ErrorState error={error} onRetry={() => void (competitions.isError ? competitions.refetch() : standings.refetch())} />
      </Card>
    );
  }
  const table = standings.data?.data.find((tb) => tb.rows.some((r) => r.team.id === clubId));
  if (!league || !table) {
    return (
      <Card>
        <EmptyState>{t.stats.noLeague}</EmptyState>
      </Card>
    );
  }
  // Les meilleurs buteurs sont un bonus : s'ils ne chargent pas, le reste de la vue s'affiche quand même.
  return <LeagueView competition={league} table={table} scorers={scorers.data?.data ?? null} clubId={clubId} />;
}

export function StatsPage() {
  const club = useSelectedClub();
  const season = useCurrentSeason();
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const view: View = isView(params.get('v')) ? (params.get('v') as View) : 'goals';
  const fixturesQuery = useClubFixtures(club.id, season);
  const fixtures = fixturesQuery.data?.data;
  const derived = useMemo(
    () => (fixtures ? { stats: computeSeasonStats(fixtures, club.id), matches: chronological(fixtures, club.id) } : null),
    [fixtures, club.id],
  );

  const labels: Record<View, string> = { goals: t.stats.goals, results: t.stats.results, league: t.stats.league };

  let body: ReactNode;
  if (view === 'league') {
    body = <League clubId={club.id} />;
  } else if (fixturesQuery.isPending) {
    body = <ViewSkeleton />;
  } else if (fixturesQuery.isError || !derived || !fixtures) {
    body = (
      <Card title={t.stats.loadError}>
        <ErrorState error={fixturesQuery.error} onRetry={() => void fixturesQuery.refetch()} />
      </Card>
    );
  } else if (derived.stats.played === 0) {
    body = (
      <Card>
        <EmptyState>{t.stats.noMatch}</EmptyState>
      </Card>
    );
  } else {
    body = view === 'goals' ? <GoalsView stats={derived.stats} matches={derived.matches} /> : <ResultsView fixtures={fixtures} clubId={club.id} />;
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="px-1">
        <h1 className="text-[1.75rem] font-semibold tracking-[-0.02em]">{t.nav.statistics}</h1>
        <p className="mt-0.5 text-[0.95rem] text-muted">{t.stats.subtitle}</p>
      </header>

      <div className="flex gap-1 rounded-xl bg-card-hi p-1" role="group" aria-label={t.stats.views}>
        {VIEWS.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setParams({ v }, { replace: true })}
            aria-pressed={view === v}
            className={clsx(
              'h-11 min-w-0 flex-1 truncate rounded-lg px-2 text-sm transition-colors',
              view === v ? 'bg-card font-medium text-ink shadow-xs' : 'text-muted hover:text-ink',
            )}
          >
            {labels[v]}
          </button>
        ))}
      </div>

      {body}
    </div>
  );
}
