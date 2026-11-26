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

  return (
    <Card
      title="Latest match"
      action={
        <Link to={`/match/${fixture.id}`} className="inline-flex items-center text-sm font-medium text-accent hover:underline">
          Details
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      }
    >
      <div className="flex items-center gap-4">
        <ClubLogo src={opponent.logo} name={opponent.name} className="size-12" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-xl font-semibold">
            <span className="mr-1.5 font-sans text-sm font-normal text-muted">{isHome ? 'vs' : 'at'}</span>
            {opponent.name}
          </p>
          <p className="truncate text-xs text-muted">{fixture.competition.name}</p>
        </div>
        <div className="text-right">
          <p className="tabular font-display text-4xl leading-none font-bold" aria-label={`${RESULT_LABEL[result]}, ${goalsFor} to ${goalsAgainst}`}>
            {goalsFor}
            <span className="mx-1 text-muted">–</span>
            {goalsAgainst}
          </p>
          {fixture.penalties && <p className="mt-1 text-xs text-muted">Pens {isHome ? `${fixture.penalties.home}–${fixture.penalties.away}` : `${fixture.penalties.away}–${fixture.penalties.home}`}</p>}
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3 border-t border-line pt-4 text-sm">
        <ResultBadge result={result} size="sm" />
        <span className="font-medium">{RESULT_LABEL[result]}</span>
        <span className="ml-auto text-muted">{formatDate(fixture.kickoff)}</span>
      </div>
    </Card>
  );
}
