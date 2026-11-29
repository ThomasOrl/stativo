import type { CompetitionRef, Fixture } from '@shared/domain';
import { isLive } from '@shared/domain';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Card } from '@/components/common/Card';
import { MatchRow } from '@/components/matches/MatchRow';
import { ClubLogo } from '@/components/common/ClubLogo';
import { EmptyState, ErrorState, Skeleton } from '@/components/common/States';
import { Page } from '@/components/layout/Page';
import { useSelectedClub } from '@/context/ClubContext';
import { useClubFixtures } from '@/hooks/useFootballData';
import { useNow } from '@/hooks/useNow';
import { useCurrentSeason } from '@/hooks/useSeason';
import { useI18n } from '@/i18n';
import { dayKeyOf, fixturesByDay, fixturesInMonth, initialMonth, isMonthKey, monthGrid, monthRange, monthStart, shiftMonth } from '@/services/calendarService';
import { formatDate, formatMonth, weekdayNames } from '@/utils/format';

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
            <ClubLogo kind="competition" src={c.logo} name={c.name} className="size-5" />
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
                        className="flex h-14 flex-col items-center gap-0.5 rounded-xl bg-card-hi/60 pt-1 transition-colors hover:bg-card-hi active:bg-card-hi xl:h-18 xl:gap-1.5"
                        aria-label={t.calendar.dayMatch(
                          opponentOf(first, clubId).name,
                          formatDate(first.kickoff, { weekday: 'long', day: 'numeric', month: 'long' }),
                        )}
                      >
                        {number}
                        <span className="relative">
                          <ClubLogo src={opponentOf(first, clubId).logo} name={opponentOf(first, clubId).name} className="size-6 xl:size-8" />
                          {isLive(first.status) && (
                            <span className="live-dot absolute -top-0.5 -right-0.5 size-2 rounded-full bg-live ring-2 ring-card" aria-hidden="true" />
                          )}
                        </span>
                      </Link>
                    ) : (
                      <div className="flex h-14 flex-col items-center pt-1 xl:h-18" aria-current={isToday ? 'date' : undefined}>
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

  const subtitle =
    all && all.length > 0
      ? t.calendar.range(
          formatDate(
            all.reduce((a, f) => (f.kickoff < a ? f.kickoff : a), all[0]!.kickoff),
            { day: 'numeric', month: 'short' },
          ),
          formatDate(
            all.reduce((a, f) => (f.kickoff > a ? f.kickoff : a), all[0]!.kickoff),
            { day: 'numeric', month: 'short' },
          ),
        )
      : null;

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
        {/* À partir de xl, la grille à gauche et la liste du mois à droite ; le décalage aligne le haut de
            la grille sur la liste, dont le titre est posé au-dessus de la carte. */}
        <div className="flex flex-col gap-6 xl:grid xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] xl:items-start xl:gap-x-6">
          <div className="xl:pt-9">
            <MonthGrid
              month={month}
              fixtures={fixtures}
              clubId={club.id}
              canPrev={!!range && month > range.first}
              canNext={!!range && month < range.last}
              onShift={(delta) => update({ m: shiftMonth(month, delta) })}
              todayKey={dayKeyOf(new Date(now))}
            />
          </div>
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
        </div>
      </>
    );
  }

  return (
    <Page title={t.nav.calendar} subtitle={subtitle}>
      {body}
    </Page>
  );
}
