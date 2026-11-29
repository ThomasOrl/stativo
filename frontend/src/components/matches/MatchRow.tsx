import type { Fixture } from '@shared/domain';
import { isLive } from '@shared/domain';
import clsx from 'clsx';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { ClubLogo } from '@/components/common/ClubLogo';
import { LiveIndicator } from '@/components/common/LiveIndicator';
import { useI18n } from '@/i18n';
import { fromClubPerspective } from '@/services/statisticsService';
import { formatDate, formatTime } from '@/utils/format';

const opponentOf = (f: Fixture, clubId: string) => (f.home.id === clubId ? f.away : f.home);

interface Props {
  fixture: Fixture;
  /** Le club du point de vue duquel on lit le match : l'adversaire, le score et le résultat en dépendent. */
  clubId: string;
  /** Sous le numéro du jour : le jour de la semaine (liste d'un mois) ou le mois (liste sur plusieurs mois). */
  dateDetail?: 'weekday' | 'month';
}

/** Une ligne de match, du point de vue d'un club, qui ouvre la fiche du match. */
export function MatchRow({ fixture, clubId, dateDetail = 'weekday' }: Props) {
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
          <p className="mt-0.5 text-[0.7rem] text-muted">{formatDate(fixture.kickoff, dateDetail === 'month' ? { month: 'short' } : { weekday: 'short' })}</p>
        </div>
        <ClubLogo src={opponent.logo} name={opponent.name} className="size-8" />
        <div className="min-w-0 flex-1">
          <p className="text-[0.95rem] leading-snug">
            <span className="text-muted">{isHome ? t.common.vs : t.common.at} </span>
            <span className="font-medium">{opponent.name}</span>
          </p>
          <p className="mt-0.5 flex min-w-0 items-start gap-1.5 text-[0.8rem] leading-snug text-muted">
            <ClubLogo kind="competition" src={fixture.competition.logo} name={fixture.competition.name} className="mt-px size-3.5" />
            <span>{fixture.competition.name}</span>
          </p>
        </div>
        <div className="shrink-0 text-right">{right}</div>
        <ChevronRight className="size-4 shrink-0 text-faint" aria-hidden="true" />
      </Link>
    </li>
  );
}
