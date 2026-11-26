import type { FixtureDetail, Lineup, MatchEvent, MatchStatistics, StatPair } from '@shared/domain';
import { isLive } from '@shared/domain';
import clsx from 'clsx';
import { ArrowLeft, ArrowLeftRight, CircleDot, Square } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Card, Unavailable } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { LiveIndicator } from '@/components/common/LiveIndicator';
import { EmptyState, ErrorState, Skeleton } from '@/components/common/States';
import { useSelectedClub } from '@/context/ClubContext';
import { useFixture } from '@/hooks/useFootballData';
import { formatDate, formatLongDate, formatRelative, formatTime } from '@/utils/format';

/* ---------- Header ---------- */

function MatchHeader({ f, clubId }: { f: FixtureDetail; clubId: string }) {
  const started = f.status !== 'scheduled' && f.score.home !== null;
  return (
    <section className="club-band overflow-hidden rounded-hero border border-line bg-card shadow-hero">
      <p className="truncate px-5 pt-5 pl-7 text-[0.8rem] text-muted sm:px-8 sm:pl-10">
        {f.competition.name}
        {f.competition.round && `, ${f.competition.round}`}
      </p>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-4 py-7 pl-6 sm:gap-6 sm:px-8 sm:py-9 sm:pl-10">
        {[f.home, null, f.away].map((team, i) =>
          team ? (
            <div key={team.id} className="flex min-w-0 flex-col items-center gap-2.5 text-center">
              <ClubLogo src={team.logo} name={team.name} className="size-14 sm:size-18" />
              <p className={clsx('max-w-full text-[0.9rem] leading-snug text-balance sm:text-base', team.id === clubId ? 'font-semibold' : 'text-ink/80')}>
                {team.name}
              </p>
            </div>
          ) : (
            <div key={`centre-${i}`} className="flex flex-col items-center gap-2">
              {isLive(f.status) ? (
                <LiveIndicator status={f.status} minute={f.minute} />
              ) : (
                <span className="text-xs text-muted">{f.status === 'finished' ? 'Full time' : f.status === 'scheduled' ? formatTime(f.kickoff) : f.status}</span>
              )}
              <p className="figure text-[3.25rem] whitespace-nowrap sm:text-7xl">
                {started ? (
                  <>
                    {f.score.home}
                    <span className="mx-1.5 text-faint sm:mx-3">–</span>
                    {f.score.away}
                  </>
                ) : (
                  <span className="text-2xl font-normal tracking-normal text-faint">vs</span>
                )}
              </p>
              {f.penalties && (
                <p className="text-xs text-muted">
                  Penalties {f.penalties.home}–{f.penalties.away}
                </p>
              )}
            </div>
          ),
        )}
      </div>
      <div className="border-t border-line px-5 py-3.5 pl-7 text-center text-[0.8rem] text-muted sm:px-8 sm:pl-10">
        <span className="text-ink">
          <span className="sm:hidden">{`${formatDate(f.kickoff)}, ${formatTime(f.kickoff)}`}</span>
          <span className="hidden sm:inline">{`${formatLongDate(f.kickoff)}, ${formatTime(f.kickoff)}`}</span>
        </span>
        {', '}
        {f.venue?.name ?? 'venue not available'}
        {f.venue?.city && ` (${f.venue.city})`}
      </div>
    </section>
  );
}

/* ---------- Timeline ---------- */

const EVENT_ICON: Record<MatchEvent['type'], ReactNode> = {
  goal: <CircleDot className="size-4 text-win" />,
  'penalty-goal': <CircleDot className="size-4 text-win" />,
  'own-goal': <CircleDot className="size-4 text-loss" />,
  'missed-penalty': <CircleDot className="size-4 text-faint" />,
  yellow: <Square className="size-3.5 fill-yellow-400 text-yellow-400" />,
  'second-yellow': <Square className="size-3.5 fill-loss text-yellow-400" />,
  red: <Square className="size-3.5 fill-loss text-loss" />,
  substitution: <ArrowLeftRight className="size-4 text-brand" />,
};

