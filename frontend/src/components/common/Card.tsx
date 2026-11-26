import clsx from 'clsx';
import type { ReactNode } from 'react';

interface CardProps {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  as?: 'section' | 'div' | 'article';
}

export function Card({ title, action, children, className, bodyClassName, as: Tag = 'section' }: CardProps) {
  return (
    <Tag className={clsx('rounded-card border border-line bg-card', className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-5">
          {title && <h2 className="text-[0.95rem] font-semibold text-ink">{title}</h2>}
          {action}
        </header>
      )}
      <div className={clsx('p-4 sm:p-5', title && 'pt-3 sm:pt-3', bodyClassName)}>{children}</div>
    </Tag>
  );
}

/** Rendered wherever the provider does not supply a value. Never a fake zero. */
export function Unavailable({ label = 'Not available' }: { label?: string }) {
  return (
    <span className="text-sm font-normal text-faint" title="This information is not provided by the data source">
      {label}
    </span>
  );
}
