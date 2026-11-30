import clsx from 'clsx';

interface Props<T extends string> {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (id: T) => void;
  className?: string;
}

/** Choix exclusif en pastilles (vue d'une page) : 44 px de haut, l'option active sur fond de carte. */
export function SegmentedButtons<T extends string>({ label, value, options, onChange, className }: Props<T>) {
  return (
    <div className={clsx('flex gap-1 rounded-xl bg-card-hi p-1', className)} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          aria-pressed={value === o.id}
          className={clsx(
            'h-11 min-w-0 flex-1 truncate rounded-lg px-2 text-sm transition-colors',
            value === o.id ? 'bg-card font-medium text-ink shadow-xs' : 'text-muted hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
