import type { StandingRow, StandingTable } from '@shared/domain';
import clsx from 'clsx';
import { Fragment, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Card } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { EmptyState, ErrorState, Skeleton } from '@/components/common/States';
import { useStandings } from '@/hooks/useFootballData';
import { useI18n } from '@/i18n';
import type { Messages } from '@/i18n/en';

/** Ce dont le classement a besoin d'une compétition : son identifiant, et son nom et son logo pour les titres. */
export interface StandingsCompetition {
  id: string;
  name: string;
  logo: string | null;
}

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

/* ---------- Position du club ---------- */

function PositionCard({ competition, table, row }: { competition: StandingsCompetition; table: StandingTable; row: StandingRow }) {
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
      className="club-band club-wash @container overflow-hidden rounded-hero border border-line px-5 py-5 pl-7 shadow-hero sm:px-8 sm:py-6 sm:pl-10"
      aria-labelledby="position-heading"
    >
      <div className="flex items-center gap-2.5">
        <ClubLogo kind="competition" src={competition.logo} name={competition.name} className="size-6" />
        <h2 id="position-heading" className="min-w-0 truncate text-[0.95rem] font-semibold text-accent">
          {table.group ? `${competition.name}, ${table.group}` : competition.name}
        </h2>
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-3 @max-[16rem]:grid-cols-2">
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
          className={clsx('touch-target h-8 rounded-md px-3 transition-colors', view === v ? 'bg-card font-medium text-ink shadow-xs' : 'text-muted')}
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
      {/* Texte agrandi : le tableau garde sa largeur minimale et défile dans sa carte, la page ne déborde pas. */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[19rem] text-sm">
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
      </div>
    </Card>
  );
}
/**
 * Le classement d'une compétition vu par le club : la carte de position (ou une phrase si le club n'y figure pas)
 * et les tableaux, le groupe du club en premier. Les deux morceaux sont rendus séparément pour que chaque page
 * les place dans sa propre mise en page (colonne principale et colonne de droite à partir de xl).
 */
export function useClubStandings(competition: StandingsCompetition | undefined, season: number, club: { id: string; name: string }) {
  const { t } = useI18n();
  const [view, setView] = useState<View>('points');
  const query = useStandings(competition?.id, season);

  let main: ReactNode = null;
  let position: ReactNode = null;
  if (!competition) return { main, position };
  if (query.isPending) {
    main = <Skeleton className="h-[28rem] rounded-card" />;
    position = <Skeleton className="h-40 rounded-hero" />;
  } else if (query.isError) {
    main = (
      <Card title={t.standings.loadError}>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Card>
    );
  } else {
    const tables = query.data.data.filter((tb) => tb.rows.length > 0);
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
          <PositionCard competition={competition} table={clubTable} row={clubRow} />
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
            title={tb.group ? `${competition.name}, ${tb.group}` : t.standings.table(competition.name)}
            clubId={club.id}
            view={view}
            action={i === 0 ? <ViewToggle view={view} onChange={setView} /> : undefined}
          />
        ));
    }
  }
  return { main, position };
}
