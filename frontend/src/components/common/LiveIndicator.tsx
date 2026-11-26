import type { MatchStatus } from '@shared/domain';
import { useI18n } from '@/i18n';

export function LiveIndicator({ status, minute }: { status: MatchStatus; minute: number | null }) {
  const { t } = useI18n();
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap text-live sm:text-sm">
      <span className="live-dot size-1.5 rounded-full bg-live" aria-hidden="true" />
      {status === 'halftime' ? t.common.halfTime : t.common.live}
      {status !== 'halftime' && minute !== null && <span className="tabular text-ink">{minute}'</span>}
    </span>
  );
}
