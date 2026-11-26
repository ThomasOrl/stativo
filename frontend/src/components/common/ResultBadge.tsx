import clsx from 'clsx';
import type { Result } from '@/services/statisticsService';

const STYLES: Record<Result, string> = {
  W: 'bg-win text-bg',
  D: 'bg-draw text-ink',
  L: 'bg-loss text-ink',
};

export const RESULT_LABEL: Record<Result, string> = { W: 'Win', D: 'Draw', L: 'Loss' };

export function ResultBadge({ result, size = 'md', className }: { result: Result; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  return (
    <span
      className={clsx(
        'inline-grid shrink-0 place-items-center rounded-full font-display font-bold',
        STYLES[result],
        size === 'sm' && 'size-6 text-sm',
        size === 'md' && 'size-8 text-base',
        size === 'lg' && 'size-10 text-lg',
        className,
      )}
      title={RESULT_LABEL[result]}
    >
      <span aria-hidden="true">{result}</span>
      <span className="sr-only">{RESULT_LABEL[result]}</span>
    </span>
  );
}
