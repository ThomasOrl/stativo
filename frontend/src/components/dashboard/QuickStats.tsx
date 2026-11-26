import { Home, Plane, Shield, Target, ShieldAlert, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card, Unavailable } from '@/components/common/Card';
import type { Record3, SeasonStats } from '@/services/statisticsService';
import { formatDecimal, formatPercent } from '@/utils/format';

function Row({ icon: Icon, label, value, detail }: { icon: LucideIcon; label: string; value: ReactNode; detail?: ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-card-hi text-accent">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm">{label}</span>
        {detail && <span className="block text-xs text-muted">{detail}</span>}
      </span>
      <span className="tabular font-display text-2xl font-bold">{value}</span>
    </li>
  );
}

function RecordBar({ r }: { r: Record3 }) {
  if (r.played === 0) return null;
  const pct = (n: number) => `${(n / r.played) * 100}%`;
  return (
    <span className="mt-1.5 flex h-1.5 w-full max-w-40 overflow-hidden rounded-full bg-bg" aria-hidden="true">
      <span className="bg-win" style={{ width: pct(r.won) }} />
      <span className="bg-draw" style={{ width: pct(r.drawn) }} />
      <span className="bg-loss" style={{ width: pct(r.lost) }} />
    </span>
  );
}

const recordText = (r: Record3) => (r.played ? `${r.won}W ${r.drawn}D ${r.lost}L, ${r.goalsFor}–${r.goalsAgainst} goals` : 'No match yet');

export function QuickStats({ stats }: { stats: SeasonStats }) {
  const dash = <Unavailable label="–" />;
  return (
    <Card title="Quick stats">
      <ul className="-my-1 divide-y divide-line">
        <Row icon={Target} label="Goals scored per match" value={formatDecimal(stats.avgScored) ?? dash} />
        <Row icon={ShieldAlert} label="Goals conceded per match" value={formatDecimal(stats.avgConceded) ?? dash} />
        <Row
          icon={Shield}
          label="Clean sheets"
          value={stats.played ? stats.cleanSheets : dash}
          detail={stats.played ? `in ${stats.played} matches` : undefined}
        />
        <Row
          icon={Home}
          label="At home"
          value={formatPercent(stats.home.winRate) ?? dash}
          detail={
            <>
              {recordText(stats.home)}
              <RecordBar r={stats.home} />
            </>
          }
        />
        <Row
          icon={Plane}
          label="Away"
          value={formatPercent(stats.away.winRate) ?? dash}
          detail={
            <>
              {recordText(stats.away)}
              <RecordBar r={stats.away} />
            </>
          }
        />
      </ul>
    </Card>
  );
}
