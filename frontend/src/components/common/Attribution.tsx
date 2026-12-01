import clsx from 'clsx';
import { useProviderInfo } from '@/hooks/useFootballData';

/** Mention exigée par les conditions de la source sur chaque page qui affiche ses données. */
export function Attribution({ className }: { className?: string }) {
  const { data } = useProviderInfo();
  if (!data?.attribution) return null;
  return (
    <p className={clsx('text-xs text-subtle', className)}>
      <a href={data.attribution.href} target="_blank" rel="noopener" className="touch-target inline-block underline-offset-2 hover:text-muted hover:underline">
        {data.attribution.text}
      </a>
    </p>
  );
}
