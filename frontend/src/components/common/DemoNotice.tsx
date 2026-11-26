import clsx from 'clsx';
import { useProviderInfo } from '@/hooks/useFootballData';
import { useI18n } from '@/i18n';

/** Persistent, quiet marker so demo data can never be mistaken for real results. */
export function DemoNotice({ expanded = false }: { expanded?: boolean }) {
  const { data } = useProviderInfo();
  const { t } = useI18n();
  if (!data?.isDemo) return null;
  return (
    <span
      className="inline-flex h-7 items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 text-xs whitespace-nowrap text-muted"
      title={t.demo.title}
    >
      <span className="size-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
      <span>
        {t.demo.short}
        <span className={clsx(expanded ? 'inline' : 'sr-only lg:not-sr-only')}> {t.demo.long}</span>
      </span>
    </span>
  );
}
