import type { MatchStatus } from '@shared/domain';

export function LiveIndicator({ status, minute }: { status: MatchStatus; minute: number | null }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap text-live sm:text-sm">
      <span className="live-dot size-1.5 rounded-full bg-live" aria-hidden="true" />
      {status === 'halftime' ? 'Half-time' : 'Live'}
      {status !== 'halftime' && minute !== null && <span className="tabular text-ink">{minute}'</span>}
    </span>
  );
}
