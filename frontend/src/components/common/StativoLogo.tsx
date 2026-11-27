import clsx from 'clsx';

/*
 * The STATIVO identity. "Stativo" is Italian for goalpost: the mark is a goal
 * seen from the front, in the real proportions of a goal (7.32 × 2.44 m, 3:1),
 * standing on a goal line that runs past the posts. The brand itself is ink
 * and chalk, like the woodwork: colour always comes from the club.
 */

/** Inline mark, 3:1 frame on its goal line. Sits on the text baseline. */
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
 * The large goal frame that opens the welcome screen. Drawn once on load;
 * the goal line bleeds to the edges of its container.
 */
export function GoalFrame({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 300 104" preserveAspectRatio="xMidYMax meet" className={clsx('goal-frame overflow-visible', className)} aria-hidden="true">
      <line className="goal-line" x1="-2000" x2="2300" y1="103" y2="103" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity=".22" />
      <path
        className="goal-posts"
        d="M1 103V1h298v102"
        pathLength={1}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="miter"
      />
    </svg>
  );
}
