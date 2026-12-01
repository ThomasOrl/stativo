import type { Fixture } from '@shared/domain';
import { ChevronRight } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { Card } from '@/components/common/Card';
import { ErrorState, Skeleton } from '@/components/common/States';
import { CompetitionOverview } from '@/components/dashboard/CompetitionOverview';
import { FormOverview } from '@/components/dashboard/FormOverview';
import { NextMatchHero } from '@/components/dashboard/NextMatchHero';
import { QuickStats } from '@/components/dashboard/QuickStats';
import { MatchRow } from '@/components/matches/MatchRow';
import { useSelectedClub } from '@/context/ClubContext';
import { useClubCompetitions, useClubFixtures, useProviderInfo } from '@/hooks/useFootballData';
import { useCurrentSeason } from '@/hooks/useSeason';
import { useI18n } from '@/i18n';
import { pickFeaturedFixture } from '@/services/fixtureService';
import { computeSeasonStats, recentForm } from '@/services/statisticsService';

/*
 * Sur téléphone, une seule pile dans l'ordre de lecture : match vedette, forme, compétitions, stats.
 * À partir de xl (en dessous, deux colonnes seraient trop étroites à côté de la sidebar), deux colonnes qui s'empilent chacune de leur côté (pas de rangées communes,
 * donc pas de trou sous la carte la plus courte). Les colonnes sont « contents » sur mobile pour
 * que l'ordre de la pile reste piloté par les classes order-*.
 */
const GRID = 'flex flex-col gap-7 xl:grid xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] xl:items-start xl:gap-x-6';
const LEFT = 'contents xl:flex xl:flex-col xl:gap-7 xl:pt-14';
const RIGHT = 'contents xl:flex xl:flex-col xl:gap-7';

function DashboardSkeleton() {
  const { t } = useI18n();
  return (
    <div className={GRID} aria-busy="true" aria-label={t.dashboard.loading}>
      <div className={LEFT}>
        <Skeleton className="order-1 h-72 rounded-hero xl:order-none" />
        <Skeleton className="order-3 h-40 rounded-card xl:order-none" />
      </div>
      <div className={RIGHT}>
        <Skeleton className="order-2 h-96 rounded-card xl:order-none" />
        <Skeleton className="order-4 h-80 rounded-card xl:order-none" />
      </div>
    </div>
  );
}

/** Les matchs suivants, après celui de la vedette. Sur desktop seulement : sur téléphone, le calendrier les montre. */
function UpcomingMatches({ fixtures, clubId }: { fixtures: Fixture[]; clubId: string }) {
  const { t } = useI18n();
  if (fixtures.length === 0) return null;
  return (
    <Card
      title={t.dashboard.upcoming}
      action={
        <Link to="/calendar" className="inline-flex items-center gap-0.5 text-[0.8rem] text-muted transition-colors hover:text-ink">
          {t.dashboard.calendar}
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Link>
      }
      flush
      className="hidden xl:block"
    >
      <ul className="divide-y divide-line">
        {fixtures.map((f) => (
          <MatchRow key={f.id} fixture={f} clubId={clubId} dateDetail="month" />
        ))}
      </ul>
    </Card>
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
    const featured = pickFeaturedFixture(fixtures);
    return {
      featured,
      upcoming: fixtures
        .filter((f) => f.status === 'scheduled' && f.id !== featured?.id)
        .sort((a, b) => a.kickoff.localeCompare(b.kickoff))
        .slice(0, 3),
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

  // Quand le match vedette montre déjà le dernier résultat, la section suivante affiche le match d'avant.
  const latest = derived.form.find((m) => m.fixture.id !== derived.featured?.id) ?? null;

  return (
    <div className={GRID}>
      {/* Titre de page pour la navigation par titres : visuellement, l'en-tête montre déjà le club. */}
      <h1 className="sr-only">{club.name}</h1>
      <div className={LEFT}>
        <div className="order-1 xl:order-none">
          <NextMatchHero fixture={derived.featured} clubId={club.id} />
        </div>
        <div className="order-3 xl:order-none">
          {competitionsQuery.isPending ? (
            <Skeleton className="h-40 rounded-card" />
          ) : competitionsQuery.isError ? (
            <Card title={t.competitions.title}>
              <ErrorState compact error={competitionsQuery.error} onRetry={() => void competitionsQuery.refetch()} />
            </Card>
          ) : (
            <CompetitionOverview competitions={competitionsQuery.data.data} />
          )}
        </div>
        <UpcomingMatches fixtures={derived.upcoming} clubId={club.id} />
      </div>

      <div className={RIGHT}>
        <div className="order-2 xl:order-none">
          <FormOverview
            stats={derived.stats}
            form={derived.form}
            latest={latest}
            fullSeason={provider?.coverage.fullSeason ?? true}
            leagueOnly={fixturesQuery.data?.meta.notice === 'league-only'}
          />
        </div>
        <div className="order-4 xl:order-none">
          <QuickStats stats={derived.stats} />
        </div>
      </div>
    </div>
  );
}
