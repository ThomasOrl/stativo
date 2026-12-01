import clsx from 'clsx';
import type { ReactNode } from 'react';
import { useI18n } from '@/i18n';

interface CardProps {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** Lignes séparées par des filets, d'un bord à l'autre (liste groupée façon iOS). */
  flush?: boolean;
}

/**
 * Une section : le titre est posé au-dessus d'un conteneur blanc groupé, comme une
 * liste de réglages native, plutôt qu'à l'intérieur d'une carte encadrée.
 */
export function Card({ title, action, children, className, bodyClassName, flush }: CardProps) {
  return (
    <section className={clsx('min-w-0', className)}>
      {(title || action) && (
        <header className="mb-2 flex min-h-7 flex-wrap items-end justify-between gap-x-3 gap-y-2 px-1">
          {title && <h2 className="text-[0.95rem] font-semibold">{title}</h2>}
          {action}
        </header>
      )}
      <div className={clsx('overflow-hidden rounded-card border border-line bg-card', !flush && 'p-4 sm:p-5', bodyClassName)}>{children}</div>
    </section>
  );
}

/** Affiché partout où le fournisseur ne donne pas la valeur. Jamais un faux zéro. */
export function Unavailable({ label }: { label?: string }) {
  const { t } = useI18n();
  return (
    <span className="text-sm font-normal text-subtle" title={t.common.notProvided}>
      {label ?? t.common.notAvailable}
    </span>
  );
}
