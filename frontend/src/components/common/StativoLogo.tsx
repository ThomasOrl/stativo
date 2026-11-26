import clsx from 'clsx';

/** "Stativo" is Italian for goalpost: the mark is a goal frame with a ball. */
export function StativoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M6 26V8h20v18" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 8l4 5h12l4-5" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="16" cy="21.5" r="3.2" className="fill-brand-2" />
    </svg>
  );
}

export function StativoLogo({ className, size = 'md' }: { className?: string; size?: 'md' | 'lg' }) {
  return (
    <span className={clsx('inline-flex items-center gap-2 text-brand', className)} aria-label="STATIVO">
      <StativoMark className={size === 'lg' ? 'size-11' : 'size-7'} />
      <span
        className={clsx(
          'font-display font-bold tracking-[0.06em] text-ink',
          size === 'lg' ? 'text-4xl' : 'text-[1.4rem] leading-none',
        )}
      >
        STATIVO
      </span>
    </span>
  );
}
