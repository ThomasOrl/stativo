import type { ClubCompetition, StandingRow, StandingTable } from '@shared/domain';
import { seasonLabel } from '@shared/domain';
import clsx from 'clsx';
import { Fragment, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Card } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { EmptyState, ErrorState, Skeleton } from '@/components/common/States';
import { Page } from '@/components/layout/Page';
import { useSelectedClub } from '@/context/ClubContext';
import { useClubCompetitions, useStandings } from '@/hooks/useFootballData';
import { useCurrentSeason } from '@/hooks/useSeason';
import { useI18n } from '@/i18n';
import type { Messages } from '@/i18n/en';

type View = 'points' | 'record';

/** Libellés de zone du fournisseur : les génériques sont traduits, les noms de compétition gardés tels quels. */
function zoneLabel(zone: string | null, t: Messages): string {
  if (!zone) return t.standings.zones.other;
  const key = zone.toLowerCase();
  if (key === 'relegation') return t.standings.zones.relegation;
  if (key === 'qualified') return t.standings.zones.qualified;
  if (key === 'play offs' || key === 'playoffs') return t.standings.zones.playoffs;
  return zone;
}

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

/* ---------- Position du club ---------- */

function PositionCard({ competition, table, row }: { competition: ClubCompetition; table: StandingTable; row: StandingRow }) {
  const { t } = useI18n();
  const leader = table.rows[0];
  const second = table.rows[1];
  let gap: { value: string; label: string } | null = null;
  if (row.rank === 1 && second) {
    const d = row.points - second.points;
    gap = d === 0 ? { value: '0', label: t.standings.level(second.team.name) } : { value: `+${d}`, label: t.standings.lead(second.team.name) };
  } else if (leader && leader.team.id !== row.team.id) {
    const d = leader.points - row.points;
    gap = d === 0 ? { value: '0', label: t.standings.level(leader.team.name) } : { value: `−${d}`, label: t.standings.behind(leader.team.name) };
  }

  return (
    <section
      className="club-band club-wash overflow-hidden rounded-hero border border-line px-5 py-5 pl-7 shadow-hero sm:px-8 sm:py-6 sm:pl-10"
      aria-labelledby="position-heading"
    >
      <div className="flex items-center gap-2.5">
        <ClubLogo kind="competition" src={competition.logo} name={competition.name} className="size-6" />
        <h2 id="position-heading" className="min-w-0 truncate text-[0.95rem] font-semibold text-accent">
          {table.group ? `${competition.name}, ${table.group}` : competition.name}
        </h2>
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-3">
        <div className="flex min-w-0 flex-col-reverse justify-end gap-1.5">
          <dt className="text-[0.75rem] text-muted">{t.standings.position(table.rows.length)}</dt>
          <dd className="figure text-[2.5rem] sm:text-5xl">{t.ordinal(row.rank)}</dd>
        </div>
        <div className="flex min-w-0 flex-col-reverse justify-end gap-1.5">
          <dt className="text-[0.75rem] text-muted">{t.standings.pointsLabel}</dt>
          <dd className="figure text-[2.5rem] sm:text-5xl">{row.points}</dd>
        </div>
        {gap && (
          <div className="flex min-w-0 flex-col-reverse justify-end gap-1.5">
            <dt className="text-[0.75rem] text-muted">{gap.label}</dt>
            <dd className="figure text-[2.5rem] sm:text-5xl">{gap.value}</dd>
          </div>
        )}
      </dl>
      {row.zone && <p className="mt-4 border-t border-line pt-3 text-[0.8rem] text-muted">{zoneLabel(row.zone, t)}</p>}
    </section>
  );
}

/* ---------- Classement ---------- */

function ViewToggle({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  const { t } = useI18n();
  return (
    <div className="flex rounded-lg bg-card-hi p-0.5 text-xs sm:hidden" role="group" aria-label={t.standings.columns}>
      {(['points', 'record'] as const).map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          aria-pressed={view === v}
          className={clsx('h-8 rounded-md px-3 transition-colors', view === v ? 'bg-card font-medium text-ink shadow-xs' : 'text-muted')}
        >
          {v === 'points' ? t.standings.viewPoints : t.standings.viewRecord}
        </button>
      ))}
    </div>
  );
}

