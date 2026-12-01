import clsx from 'clsx';
import { Card } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { EmptyState, ErrorState, Skeleton } from '@/components/common/States';
import { useTopScorers } from '@/hooks/useFootballData';
import { useI18n } from '@/i18n';
import type { StandingsCompetition } from './Standings';

/**
 * Les meilleurs buteurs d'une compétition, tels que la source les classe (par buts).
 * Les passes décisives ne sont connues que pour ces joueurs : on les montre en colonne, sans en faire un classement.
 * Les joueurs du club favori sont mis en avant comme sa ligne au classement.
 */
export function TopScorers({ competition, season, clubId }: { competition: StandingsCompetition; season: number; clubId: string }) {
  const { t } = useI18n();
  const query = useTopScorers(competition.id, season);

  if (query.isPending) return <Skeleton className="h-[28rem] rounded-card" />;
  if (query.isError) {
    return (
      <Card title={t.scorers.loadError}>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Card>
    );
  }
  const list = query.data.data;
  const title = t.scorers.title(competition.name);
  if (list.length === 0) {
    return (
      <Card title={title}>
        <EmptyState>{t.scorers.none}</EmptyState>
      </Card>
    );
  }

  const hasAssists = list.some((s) => s.assists !== null);
  const hasMatches = list.some((s) => s.matches !== null);
  const num = 'w-9 px-1 text-right tabular';
  const dash = <span className="text-faint">–</span>;

  return (
    <div className="flex flex-col gap-2">
      <Card title={title} flush>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[0.75rem] text-muted">
              <th scope="col" className="py-2.5 pr-3 pl-4 text-right font-normal sm:pl-5">
                {t.standings.rank}
              </th>
              <th scope="col" className="w-full max-w-0 py-2.5 text-left font-normal">
                {t.scorers.player}
              </th>
              {hasMatches && (
                <th scope="col" className={clsx(num, 'font-normal')}>
                  <abbr title={t.scorers.matchesLong} className="no-underline">
                    {t.scorers.matches}
                  </abbr>
                </th>
              )}
              {hasAssists && (
                <th scope="col" className={clsx(num, 'font-normal')}>
                  <abbr title={t.scorers.assistsLong} className="no-underline">
                    {t.scorers.assists}
                  </abbr>
                </th>
              )}
              <th scope="col" className="py-2.5 pr-4 pl-2 text-right font-normal sm:pr-5">
                {t.scorers.goals}
              </th>
            </tr>
          </thead>
          <tbody>
            {list.map((s, i) => {
              const isClub = s.team.id === clubId;
              // Ex aequo : le rang n'est écrit qu'une fois, comme sur un tableau de buteurs imprimé.
              const sameRank = i > 0 && list[i - 1]!.rank === s.rank;
              return (
                <tr key={`${s.player.id}-${s.team.id}`} className={clsx('border-t border-line', isClub && 'bg-accent/8')}>
                  <td className={clsx('relative h-14 py-2 pr-3 pl-4 text-right tabular sm:pl-5', isClub ? 'font-semibold text-accent' : 'text-muted')}>
                    {isClub && <span className="absolute inset-y-0 left-0 w-[3px] bg-accent" aria-hidden="true" />}
                    {sameRank ? '' : s.rank}
                  </td>
                  <td className="w-full max-w-0 py-2">
                    <span className={clsx('block truncate', isClub && 'font-semibold')} title={s.player.name}>
                      {s.player.name}
                    </span>
                    <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[0.75rem] text-muted">
                      <ClubLogo src={s.team.logo} name={s.team.name} className="size-3.5" />
                      <span className="truncate" title={s.team.name}>
                        {s.team.name}
                      </span>
                    </span>
                  </td>
                  {hasMatches && <td className={clsx(num, 'text-muted')}>{s.matches ?? dash}</td>}
                  {hasAssists && <td className={clsx(num, 'text-muted')}>{s.assists ?? dash}</td>}
                  <td className="py-2 pr-4 pl-2 text-right text-base font-semibold tabular sm:pr-5">{s.goals}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <p className="px-1 text-[0.75rem] text-subtle">{t.scorers.source(list.length)}</p>
    </div>
  );
}
