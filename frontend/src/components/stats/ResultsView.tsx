import type { CompetitionRef, Fixture } from '@shared/domain';
import clsx from 'clsx';
import { useMemo } from 'react';
import { Card } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { RecordBar, RecordLegend } from '@/components/common/RecordBar';
import { useI18n } from '@/i18n';
import { computeSeasonStats, type Record3 } from '@/services/statisticsService';
import { formatPercent } from '@/utils/format';

function RecordRow({ label, logo, r }: { label: string; logo?: CompetitionRef; r: Record3 }) {
  const { t } = useI18n();
  return (
    <li className="px-4 py-3.5 sm:px-5">
      <div className="flex items-center gap-3">
        {logo && <ClubLogo kind="competition" src={logo.logo} name={logo.name} className="size-5" />}
        <div className="min-w-0 flex-1">
          <p className="text-[0.95rem]">{label}</p>
          <p className="mt-0.5 text-[0.8rem] text-muted">{t.stats.record(r.won, r.drawn, r.lost)}</p>
        </div>
        <p className="text-right">
          <span className="figure block text-2xl">{formatPercent(r.winRate) ?? '–'}</span>
          <span className="text-[0.7rem] text-muted">{t.stats.wins}</span>
        </p>
      </div>
      <RecordBar r={r} className="mt-2.5" />
    </li>
  );
}

export function ResultsView({ fixtures, clubId }: { fixtures: Fixture[]; clubId: string }) {
  const { t } = useI18n();
  const all = useMemo(() => computeSeasonStats(fixtures, clubId), [fixtures, clubId]);
  const byCompetition = useMemo(() => {
    const comps = new Map<string, CompetitionRef>();
    for (const f of fixtures) if (!comps.has(f.competition.id)) comps.set(f.competition.id, f.competition);
    return [...comps.values()]
      .map((c) => ({
        competition: c,
        r: computeSeasonStats(
          fixtures.filter((f) => f.competition.id === c.id),
          clubId,
        ),
      }))
      .filter((x) => x.r.played > 0)
      .sort((a, b) => b.r.played - a.r.played);
  }, [fixtures, clubId]);
  const legend = <RecordLegend labels={t.result} />;

  return (
    // Sur desktop, les deux bilans côte à côte quand il y en a deux.
    <div className={clsx('flex flex-col gap-7', byCompetition.length > 1 && 'xl:grid xl:grid-cols-2 xl:items-start xl:gap-x-6')}>
      <Card title={t.stats.split} action={legend} flush>
        <ul className="divide-y divide-line">
          <RecordRow label={t.stats.total} r={all} />
          <RecordRow label={t.stats.atHome} r={all.home} />
          <RecordRow label={t.stats.away} r={all.away} />
        </ul>
      </Card>
      {byCompetition.length > 1 && (
        <Card title={t.stats.byCompetition} flush>
          <ul className="divide-y divide-line">
            {byCompetition.map(({ competition, r }) => (
              <RecordRow key={competition.id} label={competition.name} logo={competition} r={r} />
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
