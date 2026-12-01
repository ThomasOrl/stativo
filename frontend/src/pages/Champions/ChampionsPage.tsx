import type { Fixture, TeamRef } from '@shared/domain';
import { isLive } from '@shared/domain';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Card } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { LiveIndicator } from '@/components/common/LiveIndicator';
import { EmptyState, ErrorState, Skeleton } from '@/components/common/States';
import { Page } from '@/components/layout/Page';
import { SegmentedButtons } from '@/components/common/SegmentedButtons';
import { useClubStandings } from '@/components/standings/Standings';
import { TopScorers } from '@/components/standings/TopScorers';
import { useSelectedClub } from '@/context/ClubContext';
import { useCompetitionFixtures, useProviderInfo } from '@/hooks/useFootballData';
import { useNow } from '@/hooks/useNow';
import { useCurrentSeason } from '@/hooks/useSeason';
import { useI18n } from '@/i18n';
import { dayKeyOf } from '@/services/calendarService';
import { dayDate, fixturesByDay, initialDay, isDayKey, matchDays, neighbours } from '@/services/cupService';
import { formatTime } from '@/utils/format';

const longDay = (key: string, locale: string) => new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(dayDate(key));
const shortDay = (key: string, locale: string) => new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' }).format(dayDate(key));

/* ---------- Une rencontre ---------- */

function Side({ team, align, isClub }: { team: TeamRef; align: 'left' | 'right'; isClub: boolean }) {
  return (
    <span className={clsx('flex min-w-0 flex-1 items-center gap-2.5', align === 'right' && 'flex-row-reverse text-right')}>
      <ClubLogo src={team.logo} name={team.name} className="size-7" />
      <span className={clsx('min-w-0 text-[0.9rem] leading-snug text-balance', isClub ? 'font-semibold text-ink' : 'text-ink/85')}>{team.name}</span>
    </span>
  );
}

function Centre({ fixture }: { fixture: Fixture }) {
  const { t } = useI18n();
  const { status, score } = fixture;
  const scoreline = (
    <span className="figure text-[1.4rem] whitespace-nowrap">
      {score.home ?? '–'}
      <span className="mx-1 text-faint">–</span>
      {score.away ?? '–'}
    </span>
  );
  if (isLive(status)) {
    return (
      <>
        {scoreline}
        <LiveIndicator status={status} minute={fixture.minute} />
      </>
    );
  }
  if (status === 'finished') {
    return (
      <>
        {scoreline}
        <span className="text-[0.7rem] text-muted">
          {fixture.penalties ? t.hero.penalties(fixture.penalties.home, fixture.penalties.away) : t.common.fullTime}
        </span>
      </>
    );
  }
  if (status === 'postponed' || status === 'cancelled') {
    return <span className="text-[0.8rem] text-muted">{status === 'postponed' ? t.hero.postponed : t.hero.cancelled}</span>;
  }
  return <span className="text-[1.05rem] tabular">{formatTime(fixture.kickoff)}</span>;
}

/** Domicile à gauche, extérieur à droite, le score ou l'heure au centre : lu comme un tableau d'affichage, sans parti pris. */
function MatchLine({ fixture, clubId }: { fixture: Fixture; clubId: string }) {
  const { t } = useI18n();
  const mine = fixture.home.id === clubId || fixture.away.id === clubId;
  return (
    <li className={clsx('relative', mine && 'bg-accent/8')}>
      {mine && <span className="absolute inset-y-0 left-0 w-[3px] bg-accent" aria-hidden="true" />}
      <Link
        to={`/match/${fixture.id}`}
        className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-card-hi active:bg-card-hi sm:px-5"
        aria-label={`${t.cup.match(fixture.home.name, fixture.away.name)}${mine ? `, ${t.cup.yourClub}` : ''}`}
      >
        <Side team={fixture.home} align="right" isClub={fixture.home.id === clubId} />
        <span className="flex w-18 shrink-0 flex-col items-center gap-0.5 text-center">
          <Centre fixture={fixture} />
        </span>
        <Side team={fixture.away} align="left" isClub={fixture.away.id === clubId} />
      </Link>
    </li>
  );
}

/* ---------- Navigation entre journées ---------- */

