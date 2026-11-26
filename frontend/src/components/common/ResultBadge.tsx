import clsx from 'clsx';
import { useI18n } from '@/i18n';
import type { Result } from '@/services/statisticsService';

const STYLES: Record<Result, string> = {
  W: 'bg-win/10 text-win',
  D: 'bg-draw/12 text-draw',
  L: 'bg-loss/10 text-loss',
};

export function ResultBadge({ result, size = 'md', className }: { result: Result; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const { t } = useI18n();
  return (
    <span
      className={clsx(
        'inline-grid shrink-0 place-items-center rounded-lg font-semibold',
        STYLES[result],
        size === 'sm' && 'size-6 text-xs',
        size === 'md' && 'size-7 text-[0.8rem]',
        size === 'lg' && 'size-9 text-sm',
        className,
      )}
      title={t.result[result]}
    >
      <span aria-hidden="true">{t.result.letter[result]}</span>
      <span className="sr-only">{t.result[result]}</span>
    </span>
  );
}
