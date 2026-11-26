import clsx from 'clsx';
import { Link } from 'react-router';
import { useState } from 'react';
import { Card } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { EmptyState } from '@/components/common/States';
import { RESULT_LABEL, ResultBadge } from '@/components/common/ResultBadge';
import type { ClubPerspective } from '@/services/statisticsService';
import { formatDate } from '@/utils/format';

/** `matches` is most-recent-first, up to 10. */
export function RecentForm({ matches }: { matches: ClubPerspective[] }) {
  const [count, setCount] = useState<5 | 10>(5);
  const shown = matches.slice(0, count);

  const toggle = (
    <div className="flex rounded-lg bg-card-hi p-0.5 text-xs" role="group" aria-label="Number of matches">
      {([5, 10] as const).map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => setCount(n)}
          aria-pressed={count === n}
          className={clsx('h-7 rounded-md px-2.5 transition-colors', count === n ? 'bg-card font-medium text-ink shadow-xs' : 'text-muted')}
        >
          Last {n}
        </button>
      ))}
    </div>
  );

  return (
    <Card title="Recent form" action={matches.length > 5 ? toggle : null} flush>
      {shown.length === 0 ? (
        <div className="px-4 py-3">
          <EmptyState>Form appears after the first completed match.</EmptyState>
        </div>
      ) : count === 5 ? (
        <ol className="flex items-center gap-2 px-4 py-4 sm:px-5" aria-label="Results, oldest to newest">
          {[...shown].reverse().map((m) => (
            <li key={m.fixture.id}>
              <Link to={`/match/${m.fixture.id}`} title={`${RESULT_LABEL[m.result]} ${m.goalsFor}–${m.goalsAgainst} ${m.isHome ? 'vs' : 'at'} ${m.opponent.name}`}>
                <ResultBadge result={m.result} size="lg" />
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <ul className="divide-y divide-line">
          {shown.map((m) => (
            <li key={m.fixture.id}>
              <Link to={`/match/${m.fixture.id}`} className="flex min-h-12 items-center gap-3 px-4 py-2.5 text-sm transition-colors hover:bg-card-hi sm:px-5">
                <ResultBadge result={m.result} size="sm" />
                <ClubLogo src={m.opponent.logo} name={m.opponent.name} className="size-5" />
                <span className="min-w-0 flex-1 truncate">
                  <span className="text-muted">{m.isHome ? 'vs ' : 'at '}</span>
                  {m.opponent.name}
                </span>
                <span className="tabular w-10 text-right font-medium">
                  {m.goalsFor}–{m.goalsAgainst}
                </span>
                <span className="w-12 text-right text-xs text-muted">{formatDate(m.fixture.kickoff, { day: 'numeric', month: 'short' })}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