function describe(e: MatchEvent): { main: string; sub: string | null } {
  const name = e.player?.name ?? 'Unknown player';
  switch (e.type) {
    case 'goal':
      return { main: name, sub: e.related ? `Assist: ${e.related.name}` : null };
    case 'penalty-goal':
      return { main: name, sub: 'Penalty' };
    case 'own-goal':
      return { main: name, sub: 'Own goal' };
    case 'missed-penalty':
      return { main: name, sub: 'Missed penalty' };
    case 'yellow':
      return { main: name, sub: 'Yellow card' };
    case 'second-yellow':
      return { main: name, sub: 'Second yellow, sent off' };
    case 'red':
      return { main: name, sub: 'Red card' };
    case 'substitution':
      return { main: `${name} on`, sub: e.related ? `${e.related.name} off` : null };
  }
}

function Timeline({ f }: { f: FixtureDetail }) {
  if (f.events === null) return <Unavailable label="The data source does not provide match events." />;
  if (f.events.length === 0) return <EmptyState>{f.status === 'scheduled' ? 'Events appear here once the match starts.' : 'No events recorded.'}</EmptyState>;
  return (
    <ol className="relative flex flex-col gap-1 before:absolute before:inset-y-0 before:left-1/2 before:w-px before:bg-line">
      {f.events.map((e, i) => {
        const home = e.teamId === f.home.id;
        const { main, sub } = describe(e);
        return (
          <li key={i} className="grid grid-cols-[1fr_3rem_1fr] items-center gap-2 py-1.5">
            <div className={clsx('min-w-0 text-right', !home && 'invisible')}>
              {home && (
                <>
                  <p className="truncate text-sm font-medium">{main}</p>
                  {sub && <p className="truncate text-xs text-muted">{sub}</p>}
                </>
              )}
            </div>
            <div className="relative z-10 mx-auto flex flex-col items-center gap-0.5 rounded-lg bg-card px-1 py-1">
              <span aria-hidden="true">{EVENT_ICON[e.type]}</span>
              <span className="tabular text-xs text-muted">
                {e.minute}'{e.extraMinute ? `+${e.extraMinute}` : ''}
              </span>
            </div>
            <div className={clsx('min-w-0', home && 'invisible')}>
              {!home && (
                <>
                  <p className="truncate text-sm font-medium">{main}</p>
                  {sub && <p className="truncate text-xs text-muted">{sub}</p>}
                </>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- Statistics ---------- */

function StatRow({ label, pair, suffix = '' }: { label: string; pair: StatPair; suffix?: string }) {
  if (pair.home === null || pair.away === null) {
    return (
      <div className="flex items-center justify-between py-2 text-sm">
        <span className="text-muted">{label}</span>
        <Unavailable />
      </div>
    );
  }
  const total = pair.home + pair.away;
  const homePct = total === 0 ? 50 : (pair.home / total) * 100;
  return (
    <div className="py-2">
      <div className="flex items-center justify-between text-sm">
        <span className="tabular font-semibold">
          {pair.home}
          {suffix}
        </span>
        <span className="text-muted">{label}</span>
        <span className="tabular font-semibold">
          {pair.away}
          {suffix}
        </span>
      </div>
      <div className="mt-1.5 flex h-1.5 gap-1" aria-hidden="true">
        <span className="flex flex-1 justify-end overflow-hidden rounded-full bg-card-hi">
          <span className="rounded-full bg-accent" style={{ width: `${homePct}%` }} />
        </span>
        <span className="flex-1 overflow-hidden rounded-full bg-card-hi">
          <span className="block h-full rounded-full bg-faint" style={{ width: `${100 - homePct}%` }} />
        </span>
      </div>
    </div>
  );
}

function Stats({ s }: { s: MatchStatistics | null }) {
  if (!s) return <Unavailable label="Statistics are not available for this match." />;
  return (
    <div className="divide-y divide-line">
      <StatRow label="Possession" pair={s.possession} suffix="%" />
      <StatRow label="Shots" pair={s.shots} />
      <StatRow label="Shots on target" pair={s.shotsOnTarget} />
      <StatRow label="Corners" pair={s.corners} />
      <StatRow label="Fouls" pair={s.fouls} />
    </div>
  );
}

/* ---------- Lineups ---------- */

function LineupList({ lineup, teamName }: { lineup: Lineup; teamName: string }) {
  return (
    <div>
      <p className="font-semibold">{teamName}</p>
      <p className="mb-3 text-xs text-muted">
        {lineup.formation ?? 'Formation not available'}
        {lineup.coach && `, coach ${lineup.coach}`}
      </p>
      <ul className="space-y-1.5 text-sm">
        {lineup.startXI.map((p) => (
          <li key={p.id} className="flex gap-3">
            <span className="tabular w-6 shrink-0 text-right text-muted">{p.number ?? ''}</span>
            <span className="truncate">{p.name}</span>
            <span className="ml-auto text-xs text-faint">{p.position}</span>
          </li>
        ))}
      </ul>
      {lineup.substitutes.length > 0 && (
        <>
          <p className="mt-4 mb-2 text-xs text-muted">Substitutes</p>
          <ul className="space-y-1.5 text-sm text-muted">
            {lineup.substitutes.map((p) => (
              <li key={p.id} className="flex gap-3">
                <span className="tabular w-6 shrink-0 text-right">{p.number ?? ''}</span>
                <span className="truncate">{p.name}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/* ---------- Mobile tabs ---------- */

type Tab = 'timeline' | 'stats' | 'lineups';
const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'timeline', label: 'Timeline' },
  { id: 'stats', label: 'Stats' },
  { id: 'lineups', label: 'Lineups' },
];

function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: Array<{ id: T; label: string }>; onChange: (v: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="grid auto-cols-fr grid-flow-col rounded-xl bg-card-hi p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={value === o.id}
          onClick={() => onChange(o.id)}
          className={clsx(
            'min-h-9 truncate rounded-lg px-3 text-sm transition-colors',
            value === o.id ? 'bg-card font-medium text-ink shadow-xs' : 'text-muted active:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- Page ---------- */

export function MatchDetailsPage() {
  const { fixtureId = '' } = useParams();
  const club = useSelectedClub();
  const navigate = useNavigate();
  const query = useFixture(fixtureId);
  const [tab, setTab] = useState<Tab>('timeline');
  const [lineupSide, setLineupSide] = useState<'home' | 'away'>('home');
  // Phones show one section at a time; large screens show everything.
  const pane = (id: Tab) => (tab === id ? '' : 'max-lg:hidden');

  const back = (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
      className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      Back
    </button>
  );

  if (query.isPending) {
    return (
      <div className="flex flex-col gap-5">
        {back}
        <Skeleton className="h-72 rounded-hero" />
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-2">
          <Skeleton className="h-80 rounded-card" />
          <Skeleton className="h-80 rounded-card" />
        </div>
      </div>
    );
  }
  if (query.isError) {
    return (
      <div>
        {back}
        <Card title="This match could not load">
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          <Link to="/" className="text-sm text-accent hover:underline">
            Go to the dashboard
          </Link>
        </Card>
      </div>
    );
  }

  const f = query.data.data;
  const home = f.lineups?.find((l) => l.teamId === f.home.id);
  const away = f.lineups?.find((l) => l.teamId === f.away.id);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        {back}
        <p className="mb-4 text-xs text-muted">
          {isLive(f.status) ? 'Refreshing every 30 seconds, updated ' : 'Updated '}
          {formatRelative(query.data.meta.fetchedAt)}
        </p>
      </div>
      <MatchHeader f={f} clubId={club.id} />
      <div className="lg:hidden">
        <Segmented label="Match sections" value={tab} options={TABS} onChange={setTab} />
      </div>
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-2">
        <Card title="Match timeline" className={pane('timeline')}>
          <Timeline f={f} />
        </Card>
        <Card title="Statistics" className={pane('stats')}>
          {f.status === 'scheduled' ? <EmptyState>Statistics appear once the match starts.</EmptyState> : <Stats s={f.statistics} />}
        </Card>
      </div>
      <Card title="Lineups" className={pane('lineups')}>
        {home && away ? (
          <>
            <div className="mb-4 sm:hidden">
              <Segmented
                label="Team"
                value={lineupSide}
                onChange={setLineupSide}
                options={[
                  { id: 'home', label: f.home.name },
                  { id: 'away', label: f.away.name },
                ]}
              />
            </div>
            <div className="grid gap-8 sm:grid-cols-2">
              <div className={lineupSide === 'home' ? '' : 'max-sm:hidden'}>
                <LineupList lineup={home} teamName={f.home.name} />
              </div>
              <div className={lineupSide === 'away' ? '' : 'max-sm:hidden'}>
                <LineupList lineup={away} teamName={f.away.name} />
              </div>
            </div>
          </>
        ) : (
          <EmptyState>{f.status === 'scheduled' ? 'Lineups are usually published about an hour before kick-off.' : 'Lineups are not available for this match.'}</EmptyState>
        )}
      </Card>
    </div>
  );
}
