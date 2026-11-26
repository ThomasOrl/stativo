import clsx from 'clsx';
import type { ReactNode } from 'react';
import { useI18n } from '@/i18n';

interface CardProps {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** Rows separated by hairlines, edge to edge (iOS grouped list). */
  flush?: boolean;
}

/**
 * A section: the title sits above a white grouped container, like a native
 * settings list, rather than inside a boxed card.
 */
export function Card({ title, action, children, className, bodyClassName, flush }: CardProps) {
  return (
    <section className={clsx('min-w-0', className)}>
      {(title || action) && (
        <header className="mb-2 flex min-h-7 items-end justify-between gap-3 px-1">
          {title && <h2 className="text-[0.95rem] font-semibold">{title}</h2>}
          {action}
        </header>
      )}
      <div className={clsx('overflow-hidden rounded-card border border-line bg-card', !flush && 'p-4 sm:p-5', bodyClassName)}>{children}</div>
    </section>
  );
}

/** Rendered wherever the provider does not supply a value. Never a fake zero. */
export function Unavailable({ label }: { label?: string }) {
  const { t } = useI18n();
  return (
    <span className="text-sm font-normal text-faint" title={t.common.notProvided}>
      {label ?? t.common.notAvailable}
    </span>
  );
}
