import type { Fixture, TeamRef } from '@shared/domain';
import { isLive } from '@shared/domain';
import clsx from 'clsx';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { ClubLogo } from '@/components/common/ClubLogo';
import { LiveIndicator } from '@/components/common/LiveIndicator';
import { useNow } from '@/hooks/useNow';
import { countdownTo, formatDate, formatLongDate, formatTime } from '@/utils/format';

interface Props {
  fixture: Fixture | null;
  clubId: string;
}

function Team({ team, isClub }: { team: TeamRef; isClub: boolean }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2.5 text-center">
      <ClubLogo src={team.logo} name={team.name} className="size-14 sm:size-18" />
      <p className={clsx('max-w-full text-[0.9rem] leading-snug text-balance sm:text-base', isClub ? 'font-semibold' : 'text-ink/80')}>{team.name}</p>
    </div>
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
  if (isLive(fixture.status) || fixture.status === 'finished') {
    return (
      <div className="flex flex-col items-center gap-2">
        {isLive(fixture.status) ? <LiveIndicator status={fixture.status} minute={fixture.minute} /> : <span className="text-xs text-muted">Full time</span>}
        <p className="figure text-[3.25rem] whitespace-nowrap sm:text-7xl" aria-label={`Score ${fixture.score.home ?? 0} to ${fixture.score.away ?? 0}`}>
          {fixture.score.home ?? '–'}
          <span className="mx-1.5 text-faint sm:mx-3">–</span>
          {fixture.score.away ?? '–'}
        </p>
        {fixture.penalties && (
          <p className="text-xs text-muted">
            {fixture.penalties.home}–{fixture.penalties.away} on penalties
          </p>
        )}
      </div>
    );
  }
  if (fixture.status === 'postponed' || fixture.status === 'cancelled') {
    return <p className="text-sm font-medium text-muted capitalize">{fixture.status}</p>;
  }
  const c = countdownTo(fixture.kickoff, now);
  if (c.done) return <p className="text-sm font-medium text-muted">Kick-off</p>;
  return (
    <div className="flex flex-col items-center gap-2">
      <span className="text-xs text-muted">Kick-off in</span>
      <div className="flex items-start gap-2.5 sm:gap-5" role="timer" aria-label={`${c.days} days ${c.hours} hours ${c.minutes} minutes until kick-off`}>
        {c.days > 0 && <Unit value={c.days} label={c.days === 1 ? 'day' : 'days'} />}
        <Unit value={c.hours} label="hrs" />
        <Unit value={c.minutes} label="min" />
        {c.days === 0 && <Unit value={c.seconds} label="sec" />}
      </div>
    </div>
  );
}

export function NextMatchHero({ fixture, clubId }: Props) {
  const now = useNow(1000);

  if (!fixture) {
    return (
      <section className="club-band overflow-hidden rounded-hero border border-line bg-card p-6 pl-8 shadow-hero" aria-label="Next match">
        <p className="text-lg font-semibold">No upcoming match scheduled</p>
        <p className="mt-1 max-w-md text-sm text-muted">New fixtures appear here as soon as they are published.</p>
      </section>
    );
  }

  const isHome = fixture.home.id === clubId;
  const heading = isLive(fixture.status) ? 'Live now' : fixture.status === 'finished' ? 'Latest result' : 'Next match';
  const when = (long: boolean) => `${long ? formatLongDate(fixture.kickoff) : formatDate(fixture.kickoff)}, ${formatTime(fixture.kickoff)}`;

  return (
    <section className="club-band overflow-hidden rounded-hero border border-line bg-card shadow-hero" aria-labelledby="hero-heading">
      <div className="flex items-start justify-between gap-3 px-5 pt-5 pl-7 sm:px-8 sm:pt-6 sm:pl-10">
        <div className="min-w-0">
          <h2 id="hero-heading" className="text-[0.95rem] font-semibold">
            {heading}
          </h2>
          <p className="mt-0.5 truncate text-[0.8rem] text-muted">
            {fixture.competition.name}
            {fixture.competition.round && `, ${fixture.competition.round}`}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">{isHome ? 'Home' : 'Away'}</span>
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
          {/* Some sources never provide venues: omit the line rather than repeat "not available". */}
          {fixture.venue?.name && <span className="block truncate">{fixture.venue.name}</span>}
        </p>
        <Link
          to={`/match/${fixture.id}`}
          className="inline-flex h-10 shrink-0 items-center gap-0.5 rounded-full bg-ink pr-3 pl-4 text-sm font-medium text-bg transition-opacity hover:opacity-85 active:opacity-75"
        >
          Details
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
