import clsx from 'clsx';
import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Unavailable } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { useI18n } from '@/i18n';
import type { ClubPerspective, Result, SeasonStats } from '@/services/statisticsService';
import { formatDate, formatPercent } from '@/utils/format';

function Figure({ label, value, size }: { label: string; value: ReactNode; size: 'lg' | 'sm' }) {
  return (
    <div className="flex min-w-0 flex-col-reverse justify-end gap-1.5">
      <dt className="truncate text-[0.75rem] text-muted">{label}</dt>
      <dd className={clsx('figure', size === 'lg' ? 'text-[2.1rem] sm:text-[2.5rem]' : 'text-xl')}>{value}</dd>
    </div>
  );
}

/* Frise de forme, neutre comme tous les résultats : on joue sur le poids, pas sur la teinte. */
const STRIP: Record<Result, { letter: string; bar: string }> = {
  W: { letter: 'font-semibold text-ink', bar: 'bg-ink' },
  D: { letter: 'text-muted', bar: 'bg-faint' },
  L: { letter: 'text-muted', bar: 'bg-line' },
};

function LatestRow({ match }: { match: ClubPerspective }) {
  const { t } = useI18n();
  const { fixture, opponent, isHome, goalsFor, goalsAgainst, result } = match;
  const pens = fixture.penalties && (isHome ? `${fixture.penalties.home}–${fixture.penalties.away}` : `${fixture.penalties.away}–${fixture.penalties.home}`);
  return (
    <Link
      to={`/match/${fixture.id}`}
      className="flex items-center gap-3.5 border-t border-line px-4 py-3.5 transition-colors hover:bg-card-hi active:bg-card-hi sm:px-5"
    >
      <ClubLogo src={opponent.logo} name={opponent.name} className="size-9" />
      <div className="min-w-0 flex-1">
        <p className="text-[0.75rem] text-muted">
          {t.latest.title}, {formatDate(fixture.kickoff)}
        </p>
        <p className="truncate text-[0.95rem]">
          <span className="text-muted">{isHome ? t.common.vs : t.common.at} </span>
          <span className="font-medium">{opponent.name}</span>
        </p>
        <p className="text-[0.8rem] text-muted">{fixture.competition.name}</p>
      </div>
      <div className="text-right">
        <p className="figure text-[1.6rem]" aria-label={`${t.result[result]}, ${goalsFor}–${goalsAgainst}`}>
          {goalsFor}–{goalsAgainst}
        </p>
        {pens && <p className="mt-0.5 text-[0.7rem] text-muted">{t.latest.pens(pens)}</p>}
      </div>
      <ChevronRight className="size-4 shrink-0 text-faint" aria-hidden="true" />
    </Link>
  );
}

interface Props {
  stats: SeasonStats;
  /** Du plus récent au plus ancien. */
  form: ClubPerspective[];
  latest: ClubPerspective | null;
  /** Faux quand la source ne donne qu'une fenêtre récente de matchs, pas la saison entière. */
  fullSeason: boolean;
  /** La source n'avait que les matchs de championnat de ce club. */
  leagueOnly?: boolean;
}

/**
 * L'histoire récente du club en une seule section : le bilan d'abord et en grand,
 * les buts ensuite, puis la frise de forme et le dernier résultat.
 */
export function FormOverview({ stats, form, latest, fullSeason, leagueOnly }: Props) {
  const { t } = useI18n();
  const dash = <Unavailable label="–" />;
  const gd = stats.goalDiff > 0 ? `+${stats.goalDiff}` : String(stats.goalDiff);
  const strip = [...form].slice(0, 10).reverse();

  return (
    <section aria-labelledby="season-overview" className="min-w-0">
      {/* Sur desktop, le sous-titre passe à la ligne et le titre a une hauteur fixe : le haut de la carte
          s'aligne alors sur le match vedette d'à côté (xl:pt-14 dans DashboardPage), quelle que soit la largeur. */}
      <h2 id="season-overview" className="mb-2 flex min-h-7 items-end px-1 text-[0.95rem] font-semibold xl:min-h-12">
        <span>
          {fullSeason ? (
            <>
              {t.overview.season} <span className="font-normal text-muted xl:block">{t.overview.seasonSub}</span>
            </>
          ) : (
            <>
              {t.overview.recent}{' '}
              <span className="font-normal text-muted xl:block">
                {leagueOnly ? t.overview.recentSubPartial(stats.played) : t.overview.recentSub(stats.played)}
              </span>
            </>
          )}
        </span>
      </h2>

      <div className="overflow-hidden rounded-card border border-line bg-card">
        <dl className="grid grid-cols-4 gap-3 px-4 pt-4 pb-4 sm:px-5 sm:pt-5">
          <Figure size="lg" label={t.overview.wins} value={stats.won} />
          <Figure size="lg" label={t.overview.draws} value={stats.drawn} />
          <Figure size="lg" label={t.overview.losses} value={stats.lost} />
          <Figure size="lg" label={t.overview.winRate} value={formatPercent(stats.winRate) ?? dash} />
        </dl>
        <dl className="grid grid-cols-4 gap-3 border-t border-line px-4 py-3.5 sm:px-5">
          <Figure size="sm" label={t.overview.scored} value={stats.goalsFor} />
          <Figure size="sm" label={t.overview.conceded} value={stats.goalsAgainst} />
          <Figure size="sm" label={t.overview.goalDiff} value={stats.played ? gd : dash} />
          <Figure size="sm" label={t.overview.played} value={stats.played} />
        </dl>

        {strip.length > 0 && (
          <div className="border-t border-line px-4 py-3.5 sm:px-5">
            <p className="flex justify-between gap-3 text-[0.75rem] text-muted">
              <span>{t.form.title}</span>
              <span>{t.form.last(strip.length)}</span>
            </p>
            <ol className="mt-2.5 flex gap-1" aria-label={t.form.order}>
              {strip.map((m) => (
                <li
                  key={m.fixture.id}
                  className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
                  title={`${m.goalsFor}–${m.goalsAgainst} ${m.isHome ? t.common.vs : t.common.at} ${m.opponent.name}`}
                >
                  <span className={clsx('text-xs', STRIP[m.result].letter)} aria-hidden="true">
                    {t.result.letter[m.result]}
                  </span>
                  <span className={clsx('h-[3px] w-full rounded-full', STRIP[m.result].bar)} aria-hidden="true" />
                  <span className="sr-only">{t.result[m.result]}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {latest && <LatestRow match={latest} />}
      </div>
      {leagueOnly && <p className="mt-2 px-1 text-[0.8rem] text-muted">{t.overview.leagueOnly}</p>}
    </section>
  );
}
