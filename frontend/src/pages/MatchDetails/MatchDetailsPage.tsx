import type { FixtureDetail, Lineup, MatchEvent, MatchStatistics, StatPair } from '@shared/domain';
import { isLive } from '@shared/domain';
import clsx from 'clsx';
import { ArrowLeft, ArrowLeftRight, CircleDot, Square } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Card, Unavailable } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { LiveIndicator } from '@/components/common/LiveIndicator';
import { LineupPitch } from '@/components/matches/LineupPitch';
import { ShareMatchButton } from '@/components/matches/ShareMatchButton';
import { EmptyState, ErrorState, Skeleton } from '@/components/common/States';
import { useSelectedClub } from '@/context/ClubContext';
import { useFixture } from '@/hooks/useFootballData';
import { useI18n } from '@/i18n';
import type { Messages } from '@/i18n/en';
import { formatDate, formatLongDate, formatRelative, formatTime } from '@/utils/format';

/* ---------- En-tête ---------- */

function MatchHeader({ f, clubId }: { f: FixtureDetail; clubId: string }) {
  const { t } = useI18n();
  const statusText =
    f.status === 'finished'
      ? t.common.fullTime
      : f.status === 'scheduled'
        ? formatTime(f.kickoff)
        : f.status === 'postponed' || f.status === 'cancelled'
          ? t.match.status[f.status]
          : t.match.status.unknown;
  const started = f.status !== 'scheduled' && f.score.home !== null;
  return (
    <section className="club-band club-wash overflow-hidden rounded-hero border border-line shadow-hero">
      {/* Titre de page pour la navigation par titres : les équipes sont déjà visibles sous forme de liens. */}
      <h1 className="sr-only">{`${f.home.name} – ${f.away.name}`}</h1>
      <p className="truncate px-5 pt-5 pl-7 text-[0.8rem] text-muted sm:px-8 sm:pl-10">
        {f.competition.name}
        {f.competition.round && `, ${f.competition.round}`}
      </p>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-4 py-7 pl-6 sm:gap-6 sm:px-8 sm:py-9 sm:pl-10">
        {[f.home, null, f.away].map((team, i) =>
          team ? (
            <Link
              key={team.id}
              to={`/team/${encodeURIComponent(team.id)}`}
              className="flex min-w-0 flex-col items-center gap-2.5 rounded-xl py-1 text-center transition-opacity hover:opacity-80"
              aria-label={t.team.open(team.name)}
            >
              <ClubLogo src={team.logo} name={team.name} className="size-14 sm:size-18" />
              <p className={clsx('max-w-full text-[0.9rem] leading-snug text-balance sm:text-base', team.id === clubId ? 'font-semibold' : 'text-ink/80')}>
                {team.name}
              </p>
            </Link>
          ) : (
            <div key={`centre-${i}`} className="flex flex-col items-center gap-2">
              {isLive(f.status) ? <LiveIndicator status={f.status} minute={f.minute} /> : <span className="text-xs text-muted">{statusText}</span>}
              <p className="figure text-[3.25rem] whitespace-nowrap sm:text-7xl">
                {started ? (
                  <>
                    {f.score.home}
                    <span className="mx-1.5 text-faint sm:mx-3">–</span>
                    {f.score.away}
                  </>
                ) : (
                  <span className="text-2xl font-normal tracking-normal text-subtle">{t.common.vsShort}</span>
                )}
              </p>
              {f.penalties && <p className="text-xs text-muted">{t.match.penalties(f.penalties.home, f.penalties.away)}</p>}
            </div>
          ),
        )}
      </div>
      <div className="border-t border-line px-5 py-3.5 pl-7 text-center text-[0.8rem] text-muted sm:px-8 sm:pl-10">
        <span className="text-ink">
          <span className="sm:hidden">{`${formatDate(f.kickoff)}, ${formatTime(f.kickoff)}`}</span>
          <span className="hidden sm:inline">{`${formatLongDate(f.kickoff)}, ${formatTime(f.kickoff)}`}</span>
        </span>
        {f.venue?.name && `, ${f.venue.name}`}
        {f.venue?.city && ` (${f.venue.city})`}
      </div>
    </section>
  );
}

/* ---------- Chronologie ---------- */

const EVENT_ICON: Record<MatchEvent['type'], ReactNode> = {
  goal: <CircleDot className="size-4 text-ink" />,
  'penalty-goal': <CircleDot className="size-4 text-ink" />,
  'own-goal': <CircleDot className="size-4 text-muted" />,
  'missed-penalty': <CircleDot className="size-4 text-faint" />,
  yellow: <Square className="size-3.5 fill-yellow-400 text-yellow-400" />,
  'second-yellow': <Square className="size-3.5 fill-loss text-yellow-400" />,
  red: <Square className="size-3.5 fill-loss text-loss" />,
  substitution: <ArrowLeftRight className="size-4 text-muted" />,
};

