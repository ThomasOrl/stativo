import type { ClubSummary } from '@shared/domain';
import { useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { Check } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import { ClubLogo } from '@/components/common/ClubLogo';
import { queryKeys } from '@/hooks/useFootballData';
import { useCurrentSeason } from '@/hooks/useSeason';
import { useI18n } from '@/i18n';
import { competitionService, sortCompetitions } from '@/services/competitionService';
import { fixtureService } from '@/services/fixtureService';

const STEPS = ['colors', 'matches', 'standings'] as const;
type Step = (typeof STEPS)[number];

/** Chaque étape se coche au plus tôt à ce moment, pour que la progression reste lisible. */
const PACE: Record<Step, number> = { colors: 1000, matches: 2000, standings: 3000 };
/** Au-delà, on ouvre l'app quand même : chaque page sait afficher son propre chargement. */
const MAX_WAIT = 8000;
const HOLD = 1000;
const FADE = 550;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Props {
  club: ClubSummary;
  onDone: () => void;
}

/**
 * Écran de transition après le choix d'un club. Rien n'y est simulé : pendant qu'il s'affiche,
 * les matchs, les compétitions et le classement du club sont vraiment préchargés, et chaque
 * étape se coche quand sa requête a abouti. Les couleurs du club sont déjà appliquées dessous.
 */
export function ClubSetup({ club, onDone }: Props) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const season = useCurrentSeason();
  const [done, setDone] = useState<Set<Step>>(() => new Set());
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const calm = reducedMotion();
    const mark = (step: Step) => {
      if (!cancelled) setDone((prev) => new Set(prev).add(step));
    };
    // Un échec ne bloque pas l'entrée : la page concernée proposera de réessayer.
    const settle = (p: Promise<unknown>) => Promise.race([p.catch(() => undefined), wait(MAX_WAIT)]);
    const paced = (step: Step, work: Promise<unknown>) => Promise.all([settle(work), wait(calm ? 0 : PACE[step])]).then(() => mark(step));

    const fixtures = queryClient.prefetchQuery({
      queryKey: queryKeys.fixtures(club.id, season),
      queryFn: ({ signal }) => fixtureService.forClub(club.id, season, signal),
      staleTime: 20_000,
    });
    // Le classement dépend des compétitions : on enchaîne les deux requêtes.
    const standings = queryClient
      .fetchQuery({
        queryKey: queryKeys.competitions(club.id, season),
        queryFn: ({ signal }) => competitionService.forClub(club.id, season, signal),
        staleTime: 5 * 60_000,
      })
      .then((res) => {
        const league = sortCompetitions(res.data).find((c) => c.type === 'league');
        if (!league) return;
        return queryClient.prefetchQuery({
          queryKey: queryKeys.standings(league.id, season),
          queryFn: ({ signal }) => competitionService.standings(league.id, season, signal),
          staleTime: 5 * 60_000,
        });
      });

    void Promise.all([paced('colors', Promise.resolve()), paced('matches', fixtures), paced('standings', standings)])
      .then(() => wait(calm ? 0 : HOLD))
      .then(() => {
        if (cancelled) return;
        setLeaving(true);
        return wait(calm ? 0 : FADE).then(() => {
          if (!cancelled) onDone();
        });
      });

    return () => {
      cancelled = true;
    };
    // L'écran ne se lance qu'une fois par club choisi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [club.id]);

  const ready = done.size === STEPS.length;
  const labels: Record<Step, string> = { colors: t.setup.colors, matches: t.setup.matches, standings: t.setup.standings };

  // Entrée en cascade : chaque bloc arrive un peu après le précédent.
  const rise = (i: number) => ({ animationDelay: `${120 + i * 90}ms` });

  return (
    <div
      className={clsx('setup-screen fixed inset-0 z-50 flex flex-col bg-bg', leaving && 'is-leaving')}
      style={{ '--setup-fade': `${FADE}ms` } as CSSProperties}
      role="status"
      aria-live="polite"
    >
      <div className="club-stripe h-1 shrink-0" aria-hidden="true" />
      <div className="setup-content mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 pt-[env(safe-area-inset-top)] pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <div className="setup-crest">
          <ClubLogo src={club.logo} name={club.name} className="logo size-20" />
        </div>
        <p className="setup-rise mt-6 text-[0.95rem] text-muted" style={rise(1)}>
          {club.name}
        </p>
        <div className="setup-rise relative mt-1 h-9" style={rise(2)}>
          {/* Les deux titres se superposent : « C'est prêt » remplace l'autre en fondu enchaîné. */}
          <h2 className={clsx('setup-swap absolute inset-0 text-[1.75rem] leading-tight font-semibold tracking-[-0.02em]', ready && 'is-hidden')}>
            {t.setup.title}
          </h2>
          <h2
            className={clsx('setup-swap absolute inset-0 text-[1.75rem] leading-tight font-semibold tracking-[-0.02em]', !ready && 'is-hidden')}
            aria-hidden={!ready}
          >
            {t.setup.ready}
          </h2>
        </div>
        <p className="setup-rise mt-1 text-[0.95rem] text-muted" style={rise(3)}>
          {t.setup.hint}
        </p>

        <ul className="mt-8 flex flex-col gap-4">
          {STEPS.map((step, i) => {
            const ok = done.has(step);
            return (
              <li
                key={step}
                className={clsx('setup-rise flex items-center gap-3 text-[0.95rem] transition-colors duration-500', ok ? 'text-ink' : 'text-muted')}
                style={rise(4 + i)}
              >
                <span className="relative grid size-6 shrink-0 place-items-center" aria-hidden="true">
                  <span className={clsx('setup-spinner setup-swap absolute size-5 rounded-full border-2 border-line border-t-accent', ok && 'is-hidden')} />
                  <span className={clsx('setup-check absolute grid size-6 place-items-center rounded-full bg-accent text-on-accent', ok ? 'is-on' : 'is-off')}>
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                </span>
                <span>{labels[step]}</span>
                <span className="sr-only">{ok ? t.setup.stepDone : t.setup.stepPending}</span>
              </li>
            );
          })}
        </ul>

        <div className="setup-rise mt-10 h-0.5 overflow-hidden rounded-full bg-line" style={rise(7)} aria-hidden="true">
          <div className="setup-progress h-full origin-left bg-accent" style={{ transform: `scaleX(${done.size / STEPS.length})` }} />
        </div>
      </div>
    </div>
  );
}