function DayNavigator({ day, days, onSelect, todayKey }: { day: string; days: string[]; onSelect: (d: string) => void; todayKey: string }) {
  const { t } = useI18n();
  const { previous, next } = neighbours(days, day);
  const arrow =
    'grid size-11 shrink-0 place-items-center rounded-full text-ink transition-colors hover:bg-card-hi disabled:text-faint/50 disabled:hover:bg-transparent';
  return (
    <div className="flex items-center gap-2 rounded-card border border-line bg-card p-1.5">
      <button type="button" className={arrow} onClick={() => previous && onSelect(previous)} disabled={!previous} aria-label={t.cup.previous}>
        <ChevronLeft className="size-5" aria-hidden="true" />
      </button>
      {/* Le jour affiché est le titre du bloc des matchs (navigation par titres au lecteur d'écran). */}
      <div className="min-w-0 flex-1 text-center" aria-live="polite">
        <h2 className="truncate text-[1.05rem] font-semibold first-letter:uppercase">{longDay(day, t.locale)}</h2>
        {day === todayKey && <p className="text-[0.75rem] font-medium text-accent">{t.cup.today}</p>}
      </div>
      <button type="button" className={arrow} onClick={() => next && onSelect(next)} disabled={!next} aria-label={t.cup.next}>
        <ChevronRight className="size-5" aria-hidden="true" />
      </button>
    </div>
  );
}

