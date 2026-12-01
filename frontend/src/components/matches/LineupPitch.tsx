import type { Lineup } from '@shared/domain';
import clsx from 'clsx';
import { useId, useMemo } from 'react';
import { useI18n } from '@/i18n';
import { pitchLayout } from '@/services/lineupService';

/*
 * Demi-terrain aux vraies cotes (68 m de large ; surface de 40,3 × 16,5 m ; but de 18,3 × 5,5 m),
 * étiré un peu en hauteur pour laisser la place aux noms. Tracé à la craie, sans pelouse :
 * la couleur reste réservée au club.
 */
const W = 68;
const H = 84;

function Markings() {
  // Deux terrains peuvent cohabiter (grand écran) : chaque découpe a son propre identifiant.
  const clip = useId();
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full text-faint" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <rect x="0" y="0" width={W} height={H - 16.5} />
        </clipPath>
      </defs>
      <g fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0.45">
        <rect x="0.5" y="0.5" width={W - 1} height={H - 1} vectorEffect="non-scaling-stroke" />
        <circle cx={W / 2} cy="0.5" r="9.15" vectorEffect="non-scaling-stroke" />
        <rect x={(W - 40.32) / 2} y={H - 16.5} width="40.32" height="16.5" vectorEffect="non-scaling-stroke" />
        <rect x={(W - 18.32) / 2} y={H - 5.5} width="18.32" height="5.5" vectorEffect="non-scaling-stroke" />
        <circle cx={W / 2} cy={H - 11} r="9.15" clipPath={`url(#${CSS.escape(clip)})`} vectorEffect="non-scaling-stroke" />
      </g>
      <circle cx={W / 2} cy={H - 11} r="0.45" fill="currentColor" opacity="0.6" />
    </svg>
  );
}

interface Props {
  lineup: Lineup;
  teamName: string;
  /** Vrai pour l'équipe du club favori : ses pastilles prennent l'accent du club. */
  highlight: boolean;
}

/** La composition posée sur le terrain, ligne par ligne. Null quand les postes manquent. */
export function LineupPitch({ lineup, teamName, highlight }: Props) {
  const { t } = useI18n();
  const layout = useMemo(() => pitchLayout(lineup), [lineup]);
  if (!layout) return null;

  return (
    <figure className="mb-5">
      <div
        className="relative aspect-[68/84] w-full overflow-hidden rounded-xl border border-line bg-card-hi"
        role="img"
        aria-label={t.match.pitchLabel(teamName, lineup.formation)}
      >
        <Markings />
        {layout.placed.map(({ player, x, y, lineSize }) => (
          <div
            key={player.id}
            // Calé sur le centre de la pastille (16 px) et non sur le bloc entier : un nom sur deux
            // lignes ne fait pas remonter son joueur. La largeur suit l'écart entre voisins.
            className="absolute flex max-w-[6rem] -translate-x-1/2 -translate-y-4 flex-col items-center gap-1 text-center"
            style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `calc(${100 / (lineSize + 1)}% - 6px)` }}
            aria-hidden="true"
          >
            <span
              className={clsx(
                'grid size-8 place-items-center rounded-full text-[0.8rem] font-medium tabular shadow-xs',
                highlight ? 'bg-accent text-on-accent' : 'bg-ink text-bg',
              )}
            >
              {player.number ?? '–'}
            </span>
            <span className="line-clamp-2 text-[0.68rem] leading-tight text-balance text-ink">{player.name}</span>
          </div>
        ))}
      </div>
      <figcaption className="mt-2 text-[0.75rem] text-subtle">
        {t.match.pitchHint}
        {layout.unplaced.length > 0 && ` ${t.match.pitchUnplaced(layout.unplaced.map((p) => p.name).join(', '))}`}
      </figcaption>
    </figure>
  );
}
