import clsx from 'clsx';
import type { ReactNode } from 'react';

interface PageProps {
  title?: ReactNode;
  subtitle?: ReactNode;
  /** Avant le titre, sur la même ligne (blason d'une équipe). */
  leading?: ReactNode;
  /** Au-dessus du titre (lien retour). */
  before?: ReactNode;
  children?: ReactNode;
  busyLabel?: string;
}

/**
 * Le cadre commun des pages : un en-tête (titre, sous-titre) puis les sections, espacées de façon régulière.
 * Toutes les pages prennent la même largeur que l'accueil (le conteneur de l'AppLayout, aligné sur le header) :
 * pas de colonne plus étroite ni centrée, pour que la largeur ne change pas d'un onglet à l'autre.
 */
export function Page({ title, subtitle, leading, before, children, busyLabel }: PageProps) {
  return (
    <div className="flex w-full flex-col gap-6" aria-busy={busyLabel ? true : undefined} aria-label={busyLabel}>
      {before}
      {title && (
        <header className={clsx('flex items-center gap-4 px-1', before && '-mt-3')}>
          {leading}
          <div className="min-w-0">
            <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em]">{title}</h1>
            {subtitle && <p className="mt-0.5 text-[0.95rem] text-muted">{subtitle}</p>}
          </div>
        </header>
      )}
      {children}
    </div>
  );
}
