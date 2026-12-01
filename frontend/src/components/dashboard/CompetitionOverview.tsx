import type { ClubCompetition } from '@shared/domain';
import clsx from 'clsx';
import { Card } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { EmptyState } from '@/components/common/States';
import { useI18n } from '@/i18n';

function Standing({ c }: { c: ClubCompetition }) {
  const { t } = useI18n();
  if (c.position !== null) {
    return (
      <div className="text-right">
        <p className="figure text-2xl">{t.ordinal(c.position)}</p>
        <p className="mt-1 text-[0.7rem] text-muted">
          {[c.tableSize ? t.competitions.of(c.tableSize) : null, c.points !== null ? t.competitions.pts(c.points) : null].filter(Boolean).join(', ')}
        </p>
      </div>
    );
  }
  if (c.stage) {
    return (
      <span className={clsx('max-w-32 text-right text-[0.8rem] leading-snug sm:max-w-none', c.active === false ? 'text-muted' : 'font-medium text-accent')}>
        {c.stage}
      </span>
    );
  }
  return <span className="text-xs text-subtle">{t.competitions.noPosition}</span>;
}

export function CompetitionOverview({ competitions }: { competitions: ClubCompetition[] }) {
  const { t } = useI18n();
  return (
    <Card title={t.competitions.title} flush>
      {competitions.length === 0 ? (
        <div className="px-4 py-3">
          <EmptyState>{t.competitions.none}</EmptyState>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {competitions.map((c) => (
            <li key={c.id} className="flex min-h-16 items-center gap-3.5 px-4 py-3 sm:px-5">
              <ClubLogo kind="competition" src={c.logo} name={c.name} className="size-8" />
              <div className="min-w-0 flex-1">
                <p className="text-[0.95rem] leading-snug font-medium">{c.name}</p>
                <p className="text-[0.8rem] text-muted">
                  {[t.competitions.types[c.type], c.position !== null ? c.stage : null, c.played !== null ? t.competitions.played(c.played) : null]
                    .filter(Boolean)
                    .join(', ')}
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
