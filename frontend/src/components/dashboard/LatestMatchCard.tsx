import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { Card } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { EmptyState } from '@/components/common/States';
import { RESULT_LABEL, ResultBadge } from '@/components/common/ResultBadge';
import type { ClubPerspective } from '@/services/statisticsService';
import { formatDate } from '@/utils/format';

export function LatestMatchCard({ match }: { match: ClubPerspective | null }) {
  if (!match) {
    return (
      <Card title="Latest match">
        <EmptyState>No match has been played yet this season.</EmptyState>
      </Card>
    );
  }
  const { fixture, opponent, isHome, goalsFor, goalsAgainst, result } = match;
  const pens = fixture.penalties && (isHome ? `${fixture.penalties.home}–${fixture.penalties.away}` : `${fixture.penalties.away}–${fixture.penalties.home}`);

  return (
    <Card title="Latest match" flush>
      <Link to={`/match/${fixture.id}`} className="flex items-center gap-3.5 px-4 py-4 transition-colors hover:bg-card-hi sm:px-5">
        <ResultBadge result={result} />
        <ClubLogo src={opponent.logo} name={opponent.name} className="size-9" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.95rem]">
            <span className="text-muted">{isHome ? 'vs ' : 'at '}</span>
            <span className="font-medium">{opponent.name}</span>
          </p>
          <p className="truncate text-[0.8rem] text-muted">
            {fixture.competition.name}, {formatDate(fixture.kickoff)}
          </p>
        </div>
        <div className="text-right">
          <p className="figure text-[1.75rem]" aria-label={`${RESULT_LABEL[result]}, ${goalsFor} to ${goalsAgainst}`}>
            {goalsFor}–{goalsAgainst}
          </p>
          {pens && <p className="mt-0.5 text-[0.7rem] text-muted">Pens {pens}</p>}
        </div>
        <ChevronRight className="size-4 shrink-0 text-faint" aria-hidden="true" />
      </Link>
    </Card>
  );
}
