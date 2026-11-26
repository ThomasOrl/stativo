import clsx from 'clsx';
import type { ReactNode } from 'react';
import { Unavailable } from '@/components/common/Card';
import type { SeasonStats } from '@/services/statisticsService';
import { formatPercent } from '@/utils/format';

type Tone = 'win' | 'draw' | 'loss' | 'accent';
const DOT: Record<Exclude<Tone, 'accent'>, string> = { win: 'bg-win', draw: 'bg-draw', loss: 'bg-loss' };

function Figure({ label, value, tone }: { label: string; value: ReactNode; tone?: Tone }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 bg-card px-3 py-3.5 sm:px-5 sm:py-4">
      <dt className="flex items-center gap-1.5 truncate text-[0.7rem] text-muted sm:text-xs">
        {tone && tone !== 'accent' && <span className={clsx('size-1.5 rounded-full', DOT[tone])} aria-hidden="true" />}
        {label}
      </dt>
      <dd className={clsx('tabular font-display text-[1.75rem] leading-none font-bold sm:text-4xl', tone === 'accent' && 'text-accent')}>{value}</dd>
    </div>
  );
}

export function SeasonOverview({ stats }: { stats: SeasonStats }) {
  const gd = stats.goalDiff > 0 ? `+${stats.goalDiff}` : String(stats.goalDiff);
  const dash = <Unavailable label="–" />;
  return (
    <section aria-labelledby="season-overview" className="overflow-hidden rounded-card border border-line bg-card">
      <h2 id="season-overview" className="px-4 py-3.5 text-[0.95rem] font-semibold sm:px-5 sm:py-4">
        Season overview <span className="font-normal text-muted">in all competitions</span>
      </h2>
      {/* 1px gaps over the line colour draw the dividers at every breakpoint. */}
      <dl className="grid grid-cols-4 gap-px border-t border-line bg-line xl:grid-cols-8">
        <Figure label="Played" value={stats.played} />
        <Figure label="Wins" value={stats.won} tone="win" />
        <Figure label="Draws" value={stats.drawn} tone="draw" />
        <Figure label="Losses" value={stats.lost} tone="loss" />
        <Figure label="Scored" value={stats.goalsFor} />
        <Figure label="Conceded" value={stats.goalsAgainst} />
        <Figure label="Goal diff." value={stats.played ? gd : dash} />
        <Figure label="Win rate" value={formatPercent(stats.winRate) ?? dash} tone="accent" />
      </dl>
    </section>
  );
}
