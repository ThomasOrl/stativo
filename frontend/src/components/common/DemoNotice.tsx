import clsx from 'clsx';
import { FlaskConical } from 'lucide-react';
import { useProviderInfo } from '@/hooks/useFootballData';

/** Persistent marker so demo data can never be mistaken for real results. */
export function DemoNotice({ expanded = false, compact = false }: { expanded?: boolean; compact?: boolean }) {
  const { data } = useProviderInfo();
  if (!data?.isDemo) return null;
  return (
    <span
      className={clsx('inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-amber-200', compact && 'max-sm:size-10 max-sm:justify-center max-sm:px-0')}
      title="Demo data: fictional clubs and results"
      aria-label="Demo data: fictional clubs and results"
    >
      <FlaskConical className="size-3.5 shrink-0" aria-hidden="true" />
      <span className={clsx(compact && 'max-sm:hidden')}>
        Demo
        <span className={clsx(expanded ? 'inline' : 'hidden lg:inline')}> data: fictional clubs and results</span>
      </span>
    </span>
  );
}