function StandingsTable({ table, title, clubId, view, action }: { table: StandingTable; title: string; clubId: string; view: View; action?: ReactNode }) {
  const { t } = useI18n();
  const hasZones = table.rows.some((r) => r.zone);
  // Sur téléphone, un seul jeu de colonnes à la fois ; à partir de `sm`, toutes les colonnes sont visibles.
  const pointsCol = view === 'points' ? 'table-cell' : 'hidden sm:table-cell';
  const recordCol = view === 'record' ? 'table-cell' : 'hidden sm:table-cell';
  const num = 'w-8 px-1 text-right tabular';

  return (
    <Card title={title} action={action} flush>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-[0.75rem] text-muted">
            <th scope="col" className="py-2.5 pr-3 pl-4 text-right font-normal whitespace-nowrap sm:pl-5">
              {t.standings.rank}
            </th>
            {/* w-full + max-w-0 : la colonne équipe prend la largeur libre et tronque les noms trop longs. */}
            <th scope="col" className="w-full max-w-0 py-2.5 text-left font-normal">
              {t.standings.team}
            </th>
            <th scope="col" className={clsx(num, pointsCol, 'font-normal')}>
              {t.standings.played}
            </th>
            <th scope="col" className={clsx(num, recordCol, 'font-normal')}>
              {t.standings.won}
            </th>
            <th scope="col" className={clsx(num, recordCol, 'font-normal')}>
              {t.standings.drawn}
            </th>
            <th scope="col" className={clsx(num, recordCol, 'font-normal')}>
              {t.standings.lost}
            </th>
            <th scope="col" className={clsx('px-1.5 text-right tabular font-normal whitespace-nowrap', recordCol)}>
              {t.standings.goals}
            </th>
            <th scope="col" className={clsx('px-1.5 text-right tabular font-normal whitespace-nowrap', pointsCol)}>
              {t.standings.goalDiff}
            </th>
            <th scope="col" className="py-2.5 pr-4 pl-2 text-right font-normal sm:pr-5">
              {t.standings.points}
            </th>
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r, i) => {
            const isClub = r.team.id === clubId;
            const zoneStarts = hasZones && (i === 0 || table.rows[i - 1]!.zone !== r.zone);
            return (
              <Fragment key={r.team.id}>
                {zoneStarts && (
                  <tr>
                    <th
                      scope="colgroup"
                      colSpan={9}
                      className="border-t border-line bg-card-hi/50 px-4 py-1.5 text-left text-[0.75rem] font-normal text-muted sm:px-5"
                    >
                      {zoneLabel(r.zone, t)}
                    </th>
                  </tr>
                )}
                <tr className={clsx('border-t border-line', isClub && 'bg-accent/8 font-semibold')} aria-current={isClub ? 'true' : undefined}>
                  <td className={clsx('relative h-12 py-2 pr-3 pl-4 text-right tabular sm:pl-5', isClub ? 'text-accent' : 'text-muted')}>
                    {isClub && <span className="absolute inset-y-0 left-0 w-[3px] bg-accent" aria-hidden="true" />}
                    {r.rank}
                  </td>
                  <td className="w-full max-w-0 p-0">
                    {/* Le nom ouvre la page de l'équipe : la cellule entière sert de cible (48 px de haut). */}
                    <Link
                      to={`/team/${encodeURIComponent(r.team.id)}`}
                      className="flex h-12 min-w-0 items-center gap-2.5 underline-offset-2 hover:underline"
                      aria-label={t.team.open(r.team.name)}
                    >
                      <ClubLogo src={r.team.logo} name={r.team.name} className="size-5" />
                      <span className="truncate">{r.team.name}</span>
                    </Link>
                  </td>
                  <td className={clsx(num, pointsCol, !isClub && 'text-muted')}>{r.played}</td>
                  <td className={clsx(num, recordCol)}>{r.won}</td>
                  <td className={clsx(num, recordCol)}>{r.drawn}</td>
                  <td className={clsx(num, recordCol)}>{r.lost}</td>
                  <td className={clsx('px-1.5 text-right whitespace-nowrap tabular', recordCol, !isClub && 'text-muted')}>
                    {r.goalsFor}–{r.goalsAgainst}
                  </td>
                  <td className={clsx('px-1.5 text-right whitespace-nowrap tabular', pointsCol, !isClub && 'text-muted')}>
                    {r.goalDiff > 0 ? `+${r.goalDiff}` : r.goalDiff}
                  </td>
                  <td className="py-2 pr-4 pl-2 text-right font-semibold tabular sm:pr-5">{r.points}</td>
                </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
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

export function SeasonPage() {
  const club = useSelectedClub();
  const season = useCurrentSeason();
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState<View>('points');

  const competitionsQuery = useClubCompetitions(club.id, season);
  const list = competitionsQuery.data?.data ?? [];
  const selected = list.find((c) => c.id === params.get('c')) ?? list[0];
  const standingsQuery = useStandings(selected?.id, season);

  const select = (id: string) => setParams({ c: id }, { replace: true });

  let body: ReactNode;
  if (competitionsQuery.isPending) {
    body = <SeasonSkeleton />;
  } else if (competitionsQuery.isError) {
    body = (
      <Card title={t.standings.loadError}>
        <ErrorState error={competitionsQuery.error} onRetry={() => void competitionsQuery.refetch()} />
      </Card>
    );
  } else if (!selected) {
    body = (
      <Card>
        <EmptyState>{t.standings.noCompetition}</EmptyState>
      </Card>
    );
  } else {
    // Le classement (contenu principal) à gauche, et à partir de xl une colonne de droite qui reste
    // visible au défilement : choix de la compétition et position du club. Sur téléphone, une seule
    // pile (position puis classement) : les colonnes sont « contents » et l'ordre suit les classes order-*.
    let main: ReactNode;
    let position: ReactNode = null;
    if (standingsQuery.isPending) {
      main = <Skeleton className="h-[28rem] rounded-card" />;
      position = <Skeleton className="h-40 rounded-hero" />;
    } else if (standingsQuery.isError) {
      main = (
        <Card title={t.standings.loadError}>
          <ErrorState error={standingsQuery.error} onRetry={() => void standingsQuery.refetch()} />
        </Card>
      );
    } else {
      const tables = standingsQuery.data.data.filter((tb) => tb.rows.length > 0);
      const clubTable = tables.find((tb) => tb.rows.some((r) => r.team.id === club.id));
      const clubRow = clubTable?.rows.find((r) => r.team.id === club.id);
      if (tables.length === 0) {
        main = (
          <Card>
            <EmptyState>{t.standings.noTable}</EmptyState>
          </Card>
        );
      } else {
        position =
          clubTable && clubRow ? (
            <PositionCard competition={selected} table={clubTable} row={clubRow} />
          ) : (
            <p className="px-1 text-sm text-muted">{t.standings.notInTable(club.name)}</p>
          );
        // Le groupe du club d'abord, puis les autres.
        main = [...tables]
          .sort((a, b) => Number(b === clubTable) - Number(a === clubTable))
          .map((tb, i) => (
            <StandingsTable
              key={tb.group ?? 'table'}
              table={tb}
              title={tb.group ? `${selected.name}, ${tb.group}` : t.standings.table(selected.name)}
              clubId={club.id}
              view={view}
              action={i === 0 ? <ViewToggle view={view} onChange={setView} /> : undefined}
            />
          ));
      }
    }

    body = (
      <div className="flex flex-col gap-7 xl:grid xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] xl:items-start xl:gap-x-6">
        <div className="order-2 flex flex-col gap-7 xl:order-none">{main}</div>
        <aside className="contents xl:sticky xl:top-28 xl:flex xl:flex-col xl:gap-7">
          <div className="hidden xl:block">
            <CompetitionList list={list} selectedId={selected.id} onSelect={select} />
          </div>
          {position && <div className="order-1 xl:order-none">{position}</div>}
        </aside>
      </div>
    );
  }

  return (
    <Page title={t.nav.season} subtitle={t.standings.subtitle(seasonLabel(season))}>
      {list.length > 1 && selected && (
        <div className="xl:hidden">
          <CompetitionPicker list={list} selectedId={selected.id} onSelect={select} />
        </div>
      )}
      {body}
    </Page>
  );
}
