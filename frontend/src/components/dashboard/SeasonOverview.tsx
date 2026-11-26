import clsx from 'clsx';
import type { ReactNode } from 'react';
import { Unavailable } from '@/components/common/Card';
import type { SeasonStats } from '@/services/statisticsService';
import { formatPercent } from '@/utils/format';

type Tone = 'win' | 'draw' | 'loss';
const DOT: Record<Tone, string> = { win: 'bg-win', draw: 'bg-draw', loss: 'bg-loss' };

function Figure({ label, value, tone, emphasis }: { label: string; value: ReactNode; tone?: Tone; emphasis?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 bg-card px-3 py-3.5 sm:px-5 sm:py-5">
      <dt className="flex items-center gap-1.5 truncate text-[0.7rem] text-muted sm:text-xs">
        {tone && <span className={clsx('size-1.5 rounded-full', DOT[tone])} aria-hidden="true" />}
        {label}
      </dt>
      <dd className={clsx('figure text-[1.6rem] sm:text-4xl', emphasis && 'text-accent')}>{value}</dd>
    </div>
  );
}

interface Props {
  stats: SeasonStats;
  /** False when the source only gives a recent window of matches, not the whole season. */
  fullSeason: boolean;
}

export function SeasonOverview({ stats, fullSeason }: Props) {
  const gd = stats.goalDiff > 0 ? `+${stats.goalDiff}` : String(stats.goalDiff);
  const dash = <Unavailable label="–" />;
  return (
    <section aria-labelledby="season-overview">
      <h2 id="season-overview" className="mb-2 px-1 text-[0.95rem] font-semibold">
        {fullSeason ? (
          <>
            This season <span className="font-normal text-muted">in all competitions</span>
          </>
        ) : (
          <>
            Recent matches <span className="font-normal text-muted">the last {stats.played} available, all competitions</span>
          </>
        )}
      </h2>
      {/* 1px gaps over the hairline colour draw the dividers at every breakpoint. */}
      <dl className="grid grid-cols-4 gap-px overflow-hidden rounded-card border border-line bg-line xl:grid-cols-8">
        <Figure label="Played" value={stats.played} />
        <Figure label="Wins" value={stats.won} tone="win" />
        <Figure label="Draws" value={stats.drawn} tone="draw" />
        <Figure label="Losses" value={stats.lost} tone="loss" />
        <Figure label="Scored" value={stats.goalsFor} />
        <Figure label="Conceded" value={stats.goalsAgainst} />
        <Figure label="Goal diff." value={stats.played ? gd : dash} />
        <Figure label="Win rate" value={formatPercent(stats.winRate) ?? dash} emphasis />
      </dl>
    </section>
  );
}
