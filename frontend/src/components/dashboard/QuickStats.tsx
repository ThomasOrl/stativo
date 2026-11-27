import type { ReactNode } from 'react';
import { Card, Unavailable } from '@/components/common/Card';
import type { Record3, SeasonStats } from '@/services/statisticsService';
import { useI18n } from '@/i18n';
import type { Messages } from '@/i18n/en';
import { formatDecimal, formatPercent } from '@/utils/format';

function Row({ label, value, detail }: { label: string; value: ReactNode; detail?: ReactNode }) {
  return (
    <li className="flex min-h-14 items-center gap-3 px-4 py-3 sm:px-5">
      <span className="min-w-0 flex-1">
        <span className="block text-[0.95rem]">{label}</span>
        {detail && <span className="mt-0.5 block text-[0.8rem] text-muted">{detail}</span>}
      </span>
      <span className="figure text-2xl">{value}</span>
    </li>
  );
}

function RecordBar({ r }: { r: Record3 }) {
  if (r.played === 0) return null;
  const pct = (n: number) => `${(n / r.played) * 100}%`;
  return (
    <span className="mt-2 flex h-1 w-full max-w-44 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
      {/* Neutral like the result badges: wins in ink, draws grey, losses a hairline. */}
      <span className="rounded-full bg-ink" style={{ width: pct(r.won) }} />
      <span className="rounded-full bg-faint" style={{ width: pct(r.drawn) }} />
      <span className="rounded-full bg-line" style={{ width: pct(r.lost) }} />
    </span>
  );
}

const recordText = (r: Record3, t: Messages) => (r.played ? t.quick.record(r.won, r.drawn, r.lost, r.goalsFor, r.goalsAgainst) : t.quick.noMatch);

export function QuickStats({ stats }: { stats: SeasonStats }) {
  const dash = <Unavailable label="–" />;
  const { t } = useI18n();
  return (
    <Card title={t.quick.title} flush>
      <ul className="divide-y divide-line">
        <Row label={t.quick.scoredPer} value={formatDecimal(stats.avgScored) ?? dash} />
        <Row label={t.quick.concededPer} value={formatDecimal(stats.avgConceded) ?? dash} />
        <Row label={t.quick.cleanSheets} value={stats.played ? stats.cleanSheets : dash} detail={stats.played ? t.quick.inMatches(stats.played) : undefined} />
        <Row
          label={t.quick.atHome}
          value={formatPercent(stats.home.winRate) ?? dash}
          detail={
            <>
              {recordText(stats.home, t)}
              <RecordBar r={stats.home} />
            </>
          }
        />
        <Row
          label={t.quick.away}
          value={formatPercent(stats.away.winRate) ?? dash}
          detail={
            <>
              {recordText(stats.away, t)}
              <RecordBar r={stats.away} />
            </>
          }
        />
      </ul>
    </Card>
  );
}
