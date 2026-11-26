import clsx from 'clsx';

/** "Stativo" is Italian for goalpost: the mark is a goal frame with a ball. */
export function StativoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M7 25V8.5h18V25" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16" cy="20.5" r="2.6" fill="currentColor" opacity=".55" />
    </svg>
  );
}

export function StativoLogo({ className }: { className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-2 text-ink', className)} aria-label="STATIVO">
      <StativoMark className="size-6 text-brand" />
      <span className="text-[0.95rem] font-semibold tracking-[0.18em]">STATIVO</span>
    </span>
  );
}
