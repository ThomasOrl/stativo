import type { Fixture, TeamRef } from '@shared/domain';
import { isLive } from '@shared/domain';
import clsx from 'clsx';
import { CalendarClock, ChevronRight, MapPin } from 'lucide-react';
import { Link } from 'react-router';
import { ClubLogo } from '@/components/common/ClubLogo';
import { LiveIndicator } from '@/components/common/LiveIndicator';
import { useNow } from '@/hooks/useNow';
import { countdownTo, formatDate, formatLongDate, formatTime } from '@/utils/format';

interface Props {
  fixture: Fixture | null;
  clubId: string;
}

function TeamBlock({ team, highlighted, align }: { team: TeamRef; highlighted: boolean; align: 'start' | 'end' }) {
  return (
    <div
      className={clsx(
        'flex min-w-0 flex-col items-center gap-2 sm:flex-1 sm:gap-3',
        align === 'start' ? 'sm:items-start' : 'sm:items-end',
      )}
    >
      <ClubLogo src={team.logo} name={team.name} className="size-14 drop-shadow-lg sm:size-20 lg:size-24" />
      <p
        className={clsx(
          'max-w-full text-center font-display text-base leading-tight font-semibold text-balance sm:text-2xl lg:text-3xl',
          align === 'start' ? 'sm:text-left' : 'sm:text-right',
          highlighted ? 'text-ink' : 'text-ink/80',
        )}
      >
        {team.name}
      </p>
      {highlighted && <span className="h-1 w-6 rounded-full bg-accent sm:w-8" aria-label="Your club" />}
    </div>
  );
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="tabular font-display text-[1.7rem] leading-none font-bold sm:text-5xl lg:text-6xl">{String(value).padStart(2, '0')}</span>
      <span className="mt-1 text-[0.65rem] text-muted sm:mt-1.5 sm:text-xs">{label}</span>
    </div>
  );
}

function Centre({ fixture, now }: { fixture: Fixture; now: number }) {
  if (isLive(fixture.status) || fixture.status === 'finished') {
    return (
      <div className="flex flex-col items-center gap-2 sm:gap-3">
        {isLive(fixture.status) ? (
          <LiveIndicator status={fixture.status} minute={fixture.minute} />
        ) : (
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-sm font-medium text-muted">Full time</span>
        )}
        <p className="tabular font-display text-5xl leading-none font-bold whitespace-nowrap sm:text-7xl lg:text-8xl" aria-label={`Score ${fixture.score.home ?? 0} to ${fixture.score.away ?? 0}`}>
          {fixture.score.home ?? '–'}
          <span className="mx-1 text-muted sm:mx-3">:</span>
          {fixture.score.away ?? '–'}
        </p>
        {fixture.penalties && (
          <p className="text-sm text-muted">
            {fixture.penalties.home}–{fixture.penalties.away} on penalties
          </p>
        )}
      </div>
    );
  }

  if (fixture.status === 'postponed' || fixture.status === 'cancelled') {
    return <p className="rounded-full bg-white/10 px-3 py-1.5 font-medium capitalize text-muted">{fixture.status}</p>;
  }

  const c = countdownTo(fixture.kickoff, now);
  if (c.done) {
    return <p className="font-display text-3xl font-semibold text-muted">Kick-off</p>;
  }
  return (
    <div className="flex flex-col items-center gap-2">
      <span className="text-xs text-muted sm:text-sm">Kick-off in</span>
      <div className="flex items-start gap-2 sm:gap-4" role="timer" aria-label={`${c.days} days ${c.hours} hours ${c.minutes} minutes until kick-off`}>
        {c.days > 0 && <CountdownUnit value={c.days} label={c.days === 1 ? 'day' : 'days'} />}
        <CountdownUnit value={c.hours} label="hours" />
        <CountdownUnit value={c.minutes} label="min" />
        {c.days === 0 && <CountdownUnit value={c.seconds} label="sec" />}
      </div>
    </div>
  );
}

export function NextMatchHero({ fixture, clubId }: Props) {
  const now = useNow(1000);

  if (!fixture) {
    return (
      <section className="club-sash flex min-h-64 flex-col justify-center rounded-hero border border-line p-6 sm:p-8" aria-label="Next match">
        <p className="font-display text-3xl font-semibold">No upcoming match scheduled</p>
        <p className="mt-2 max-w-md text-muted">The provider has no future fixture for this season yet. New fixtures appear here as soon as they are published.</p>
      </section>
    );
  }

  const isHome = fixture.home.id === clubId;
  const heading = isLive(fixture.status) ? 'Live now' : fixture.status === 'finished' ? 'Latest result' : 'Next match';

  return (
    <section className="club-sash relative overflow-hidden rounded-hero border border-line" aria-labelledby="hero-heading">
      <div className="flex flex-col gap-1.5 px-5 pt-5 sm:px-8 sm:pt-7">
        <div className="flex items-center justify-between gap-3">
          <h2 id="hero-heading" className="text-sm font-semibold text-accent">
            {heading}
          </h2>
          <span className="rounded-full border border-white/15 bg-bg/40 px-2.5 py-0.5 text-xs font-medium">{isHome ? 'Home' : 'Away'}</span>
        </div>
        <span className="flex min-w-0 items-center gap-2 text-sm text-muted">
          {fixture.competition.logo && <img src={fixture.competition.logo} alt="" className="size-5" />}
          <span className="truncate">
            {fixture.competition.name}
            {fixture.competition.round && <span className="text-faint">, {fixture.competition.round}</span>}
          </span>
        </span>
      </div>

      {/* Phones keep the score between the crests so the whole match reads at a glance. */}
      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2 px-3 pt-5 pb-6 sm:flex sm:items-center sm:gap-4 sm:px-8 sm:py-10">
        <TeamBlock team={fixture.home} highlighted={isHome} align="start" />
        <div className="flex justify-center self-center sm:shrink-0 sm:px-2">
          <Centre fixture={fixture} now={now} />
        </div>
        <TeamBlock team={fixture.away} highlighted={!isHome} align="end" />
      </div>

      <div className="flex flex-col gap-2.5 border-t border-white/10 bg-bg/30 px-5 py-4 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5 sm:px-8">
        <span className="flex items-center gap-2 text-ink/90">
          <CalendarClock className="size-4 text-muted" aria-hidden="true" />
          <span className="sm:hidden">{`${formatDate(fixture.kickoff)}, ${formatTime(fixture.kickoff)}`}</span>
          <span className="hidden sm:inline">{`${formatLongDate(fixture.kickoff)}, ${formatTime(fixture.kickoff)}`}</span>
        </span>
        <span className="flex items-center gap-2 text-ink/90">
          <MapPin className="size-4 text-muted" aria-hidden="true" />
          {fixture.venue?.name ?? <span className="text-faint">Venue not available</span>}
        </span>
        <Link
          to={`/match/${fixture.id}`}
          className="mt-1 inline-flex min-h-11 items-center justify-center gap-1 rounded-full bg-accent px-4 py-2 font-semibold text-on-accent hover:brightness-110 active:brightness-95 sm:mt-0 sm:ml-auto sm:min-h-0"
        >
          Match details
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
