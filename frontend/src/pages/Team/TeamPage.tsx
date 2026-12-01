import type { Fixture, StandingRow, StandingTable } from '@shared/domain';
import { isLive } from '@shared/domain';
import clsx from 'clsx';
import { ArrowLeft } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { Card } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { EmptyState, ErrorState, Skeleton } from '@/components/common/States';
import { FormOverview } from '@/components/dashboard/FormOverview';
import { MatchRow } from '@/components/matches/MatchRow';
import { Page } from '@/components/layout/Page';
import { useSelectedClub } from '@/context/ClubContext';
import { useClubCompetitions, useClubFixtures, useClubInfo, useProviderInfo, useStandings } from '@/hooks/useFootballData';
import { useCurrentSeason } from '@/hooks/useSeason';
import { useI18n } from '@/i18n';
import { countryName } from '@/i18n/country';
import { computeSeasonStats, recentForm } from '@/services/statisticsService';

type View = 'upcoming' | 'results';

/** Un chiffre de la page : la valeur en grand, son libellé dessous. */
function Figure({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="flex min-w-0 flex-col-reverse justify-end gap-1.5 bg-card px-4 py-3.5 sm:px-5">
      <dt className="text-[0.75rem] text-muted">{label}</dt>
      <dd className="figure text-[1.9rem]">{value}</dd>
    </div>
  );
}

/** Position en championnat. Rien n'est affiché tant que le classement n'est pas là : c'est un complément. */
function LeaguePosition({ teamId }: { teamId: string }) {
  const season = useCurrentSeason();
  const competitions = useClubCompetitions(teamId, season);
  const league = competitions.data?.data.find((c) => c.type === 'league');
  const standings = useStandings(league?.id, season);

  const found = useMemo(() => {
    for (const table of standings.data?.data ?? []) {
      const row = table.rows.find((r) => r.team.id === teamId);
      if (row) return { table, row };
    }
    return null;
  }, [standings.data, teamId]);

  if (competitions.isPending || (league && standings.isPending)) return <Skeleton className="h-32 rounded-card" />;
  if (!league || !found) return null;
  return <PositionFigures title={found.table.group ? `${league.name}, ${found.table.group}` : league.name} table={found.table} row={found.row} />;
}

function PositionFigures({ title, table, row }: { title: string; table: StandingTable; row: StandingRow }) {
  const { t } = useI18n();
  return (
    <Card title={t.team.inLeague(title)} flush>
      <dl className="grid grid-cols-3 gap-px bg-line">
        <Figure value={t.ordinal(row.rank)} label={t.standings.position(table.rows.length)} />
        <Figure value={row.points} label={t.standings.pointsLabel} />
        <Figure value={row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff} label={t.overview.goalDiff} />
      </dl>
    </Card>
  );
}