/** Sur desktop, toutes les journées connues dans la colonne de droite (même état d'URL que les flèches). */
function DayList({
  days,
  byDay,
  day,
  onSelect,
  todayKey,
}: {
  days: string[];
  byDay: Map<string, Fixture[]>;
  day: string;
  onSelect: (d: string) => void;
  todayKey: string;
}) {
  const { t } = useI18n();
  return (
    <Card title={t.cup.days} flush>
      <ul className="divide-y divide-line">
        {days.map((d) => {
          const active = d === day;
          const count = byDay.get(d)?.length ?? 0;
          return (
            <li key={d}>
              <button
                type="button"
                onClick={() => onSelect(d)}
                aria-pressed={active}
                className={clsx(
                  'flex min-h-11 w-full items-center gap-3 px-4 py-2 text-left text-sm transition-colors sm:px-5',
                  active ? 'bg-accent/8' : 'hover:bg-card-hi',
                )}
              >
                <span className={clsx('min-w-0 flex-1 first-letter:uppercase', active ? 'font-medium text-ink' : d < todayKey ? 'text-muted' : 'text-ink')}>
                  {shortDay(d, t.locale)}
                  {d === todayKey && <span className="ml-2 text-[0.75rem] font-medium text-accent">{t.cup.today}</span>}
                </span>
                <span className="shrink-0 text-[0.75rem] text-muted tabular">{t.cup.count(count)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

type CupView = 'matches' | 'table' | 'scorers';

/* ---------- Page ---------- */

function ChampionsSkeleton() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label={t.cup.loading}>
      <Skeleton className="h-16 rounded-card" />
      <Skeleton className="h-[28rem] rounded-card" />
    </div>
  );
}

/**
 * La compétition vedette de la source (la Ligue des champions chez SportScore), pour tous les clubs :
 * les matchs du jour (?d=) ou le classement (?v=table). Le club favori ne filtre rien, il est seulement mis en avant.
 */
export function ChampionsPage() {
  const club = useSelectedClub();
  const season = useCurrentSeason();
  const { t } = useI18n();
  const now = useNow(60_000);
  const [params, setParams] = useSearchParams();
  const { data: provider, isPending: providerPending } = useProviderInfo();
  const featured = provider?.featuredCompetition ?? null;
  const query = useCompetitionFixtures(featured?.id, season);
  const fixtures = query.data?.data;

  const byDay = useMemo(() => fixturesByDay(fixtures ?? []), [fixtures]);
  const days = useMemo(() => matchDays(fixtures ?? []), [fixtures]);
  const todayKey = dayKeyOf(new Date(now));
  const requested = params.get('d');
  const fallback = initialDay(days, todayKey);
  const day = isDayKey(requested) ? requested : fallback;
  // Le jour par défaut n'est pas aujourd'hui : on dit pourquoi plutôt que de changer de date en silence.
  const notice =
    !isDayKey(requested) && fallback && fallback !== todayKey ? (fallback > todayKey ? t.cup.nextDay : t.cup.lastDay)(longDay(fallback, t.locale)) : null;
  const select = (d: string) => setParams({ d }, { replace: true });
  const requestedView = params.get('v');
  const view: CupView = requestedView === 'table' || requestedView === 'scorers' ? requestedView : 'matches';
  // Le jour choisi est gardé quand on passe au classement, pour le retrouver au retour.
  const changeView = (v: CupView) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (v === 'matches') next.delete('v');
        else next.set('v', v);
        return next;
      },
      { replace: true },
    );
  const featuredRef = featured ? { id: featured.id, name: featured.name, logo: fixtures?.[0]?.competition.logo ?? null } : undefined;
  const standings = useClubStandings(featuredRef, season, club);

  const logo = fixtures?.[0]?.competition.logo ?? null;
  const subtitle = featured ? (
    <span className="inline-flex items-center gap-2">
      {logo && <ClubLogo kind="competition" src={logo} name={featured.name} className="size-4" />}
      {view === 'table' ? t.cup.tableSubtitle : view === 'scorers' ? t.cup.scorersSubtitle : t.cup.subtitle}
    </span>
  ) : null;

  let body: ReactNode;
  if (featuredRef && view !== 'matches') {
    // Même disposition que l'onglet Classement : le tableau (ou les buteurs) à gauche, la position du club à droite
    // à partir de xl. Sur téléphone, la vue Buteurs ne montre que les buteurs.
    body = (
      <div className="flex flex-col gap-7 xl:grid xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] xl:items-start xl:gap-x-6">
        <div className="order-2 flex flex-col gap-7 xl:order-none">
          {view === 'scorers' ? <TopScorers competition={featuredRef} season={season} clubId={club.id} /> : standings.main}
        </div>
        {standings.position && (
          <div className={clsx('order-1 xl:sticky xl:top-28 xl:order-none', view === 'scorers' && 'max-xl:hidden')}>{standings.position}</div>
        )}
      </div>
    );
  } else if (providerPending || (featured && query.isPending)) {
    body = <ChampionsSkeleton />;
  } else if (!featured) {
    body = (
      <Card>
        <EmptyState>{t.cup.unavailable}</EmptyState>
      </Card>
    );
  } else if (query.isError) {
    body = (
      <Card title={t.cup.loadError}>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Card>
    );
  } else if (!day) {
    body = (
      <Card>
        <EmptyState>{t.cup.noMatch}</EmptyState>
      </Card>
    );
  } else {
    const list = byDay.get(day) ?? [];
    body = (
      <div className="flex flex-col gap-6 xl:grid xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] xl:items-start xl:gap-x-6">
        {/* Le décalage aligne le haut du sélecteur sur la liste des journées, dont le titre est au-dessus de la carte. */}
        <section className="flex flex-col gap-4 xl:pt-9" aria-label={longDay(day, t.locale)}>
          <DayNavigator day={day} days={days} onSelect={select} todayKey={todayKey} />
          {notice && <p className="px-1 text-sm text-muted">{notice}</p>}
          <Card flush>
            {list.length === 0 ? (
              <div className="px-4 py-3 sm:px-5">
                <EmptyState>{t.cup.noMatch}</EmptyState>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {list.map((f) => (
                  <MatchLine key={f.id} fixture={f} clubId={club.id} />
                ))}
              </ul>
            )}
          </Card>
          {provider?.coverage.fullSeason === false && <p className="px-1 text-[0.75rem] text-subtle">{t.cup.coverage}</p>}
        </section>
        <div className="hidden xl:block">
          <DayList days={days} byDay={byDay} day={day} onSelect={select} todayKey={todayKey} />
        </div>
      </div>
    );
  }

  return (
    <Page title={t.cup.title} subtitle={subtitle}>
      {featured && (
        <SegmentedButtons
          label={t.cup.viewLabel}
          value={view}
          onChange={changeView}
          options={(['matches', 'table', 'scorers'] as const).map((id) => ({ id, label: t.cup.views[id] }))}
          className="sm:max-w-md"
        />
      )}
      {body}
    </Page>
  );
}
