import clsx from 'clsx';

/*
 * L'identité de Stativo. « Stativo » veut dire poteau de but en italien : le signe est un but
 * vu de face, aux vraies proportions d'un but (7,32 × 2,44 m, soit 3:1), posé sur une ligne
 * de but qui dépasse des poteaux. La marque elle-même est encre et craie, comme les montants :
 * la couleur vient toujours du club.
 */

/** Signe en ligne : cadre 3:1 sur sa ligne de but, calé sur la ligne de base du texte. */
export function StativoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 12" className={className} aria-hidden="true">
      <path d="M3 10.6V2.2h24v8.4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="miter" />
      <path d="M0 10.6h30" stroke="currentColor" strokeWidth="1.4" opacity=".4" />
    </svg>
  );
}

export function StativoLogo({ className }: { className?: string }) {
  return (
    <span className={clsx('inline-flex items-end gap-2 text-ink', className)} aria-label="Stativo">
      <StativoMark className="mb-[0.3rem] h-[0.7rem] w-auto" />
      <span className="text-[1.3rem] leading-none font-semibold tracking-[-0.045em]" aria-hidden="true">
        stativo
      </span>
    </span>
  );
}

/**
 * Le grand cadre de but qui ouvre l'écran d'accueil. Tracé une seule fois au chargement ;
 * la ligne de but déborde jusqu'aux bords de son conteneur.
 */
export function GoalFrame({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 104" preserveAspectRatio="xMidYMax meet" className={clsx('goal-frame overflow-visible', className)} aria-hidden="true">
      <line
        className="goal-line"
        x1="-2000"
        x2="2300"
        y1="103"
        y2="103"
        stroke="currentColor"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
        opacity=".22"
      />
      <path className="goal-posts" d="M1 103V1h298v102" pathLength={1} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="miter" />
    </svg>
  );
}
