import type { Fixture, TeamRef } from '@shared/domain';
import { isLive } from '@shared/domain';
import clsx from 'clsx';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { ClubLogo } from '@/components/common/ClubLogo';
import { LiveIndicator } from '@/components/common/LiveIndicator';
import { useNow } from '@/hooks/useNow';
import { useI18n } from '@/i18n';
import { countdownTo, formatDate, formatLongDate, formatTime } from '@/utils/format';

interface Props {
  fixture: Fixture | null;
  clubId: string;
}

/** Chaque équipe ouvre sa page, comme dans l'en-tête d'un match. */
function Team({ team, isClub }: { team: TeamRef; isClub: boolean }) {
  const { t } = useI18n();
  return (
    <Link
      to={`/team/${encodeURIComponent(team.id)}`}
      className="flex min-w-0 flex-col items-center gap-2.5 rounded-xl py-1 text-center transition-opacity hover:opacity-80"
      aria-label={t.team.open(team.name)}
    >
      <ClubLogo src={team.logo} name={team.name} className="size-14 sm:size-18" />
      <p className={clsx('max-w-full text-[0.9rem] leading-snug text-balance sm:text-base', isClub ? 'font-semibold' : 'text-ink/80')}>{team.name}</p>
    </Link>
  );
}

function Unit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex min-w-8 flex-col items-center">
      <span className="figure text-[2rem] sm:text-5xl">{String(value).padStart(2, '0')}</span>
      <span className="mt-1.5 text-[0.68rem] text-muted sm:text-xs">{label}</span>
    </div>
  );
}

function Centre({ fixture, now }: { fixture: Fixture; now: number }) {
  const { t } = useI18n();
  if (isLive(fixture.status) || fixture.status === 'finished') {
    return (
      <div className="flex flex-col items-center gap-2">
        {isLive(fixture.status) ? (
          <LiveIndicator status={fixture.status} minute={fixture.minute} />
        ) : (
          <span className="text-xs text-muted">{t.common.fullTime}</span>
        )}
        <p className="figure text-[3.25rem] whitespace-nowrap sm:text-7xl" aria-label={t.hero.score(fixture.score.home ?? 0, fixture.score.away ?? 0)}>
          {fixture.score.home ?? '–'}
          <span className="mx-1.5 text-faint sm:mx-3">–</span>
          {fixture.score.away ?? '–'}
        </p>
        {fixture.penalties && <p className="text-xs text-muted">{t.hero.penalties(fixture.penalties.home, fixture.penalties.away)}</p>}
      </div>
    );
  }
  if (fixture.status === 'postponed' || fixture.status === 'cancelled') {
    return <p className="text-sm font-medium text-muted">{fixture.status === 'postponed' ? t.hero.postponed : t.hero.cancelled}</p>;
  }
  const c = countdownTo(fixture.kickoff, now);
  if (c.done) return <p className="text-sm font-medium text-muted">{t.common.kickOff}</p>;
  return (
    <div className="flex flex-col items-center gap-2">
      <span className="text-xs text-muted">{t.hero.kickoffIn}</span>
      <div className="flex items-start gap-2.5 sm:gap-5" role="timer" aria-label={t.hero.countdown(c.days, c.hours, c.minutes)}>
        {c.days > 0 && <Unit value={c.days} label={t.hero.days(c.days)} />}
        <Unit value={c.hours} label={t.hero.hrs} />
        <Unit value={c.minutes} label={t.hero.min} />
        {c.days === 0 && <Unit value={c.seconds} label={t.hero.sec} />}
      </div>
    </div>
  );
}

export function NextMatchHero({ fixture, clubId }: Props) {
  const now = useNow(1000);
  const { t } = useI18n();

  if (!fixture) {
    return (
      <section className="club-band club-wash overflow-hidden rounded-hero border border-line p-6 pl-8 shadow-hero" aria-label={t.hero.next}>
        <p className="text-lg font-semibold">{t.hero.none}</p>
        <p className="mt-1 max-w-md text-sm text-muted">{t.hero.noneHint}</p>
      </section>
    );
  }

  const isHome = fixture.home.id === clubId;
  const heading = isLive(fixture.status) ? t.hero.live : fixture.status === 'finished' ? t.hero.latest : t.hero.next;
  const when = (long: boolean) => `${long ? formatLongDate(fixture.kickoff) : formatDate(fixture.kickoff)}, ${formatTime(fixture.kickoff)}`;

  return (
    <section className="club-band club-wash overflow-hidden rounded-hero border border-line shadow-hero" aria-labelledby="hero-heading">
      <div className="flex items-start justify-between gap-3 px-5 pt-5 pl-7 sm:px-8 sm:pt-6 sm:pl-10">
        <div className="min-w-0">
          <h2 id="hero-heading" className="text-[0.95rem] font-semibold text-accent">
            {heading}
          </h2>
          <p className="mt-0.5 truncate text-[0.8rem] text-muted">
            {fixture.competition.name}
            {fixture.competition.round && `, ${fixture.competition.round}`}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">{isHome ? t.common.home : t.common.away}</span>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-4 pt-7 pb-7 pl-6 sm:gap-6 sm:px-8 sm:py-10 sm:pl-10">
        <Team team={fixture.home} isClub={isHome} />
        <Centre fixture={fixture} now={now} />
        <Team team={fixture.away} isClub={!isHome} />
      </div>

      <div className="flex items-center gap-3 border-t border-line px-5 py-3.5 pl-7 sm:px-8 sm:pl-10">
        <p className="min-w-0 flex-1 text-[0.8rem] text-muted">
          <span className="block truncate text-ink">
            <span className="sm:hidden">{when(false)}</span>
            <span className="hidden sm:inline">{when(true)}</span>
          </span>
          {/* Certaines sources ne donnent jamais le stade : on omet la ligne plutôt que de répéter « non disponible ». */}
          {fixture.venue?.name && <span className="block truncate">{fixture.venue.name}</span>}
        </p>
        <Link
          to={`/match/${fixture.id}`}
          className="inline-flex h-11 shrink-0 items-center gap-0.5 rounded-full bg-accent pr-3 pl-4 text-sm font-medium text-on-accent transition-opacity hover:opacity-90 active:opacity-80"
        >
          {t.common.details}
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
