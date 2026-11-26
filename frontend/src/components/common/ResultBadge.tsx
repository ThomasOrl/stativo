import clsx from 'clsx';
import type { Result } from '@/services/statisticsService';

const STYLES: Record<Result, string> = {
  W: 'bg-win/10 text-win',
  D: 'bg-draw/12 text-draw',
  L: 'bg-loss/10 text-loss',
};

export const RESULT_LABEL: Record<Result, string> = { W: 'Win', D: 'Draw', L: 'Loss' };

export function ResultBadge({ result, size = 'md', className }: { result: Result; size?: 'sm' | 'md' | 'lg'; className?: string }) {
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
      title={RESULT_LABEL[result]}
    >
      <span aria-hidden="true">{result}</span>
      <span className="sr-only">{RESULT_LABEL[result]}</span>
    </span>
  );
}
