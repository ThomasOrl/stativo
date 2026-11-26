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
        <p className="tabular font-display text-3xl leading-none font-bold">{ordinal(c.position)}</p>
        <p className="mt-1 text-xs text-muted">
          {c.tableSize ? `of ${c.tableSize}` : null}
          {c.points !== null && `${c.tableSize ? ', ' : ''}${c.points} pts`}
        </p>
      </div>
    );
  }
  if (c.stage) {
    return (
      <span
        className={clsx(
          'max-w-32 rounded-full px-2.5 py-1 text-center text-xs leading-tight font-medium sm:max-w-none',
          c.active === false ? 'bg-white/5 text-muted' : 'bg-accent/15 text-accent',
        )}
      >
        {c.stage}
      </span>
    );
  }
  return <span className="text-xs text-faint">No position yet</span>;
}

export function CompetitionOverview({ competitions }: { competitions: ClubCompetition[] }) {
  return (
    <Card title="Competitions">
      {competitions.length === 0 ? (
        <EmptyState>The data source lists no competition for this club this season.</EmptyState>
      ) : (
        <ul className="-my-1 divide-y divide-line">
          {competitions.map((c) => (
            <li key={c.id} className="flex items-center gap-4 py-3.5">
              <ClubLogo src={c.logo} name={c.name} className="size-9" />
              <div className="min-w-0 flex-1">
                <p className="leading-snug font-semibold">{c.name}</p>
                <p className="text-xs text-muted">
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
