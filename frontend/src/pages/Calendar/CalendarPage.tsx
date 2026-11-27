import type { CompetitionRef, Fixture } from '@shared/domain';
import { isLive } from '@shared/domain';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Card } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { LiveIndicator } from '@/components/common/LiveIndicator';
import { EmptyState, ErrorState, Skeleton } from '@/components/common/States';
import { useSelectedClub } from '@/context/ClubContext';
import { useClubFixtures } from '@/hooks/useFootballData';
import { useNow } from '@/hooks/useNow';
import { useCurrentSeason } from '@/hooks/useSeason';
import { useI18n } from '@/i18n';
import { dayKeyOf, fixturesByDay, fixturesInMonth, initialMonth, isMonthKey, monthGrid, monthRange, monthStart, shiftMonth } from '@/services/calendarService';
import { fromClubPerspective } from '@/services/statisticsService';
import { formatDate, formatMonth, formatTime, weekdayNames } from '@/utils/format';

const opponentOf = (f: Fixture, clubId: string) => (f.home.id === clubId ? f.away : f.home);

/* ---------- Filtre par compétition ---------- */

function CompetitionFilter({ list, selected, onSelect }: { list: CompetitionRef[]; selected: string | null; onSelect: (id: string | null) => void }) {
  const { t } = useI18n();
  const pill = (active: boolean) =>
    clsx(
      'flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm transition-colors',
      active ? 'bg-ink font-medium text-bg' : 'border border-line bg-card text-muted hover:text-ink',
    );
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label={t.calendar.filter}>
      <div className="flex w-max gap-2">
        <button type="button" className={pill(selected === null)} aria-pressed={selected === null} onClick={() => onSelect(null)}>
          {t.calendar.all}
        </button>
        {list.map((c) => (
          <button key={c.id} type="button" className={pill(selected === c.id)} aria-pressed={selected === c.id} onClick={() => onSelect(c.id)}>
            <ClubLogo src={c.logo} name={c.name} className="size-5" />
            {c.name}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Grille du mois ---------- */

interface MonthProps {
  month: string;
  fixtures: Fixture[];
  clubId: string;
  canPrev: boolean;
  canNext: boolean;
  onShift: (delta: number) => void;
  todayKey: string;
}

function MonthGrid({ month, fixtures, clubId, canPrev, canNext, onShift, todayKey }: MonthProps) {
  const { t } = useI18n();
  const byDay = useMemo(() => fixturesByDay(fixtures), [fixtures]);
  const weeks = monthGrid(month);
  const names = weekdayNames('short');
  const longNames = weekdayNames('long');
  const arrow = 'grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-card-hi disabled:text-faint/50 disabled:hover:bg-transparent';

  return (
    <section className="overflow-hidden rounded-card border border-line bg-card" aria-labelledby="month-heading">
      <header className="flex items-center justify-between px-2 pt-2">
        <button type="button" className={arrow} onClick={() => onShift(-1)} disabled={!canPrev} aria-label={t.calendar.previous}>
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        <h2 id="month-heading" className="text-[1.05rem] font-semibold" aria-live="polite">
          {formatMonth(monthStart(month))}
        </h2>
        <button type="button" className={arrow} onClick={() => onShift(1)} disabled={!canNext} aria-label={t.calendar.next}>
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </header>

      <table className="mt-1 w-full table-fixed border-collapse">
        <thead>
          <tr>
            {names.map((n, i) => (
              <th key={i} scope="col" className="pb-1 text-[0.7rem] font-normal text-muted">
                <abbr title={longNames[i]} className="no-underline">
                  {n}
                </abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]!.key}>
              {week.map((d) => {
                const matches = d.inMonth ? (byDay.get(d.key) ?? []) : [];
                const first = matches[0];
                const isToday = d.key === todayKey;
                const isPast = d.key < todayKey;
                const number = (
                  <span
                    className={clsx(
                      'grid size-6 place-items-center rounded-full text-[0.75rem] tabular',
                      isToday ? 'bg-accent font-semibold text-on-accent' : !d.inMonth ? 'text-faint/40' : isPast ? 'text-muted' : 'text-ink',
                    )}
                  >
                    {d.day}
                  </span>
                );
                return (
                  <td key={d.key} className="p-0.5 align-top">
                    {first ? (
                      <Link
                        to={`/match/${first.id}`}
                        className="flex h-14 flex-col items-center gap-0.5 rounded-xl bg-card-hi/60 pt-1 transition-colors hover:bg-card-hi active:bg-card-hi"
                        aria-label={t.calendar.dayMatch(
                          opponentOf(first, clubId).name,
                          formatDate(first.kickoff, { weekday: 'long', day: 'numeric', month: 'long' }),
                        )}
                      >
                        {number}
                        <span className="relative">
                          <ClubLogo src={opponentOf(first, clubId).logo} name={opponentOf(first, clubId).name} className="size-6" />
                          {isLive(first.status) && (
                            <span className="live-dot absolute -top-0.5 -right-0.5 size-2 rounded-full bg-live ring-2 ring-card" aria-hidden="true" />
                          )}
                        </span>
                      </Link>
                    ) : (
                      <div className="flex h-14 flex-col items-center pt-1" aria-current={isToday ? 'date' : undefined}>
                        {number}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="h-2" />
    </section>
  );
}

/* ---------- Liste des matchs ---------- */

function MatchRow({ fixture, clubId }: { fixture: Fixture; clubId: string }) {
  const { t } = useI18n();
  const isHome = fixture.home.id === clubId;
  const opponent = opponentOf(fixture, clubId);
  const p = fromClubPerspective(fixture, clubId);
  const live = isLive(fixture.status);

  let right;
  if (live) {
    right = (
      <>
        <LiveIndicator status={fixture.status} minute={fixture.minute} />
        {p && <p className="figure mt-1 text-xl">{`${p.goalsFor}–${p.goalsAgainst}`}</p>}
      </>
    );
  } else if (fixture.status === 'finished' && p) {
    right = (
      <>
        <p className="figure text-xl" aria-label={`${t.result[p.result]}, ${p.goalsFor}–${p.goalsAgainst}`}>
          {p.goalsFor}–{p.goalsAgainst}
        </p>
        <p className={clsx('mt-1 text-[0.7rem]', p.result === 'W' ? 'font-medium text-ink' : 'text-muted')}>{t.result[p.result]}</p>
      </>
    );
  } else if (fixture.status === 'postponed' || fixture.status === 'cancelled') {
    right = <p className="text-[0.8rem] text-muted">{fixture.status === 'postponed' ? t.hero.postponed : t.hero.cancelled}</p>;
  } else {
    right = <p className="text-[0.95rem] tabular">{formatTime(fixture.kickoff)}</p>;
  }

  return (
    <li>
      <Link to={`/match/${fixture.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-card-hi active:bg-card-hi sm:px-5">
        <div className="w-9 shrink-0 text-center">
          <p className="figure text-[1.35rem]">{formatDate(fixture.kickoff, { day: 'numeric' })}</p>
          <p className="mt-0.5 text-[0.7rem] text-muted">{formatDate(fixture.kickoff, { weekday: 'short' })}</p>
        </div>
        <ClubLogo src={opponent.logo} name={opponent.name} className="size-8" />
        <div className="min-w-0 flex-1">
          <p className="text-[0.95rem] leading-snug">
            <span className="text-muted">{isHome ? t.common.vs : t.common.at} </span>
            <span className="font-medium">{opponent.name}</span>
          </p>
          <p className="mt-0.5 flex min-w-0 items-start gap-1.5 text-[0.8rem] leading-snug text-muted">
            <ClubLogo src={fixture.competition.logo} name={fixture.competition.name} className="mt-px size-3.5" />
            <span>{fixture.competition.name}</span>
          </p>
        </div>
        <div className="shrink-0 text-right">{right}</div>
        <ChevronRight className="size-4 shrink-0 text-faint" aria-hidden="true" />
      </Link>
    </li>
  );
}

/* ---------- Page ---------- */

function CalendarSkeleton() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label={t.calendar.loading}>
      <Skeleton className="h-11 w-64 rounded-full" />
      <Skeleton className="h-[25rem] rounded-card" />
      <Skeleton className="h-48 rounded-card" />
    </div>
  );
}

export function CalendarPage() {
  const club = useSelectedClub();
  const season = useCurrentSeason();
  const { t } = useI18n();
  const now = useNow(60_000);
  const [params, setParams] = useSearchParams();
  const fixturesQuery = useClubFixtures(club.id, season);
  const all = fixturesQuery.data?.data;

  const competitions = useMemo(() => {
    const map = new Map<string, CompetitionRef>();
    for (const f of all ?? []) if (!map.has(f.competition.id)) map.set(f.competition.id, f.competition);
    return [...map.values()];
  }, [all]);

  const compParam = params.get('c');
  const competition = competitions.some((c) => c.id === compParam) ? compParam : null;
  const fixtures = useMemo(() => (all ?? []).filter((f) => !competition || f.competition.id === competition), [all, competition]);
  // Les bornes de mois suivent toujours l'ensemble des matchs : changer de filtre ne bloque jamais la navigation.
  const range = useMemo(() => monthRange(all ?? []), [all]);
  const monthParam = params.get('m');
  const month = isMonthKey(monthParam) ? monthParam : initialMonth(all ?? [], now);

  const update = (next: { m?: string; c?: string | null }) => {
    const p = new URLSearchParams(params);
    if (next.m !== undefined) p.set('m', next.m);
    if (next.c !== undefined) {
      if (next.c) p.set('c', next.c);
      else p.delete('c');
    }
    setParams(p, { replace: true });
  };

  const header = (
    <header className="px-1">
      <h1 className="text-[1.75rem] font-semibold tracking-[-0.02em]">{t.nav.calendar}</h1>
      {all && all.length > 0 && (
        <p className="mt-0.5 text-[0.95rem] text-muted">
          {t.calendar.range(
            formatDate(
              all.reduce((a, f) => (f.kickoff < a ? f.kickoff : a), all[0]!.kickoff),
              { day: 'numeric', month: 'short' },
            ),
            formatDate(
              all.reduce((a, f) => (f.kickoff > a ? f.kickoff : a), all[0]!.kickoff),
              { day: 'numeric', month: 'short' },
            ),
          )}
        </p>
      )}
    </header>
  );

  let body;
  if (fixturesQuery.isPending) {
    body = <CalendarSkeleton />;
  } else if (fixturesQuery.isError) {
    body = (
      <Card title={t.calendar.loadError}>
        <ErrorState error={fixturesQuery.error} onRetry={() => void fixturesQuery.refetch()} />
      </Card>
    );
  } else if (!all || all.length === 0) {
    body = (
      <Card>
        <EmptyState>{t.calendar.noFixtures}</EmptyState>
      </Card>
    );
  } else {
    const inMonth = fixturesInMonth(fixtures, month);
    const monthName = formatMonth(monthStart(month));
    body = (
      <>
        {competitions.length > 1 && <CompetitionFilter list={competitions} selected={competition} onSelect={(c) => update({ c })} />}
        <MonthGrid
          month={month}
          fixtures={fixtures}
          clubId={club.id}
          canPrev={!!range && month > range.first}
          canNext={!!range && month < range.last}
          onShift={(delta) => update({ m: shiftMonth(month, delta) })}
          todayKey={dayKeyOf(new Date(now))}
        />
        <Card title={t.calendar.matchesOf(monthName)} flush>
          {inMonth.length === 0 ? (
            <div className="px-4 py-3 sm:px-5">
              <EmptyState>{competition ? t.calendar.noMatchFilter : t.calendar.noMatch}</EmptyState>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {inMonth.map((f) => (
                <MatchRow key={f.id} fixture={f} clubId={club.id} />
              ))}
            </ul>
          )}
        </Card>
      </>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {header}
      {body}
    </div>
  );
}
