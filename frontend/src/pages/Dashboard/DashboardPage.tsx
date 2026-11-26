import { useMemo } from 'react';
import { Card } from '@/components/common/Card';
import { ErrorState, Skeleton } from '@/components/common/States';
import { CompetitionOverview } from '@/components/dashboard/CompetitionOverview';
import { LatestMatchCard } from '@/components/dashboard/LatestMatchCard';
import { NextMatchHero } from '@/components/dashboard/NextMatchHero';
import { QuickStats } from '@/components/dashboard/QuickStats';
import { RecentForm } from '@/components/dashboard/RecentForm';
import { SeasonOverview } from '@/components/dashboard/SeasonOverview';
import { useSelectedClub } from '@/context/ClubContext';
import { useClubCompetitions, useClubFixtures, useProviderInfo } from '@/hooks/useFootballData';
import { useCurrentSeason } from '@/hooks/useSeason';
import { useI18n } from '@/i18n';
import { pickFeaturedFixture } from '@/services/fixtureService';
import { computeSeasonStats, recentForm } from '@/services/statisticsService';

function DashboardSkeleton() {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-1 gap-7 lg:grid-cols-3 lg:gap-x-6" aria-busy="true" aria-label={t.dashboard.loading}>
      <Skeleton className="h-72 rounded-hero lg:col-span-2" />
      <div className="flex flex-col gap-7">
        <Skeleton className="h-40 rounded-card" />
        <Skeleton className="h-36 rounded-card" />
      </div>
      <Skeleton className="h-32 rounded-card lg:col-span-3" />
      <Skeleton className="h-64 rounded-card lg:col-span-2" />
      <Skeleton className="h-64 rounded-card" />
    </div>
  );
}

export function DashboardPage() {
  const club = useSelectedClub();
  const season = useCurrentSeason();
  const fixturesQuery = useClubFixtures(club.id, season);
  const competitionsQuery = useClubCompetitions(club.id, season);
  const { data: provider } = useProviderInfo();
  const { t } = useI18n();

  const fixtures = fixturesQuery.data?.data;
  const derived = useMemo(() => {
    if (!fixtures) return null;
    const form = recentForm(fixtures, club.id, 10);
    return {
      featured: pickFeaturedFixture(fixtures),
      stats: computeSeasonStats(fixtures, club.id),
      form,
    };
  }, [fixtures, club.id]);

  if (fixturesQuery.isPending) return <DashboardSkeleton />;
  if (fixturesQuery.isError || !derived) {
    return (
      <Card title={t.dashboard.loadError}>
        <ErrorState error={fixturesQuery.error} onRetry={() => void fixturesQuery.refetch()} />
      </Card>
    );
  }

  // When the hero already shows the latest result, the side card shows the one before it.
  const latest = derived.form.find((m) => m.fixture.id !== derived.featured?.id) ?? null;

  return (
    <div className="grid grid-cols-1 gap-7 lg:grid-cols-3 lg:gap-x-6">
      <div className="lg:col-span-2">
        <NextMatchHero fixture={derived.featured} clubId={club.id} />
      </div>
      <div className="flex flex-col gap-7">
        <LatestMatchCard match={latest} />
        <RecentForm matches={derived.form} />
      </div>

      <div className="lg:col-span-3">
        <SeasonOverview
          stats={derived.stats}
          fullSeason={provider?.coverage.fullSeason ?? true}
          leagueOnly={fixturesQuery.data?.meta.notice === 'league-only'}
        />
      </div>

      <div className="lg:col-span-2">
        {competitionsQuery.isPending ? (
          <Skeleton className="h-64 rounded-card" />
        ) : competitionsQuery.isError ? (
          <Card title={t.competitions.title}>
            <ErrorState compact error={competitionsQuery.error} onRetry={() => void competitionsQuery.refetch()} />
          </Card>
        ) : (
          <CompetitionOverview competitions={competitionsQuery.data.data} />
        )}
      </div>
      <QuickStats stats={derived.stats} />
    </div>
  );
}
