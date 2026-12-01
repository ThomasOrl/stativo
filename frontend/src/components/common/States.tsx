import clsx from 'clsx';
import { RotateCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { useI18n } from '@/i18n';
import type { Messages } from '@/i18n/en';
import { ApiError } from '@/services/footballApi';

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('animate-pulse rounded-lg bg-card-hi motion-reduce:animate-none', className)} aria-hidden="true" />;
}

/** Les erreurs s'affichent dans la langue de l'interface, choisies selon le code d'erreur de l'API. */
export function errorMessage(error: unknown, t: Messages): string {
  if (error instanceof ApiError) {
    if (error.code === 'network_error') return t.errors.network;
    if (error.code === 'provider_busy' || error.code === 'rate_limited') return t.errors.busy;
    if (error.code === 'not_found' || error.status === 404) return t.errors.notFound;
    if (error.code === 'provider_timeout') return t.errors.timeout;
  }
  return t.errors.generic;
}

export function ErrorState({ error, onRetry, compact }: { error: unknown; onRetry?: () => void; compact?: boolean }) {
  const { t } = useI18n();
  return (
    <div role="alert" className={clsx('flex flex-col items-start gap-3', compact ? 'py-2' : 'py-4')}>
      <p className="text-sm text-muted">{errorMessage(error, t)}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="touch-target inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-card px-3 text-sm font-medium hover:bg-card-hi"
        >
          <RotateCw className="size-3.5" aria-hidden="true" />
          {t.common.tryAgain}
        </button>
      )}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="py-2 text-sm text-muted">{children}</p>;
}