function describe(e: MatchEvent, t: Messages): { main: string; sub: string | null } {
  const ev = t.match.event;
  const name = e.player?.name ?? ev.unknownPlayer;
  switch (e.type) {
    case 'goal':
      return { main: name, sub: e.related ? ev.assist(e.related.name) : null };
    case 'penalty-goal':
      return { main: name, sub: ev.penalty };
    case 'own-goal':
      return { main: name, sub: ev.ownGoal };
    case 'missed-penalty':
      return { main: name, sub: ev.missedPenalty };
    case 'yellow':
      return { main: name, sub: ev.yellow };
    case 'second-yellow':
      return { main: name, sub: ev.secondYellow };
    case 'red':
      return { main: name, sub: ev.red };
    case 'substitution':
      return { main: ev.on(name), sub: e.related ? ev.off(e.related.name) : null };
  }
}

/** Le type de l'événement n'est montré que par l'icône : un but sans passeur doit aussi se lire au lecteur d'écran. */
const isGoal = (e: MatchEvent) => e.type === 'goal' || e.type === 'penalty-goal';

function Timeline({ f }: { f: FixtureDetail }) {
  const { t } = useI18n();
  if (f.status === 'scheduled') return <EmptyState>{t.match.eventsLater}</EmptyState>;
  if (f.events === null) return <EmptyState>{t.match.eventsUnavailable}</EmptyState>;
  if (f.events.length === 0) return <EmptyState>{t.match.noEvents}</EmptyState>;
  const minute = (e: MatchEvent) => `${e.minute}'${e.extraMinute ? `+${e.extraMinute}` : ''}`;
  return (
    <>
      {/* Téléphones : une seule colonne pour que les noms complets tiennent ; l'écusson indique l'équipe. */}
      <ol className="flex flex-col sm:hidden">
        {f.events.map((e, i) => {
          const team = e.teamId === f.home.id ? f.home : f.away;
          const { main, sub } = describe(e, t);
          return (
            <li key={i} className="flex items-start gap-3 py-2.5">
              <span className="tabular w-10 shrink-0 pt-px text-right text-[0.8rem] text-muted">{minute(e)}</span>
              <span className="grid h-5 w-4 shrink-0 place-items-center" aria-hidden="true">
                {EVENT_ICON[e.type]}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">
                  {isGoal(e) && <span className="sr-only">{t.match.event.goal}, </span>}
                  {main}
                </p>
                {sub && <p className="text-xs text-muted">{sub}</p>}
              </div>
              <ClubLogo src={team.logo} name={team.name} className="size-5" />
            </li>
          );
        })}
      </ol>

      {/* Écrans plus larges : événements à domicile à gauche, à l'extérieur à droite. */}
      <ol className="relative hidden flex-col gap-1 before:absolute before:inset-y-0 before:left-1/2 before:w-px before:bg-line sm:flex">
        {f.events.map((e, i) => {
          const home = e.teamId === f.home.id;
          const { main, sub } = describe(e, t);
          return (
            <li key={i} className="grid grid-cols-[1fr_3rem_1fr] items-center gap-2 py-1.5">
              <div className={clsx('min-w-0 text-right', !home && 'invisible')}>
                {home && (
                  <>
                    <p className="truncate text-sm font-medium">
                      <span className="sr-only">
                        {minute(e)} {isGoal(e) && `${t.match.event.goal}, `}
                        {(home ? f.home : f.away).name}:{' '}
                      </span>
                      {main}
                    </p>
                    {sub && <p className="truncate text-xs text-muted">{sub}</p>}
                  </>
                )}
              </div>
              <div className="relative z-10 mx-auto flex flex-col items-center gap-0.5 rounded-lg bg-card px-1 py-1">
                <span aria-hidden="true">{EVENT_ICON[e.type]}</span>
                <span className="tabular text-xs text-muted" aria-hidden="true">
                  {minute(e)}
                </span>
              </div>
              <div className={clsx('min-w-0', home && 'invisible')}>
                {!home && (
                  <>
                    <p className="truncate text-sm font-medium">
                      <span className="sr-only">
                        {minute(e)} {isGoal(e) && `${t.match.event.goal}, `}
                        {(home ? f.home : f.away).name}:{' '}
                      </span>
                      {main}
                    </p>
                    {sub && <p className="truncate text-xs text-muted">{sub}</p>}
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}

/* ---------- Statistiques ---------- */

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
  const { t } = useI18n();
  if (!s) return <EmptyState>{t.match.statsUnavailable}</EmptyState>;
  return (
    <div className="divide-y divide-line">
      <StatRow label={t.match.stat.possession} pair={s.possession} suffix="%" />
      <StatRow label={t.match.stat.shots} pair={s.shots} />
      <StatRow label={t.match.stat.shotsOnTarget} pair={s.shotsOnTarget} />
      <StatRow label={t.match.stat.corners} pair={s.corners} />
      <StatRow label={t.match.stat.fouls} pair={s.fouls} />
    </div>
  );
}

/* ---------- Compositions ---------- */

function LineupList({ lineup, teamName, highlight }: { lineup: Lineup; teamName: string; highlight: boolean }) {
  const { t } = useI18n();
  return (
    <div>
      <p className="font-semibold">{teamName}</p>
      <p className="mb-3 text-xs text-muted">
        {lineup.formation ?? t.match.formationUnavailable}
        {lineup.coach && `, ${t.match.coach(lineup.coach)}`}
      </p>
      <LineupPitch lineup={lineup} teamName={teamName} highlight={highlight} />
      <ul className="space-y-1.5 text-sm">
        {lineup.startXI.map((p) => (
          <li key={p.id} className="flex gap-3">
            <span className="tabular w-6 shrink-0 text-right text-muted">{p.number ?? ''}</span>
            <span className="truncate">{p.name}</span>
            <span className="ml-auto text-xs text-subtle">{p.position}</span>
          </li>
        ))}
      </ul>
      {lineup.substitutes.length > 0 && (
        <>
          <p className="mt-4 mb-2 text-xs text-muted">{t.match.substitutes}</p>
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

/* ---------- Onglets mobiles ---------- */

type Tab = 'timeline' | 'stats' | 'lineups';
const TAB_IDS: Tab[] = ['timeline', 'stats', 'lineups'];

function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Array<{ id: T; label: string }>;
  onChange: (v: T) => void;
  label: string;
}) {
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
            'min-h-11 truncate rounded-lg px-3 text-sm transition-colors',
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
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>('timeline');
  const [lineupSide, setLineupSide] = useState<'home' | 'away'>('home');
  // Les téléphones affichent une section à la fois ; les grands écrans montrent tout.
  const pane = (id: Tab) => (tab === id ? '' : 'max-lg:hidden');

  const back = (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
      className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted hover:text-ink"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {t.common.back}
    </button>
  );

  if (query.isPending) {
    return (
      <div className="flex flex-col gap-5">
        <div>{back}</div>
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
      <div className="flex flex-col gap-4">
        <div>{back}</div>
        <Card title={t.match.loadError}>
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          <Link to="/" className="text-sm text-accent hover:underline">
            {t.common.backToDashboard}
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
      <div className="flex items-center justify-between gap-3">
        {back}
        <ShareMatchButton fixture={f} favouriteId={club.id} />
      </div>
      <div className="flex flex-col gap-2">
        <MatchHeader f={f} clubId={club.id} />
        <p className="px-1 text-right text-xs text-muted">
          {isLive(f.status) ? t.match.refreshing : t.match.updated} {formatRelative(query.data.meta.fetchedAt)}
        </p>
      </div>
      <div className="lg:hidden">
        <Segmented label={t.match.sections} value={tab} options={TAB_IDS.map((id) => ({ id, label: t.match.tabs[id] }))} onChange={setTab} />
      </div>
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-2">
        <Card title={t.match.timeline} className={pane('timeline')}>
          <Timeline f={f} />
        </Card>
        <Card title={t.match.statistics} className={pane('stats')}>
          {f.status === 'scheduled' ? <EmptyState>{t.match.statsLater}</EmptyState> : <Stats s={f.statistics} />}
        </Card>
      </div>
      <Card title={t.match.lineups} className={pane('lineups')}>
        {home && away ? (
          <>
            <div className="mb-4 sm:hidden">
              <Segmented
                label={t.match.team}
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
                <LineupList lineup={home} teamName={f.home.name} highlight={f.home.id === club.id} />
              </div>
              <div className={lineupSide === 'away' ? '' : 'max-sm:hidden'}>
                <LineupList lineup={away} teamName={f.away.name} highlight={f.away.id === club.id} />
              </div>
            </div>
          </>
        ) : (
          <EmptyState>{f.status === 'scheduled' ? t.match.lineupsLater : t.match.lineupsUnavailable}</EmptyState>
        )}
      </Card>
    </div>
  );
}
