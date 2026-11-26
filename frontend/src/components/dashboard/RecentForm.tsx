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
    <div className="flex rounded-full border border-line p-0.5 text-xs" role="group" aria-label="Number of matches">
      {([5, 10] as const).map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => setCount(n)}
          aria-pressed={count === n}
          className={clsx('rounded-full px-2.5 py-1 font-medium', count === n ? 'bg-card-hi text-ink' : 'text-muted hover:text-ink')}
        >
          Last {n}
        </button>
      ))}
    </div>
  );

  return (
    <Card title="Recent form" action={matches.length > 5 ? toggle : null}>
      {shown.length === 0 ? (
        <EmptyState>Form appears after the first completed match.</EmptyState>
      ) : (
        <>
          {/* Oldest on the left, so the strip reads like a timeline. */}
          <ol className="flex flex-wrap gap-2" aria-label="Results, oldest to newest">
            {[...shown].reverse().map((m) => (
              <li key={m.fixture.id}>
                <Link
                  to={`/match/${m.fixture.id}`}
                  title={`${RESULT_LABEL[m.result]} ${m.goalsFor}–${m.goalsAgainst} ${m.isHome ? 'vs' : 'at'} ${m.opponent.name}`}
                  className="block rounded-full"
                >
                  <ResultBadge result={m.result} size="lg" />
                </Link>
              </li>
            ))}
          </ol>
          {count === 10 && (
            <ul className="mt-4 divide-y divide-line border-t border-line">
              {shown.map((m) => (
                <li key={m.fixture.id}>
                  <Link to={`/match/${m.fixture.id}`} className="flex items-center gap-3 py-2.5 text-sm hover:text-accent">
                    <span className="w-16 shrink-0 text-muted">{formatDate(m.fixture.kickoff, { day: 'numeric', month: 'short' })}</span>
                    <ClubLogo src={m.opponent.logo} name={m.opponent.name} className="size-5" />
                    <span className="min-w-0 flex-1 truncate">
                      {m.isHome ? 'vs' : 'at'} {m.opponent.name}
                    </span>
                    <span className="tabular font-semibold">
                      {m.goalsFor}–{m.goalsAgainst}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Card>
  );
}