function MatchList({ fixtures, teamId, empty }: { fixtures: Fixture[]; teamId: string; empty: string }) {
  if (fixtures.length === 0) {
    return (
      <div className="px-4 py-3 sm:px-5">
        <EmptyState>{empty}</EmptyState>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-line">
      {fixtures.map((f) => (
        <MatchRow key={f.id} fixture={f} clubId={teamId} dateDetail="month" />
      ))}
    </ul>
  );
}

/**
 * La page d'une autre équipe : son bilan récent, sa place en championnat et ses matchs.
 * Tout est lu du point de vue de cette équipe ; le club favori ne change pas.
 */
export function TeamPage() {
  const { teamId = '' } = useParams();
  const favourite = useSelectedClub();
  const season = useCurrentSeason();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const info = useClubInfo(teamId);
  const fixturesQuery = useClubFixtures(teamId, season);
  const { data: provider } = useProviderInfo();
  const fixtures = fixturesQuery.data?.data;

  const split = useMemo(() => {
    if (!fixtures) return null;
    const byDate = [...fixtures].sort((a, b) => a.kickoff.localeCompare(b.kickoff));
    return {
      // Un match en direct est « à venir » tant qu'il n'est pas terminé : il reste en tête de liste.
      upcoming: byDate.filter((f) => f.status === 'scheduled' || isLive(f.status) || f.status === 'postponed'),
      results: byDate.filter((f) => f.status === 'finished').reverse(),
      // Les confrontations avec le club favori, de la plus récente à la plus lointaine.
      meetings: byDate.filter((f) => f.home.id === favourite.id || f.away.id === favourite.id).reverse(),
      stats: computeSeasonStats(fixtures, teamId),
      // Du plus récent au plus ancien, comme sur l'accueil.
      form: recentForm(fixtures, teamId, 10),
    };
  }, [fixtures, favourite.id, teamId]);

  const requested = params.get('v');
  const view: View = requested === 'upcoming' || requested === 'results' ? requested : split && split.upcoming.length === 0 ? 'results' : 'upcoming';

  const back = (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/standings'))}
      className="-ml-1 inline-flex min-h-11 items-center gap-1.5 self-start px-1 text-sm text-muted hover:text-ink"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {t.common.back}
    </button>
  );

  // L'en-tête vient de la fiche du club, ou à défaut du premier match qui le cite.
  const fromFixture = fixtures?.map((f) => (f.home.id === teamId ? f.home : f.away.id === teamId ? f.away : null)).find(Boolean) ?? null;
  const name = info.data?.data.name ?? fromFixture?.name ?? null;
  const logo = info.data?.data.logo ?? fromFixture?.logo ?? null;
  const subtitle = [countryName(info.data?.data.country, t), info.data?.data.league?.name].filter(Boolean).join(', ');

  if (fixturesQuery.isPending || (info.isPending && !fromFixture)) {
    return (
      <Page before={back} busyLabel={t.team.loading}>
        <Skeleton className="h-20 rounded-card" />
        <Skeleton className="h-32 rounded-card" />
        <Skeleton className="h-80 rounded-card" />
      </Page>
    );
  }

  if (fixturesQuery.isError || !split || !name) {
    return (
      <Page before={back}>
        <Card title={t.team.loadError}>
          <ErrorState error={fixturesQuery.error ?? info.error} onRetry={() => void Promise.all([fixturesQuery.refetch(), info.refetch()])} />
        </Card>
      </Page>
    );
  }

  const isFavourite = teamId === favourite.id;
  const leagueOnly = fixturesQuery.data?.meta.notice === 'league-only';
  const { stats } = split;
  const lists: Record<View, { label: string; items: Fixture[]; empty: string }> = {
    upcoming: { label: t.team.upcoming, items: split.upcoming, empty: t.team.noUpcoming },
    results: { label: t.team.results, items: split.results, empty: t.team.noResults },
  };

  return (
    <Page
      before={back}
      leading={<ClubLogo src={logo} name={name} className="logo size-16" />}
      title={name}
      subtitle={isFavourite ? t.team.yourClub : subtitle || null}
    >
      {/* À partir de xl, comme l'accueil : la place, les confrontations et les matchs à gauche, la forme à droite.
          Sur téléphone, une seule pile ; les colonnes sont « contents » et l'ordre suit les classes order-*. */}
      <div className="flex flex-col gap-6 xl:grid xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] xl:items-start xl:gap-x-6">
        <div className="contents xl:flex xl:flex-col xl:gap-6 xl:pt-5">
          <div className="order-1 empty:hidden xl:order-none">
            <LeaguePosition teamId={teamId} />
          </div>

          {!isFavourite && split.meetings.length > 0 && (
            <div className="order-3 xl:order-none">
              <Card title={t.team.against(favourite.name)} flush>
                <MatchList fixtures={split.meetings} teamId={teamId} empty="" />
              </Card>
            </div>
          )}

          <section className="order-4 flex flex-col gap-3 xl:order-none">
            <div className="flex gap-1 rounded-xl bg-card-hi p-1" role="group" aria-label={t.team.matches}>
              {(['upcoming', 'results'] as const).map((v) => (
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
                  {lists[v].label} <span className="tabular text-muted">{lists[v].items.length}</span>
                </button>
              ))}
            </div>
            <Card flush>
              <MatchList fixtures={lists[view].items} teamId={teamId} empty={lists[view].empty} />
            </Card>
            <p className="px-1 text-[0.75rem] text-subtle">{t.team.window}</p>
          </section>
        </div>

        {/* Le même bloc que l'accueil : bilan, buts, frise de forme et dernier résultat, vus par cette équipe. */}
        {stats.played > 0 && (
          <div className="order-2 xl:order-none">
            <FormOverview
              stats={stats}
              form={split.form}
              latest={split.form[0] ?? null}
              fullSeason={provider?.coverage.fullSeason ?? true}
              leagueOnly={leagueOnly}
            />
          </div>
        )}
      </div>
    </Page>
  );
}
