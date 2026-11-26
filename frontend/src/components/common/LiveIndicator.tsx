import type { MatchStatus } from '@shared/domain';

export function LiveIndicator({ status, minute }: { status: MatchStatus; minute: number | null }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-live/15 px-2.5 py-1 text-xs font-semibold whitespace-nowrap sm:text-sm text-live">
      <span className="live-dot size-2 rounded-full bg-live" aria-hidden="true" />
      {status === 'halftime' ? 'Half-time' : 'Live'}
      {status !== 'halftime' && minute !== null && <span className="tabular text-ink">{minute}'</span>}
    </span>
  );
}
