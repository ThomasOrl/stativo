import type { ClubCompetition, CompetitionType } from '@shared/domain';
import clsx from 'clsx';
import { Card } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { EmptyState } from '@/components/common/States';
import { ordinal } from '@/utils/format';

const TYPE_LABEL: Record<CompetitionType, string> = {
  league: 'League',
  cup: 'Domestic cup',
  continental: 'Continental',
  supercup: 'Super cup',
  other: 'Competition',
};

function Standing({ c }: { c: ClubCompetition }) {
  if (c.position !== null) {
    return (
      <div className="text-right">
        <p className="figure text-2xl">{ordinal(c.position)}</p>
        <p className="mt-1 text-[0.7rem] text-muted">
          {c.tableSize ? `of ${c.tableSize}` : null}
          {c.points !== null && `${c.tableSize ? ', ' : ''}${c.points} pts`}
        </p>
      </div>
    );
  }
  if (c.stage) {
    return <span className={clsx('max-w-32 text-right text-[0.8rem] leading-snug sm:max-w-none', c.active === false ? 'text-muted' : 'font-medium text-accent')}>{c.stage}</span>;
  }
  return <span className="text-xs text-faint">No position yet</span>;
}

export function CompetitionOverview({ competitions }: { competitions: ClubCompetition[] }) {
  return (
    <Card title="Competitions" flush>
      {competitions.length === 0 ? (
        <div className="px-4 py-3">
          <EmptyState>The data source lists no competition for this club this season.</EmptyState>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {competitions.map((c) => (
            <li key={c.id} className="flex min-h-16 items-center gap-3.5 px-4 py-3 sm:px-5">
              <ClubLogo src={c.logo} name={c.name} className="size-8" />
              <div className="min-w-0 flex-1">
                <p className="text-[0.95rem] leading-snug font-medium">{c.name}</p>
                <p className="text-[0.8rem] text-muted">
                  {TYPE_LABEL[c.type]}
                  {c.position !== null && c.stage ? `, ${c.stage}` : ''}
                  {c.played !== null ? `, ${c.played} played` : ''}
                </p>
              </div>
              <Standing c={c} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
