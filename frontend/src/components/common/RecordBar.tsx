import clsx from 'clsx';
import type { Record3 } from '@/services/statisticsService';

/*
 * Barre fine segmentée des victoires, nuls et défaites. Neutre comme tous les résultats :
 * victoires à l'encre, nuls en gris, défaites en filet, séparés par 2 px. Le texte à côté
 * porte toujours les chiffres, la barre n'a donc pas d'étiquettes propres.
 */
export function RecordBar({ r, className }: { r: Record3; className?: string }) {
  if (r.played === 0) return null;
  const pct = (n: number) => `${(n / r.played) * 100}%`;
  return (
    <span className={clsx('flex h-1 w-full gap-0.5 overflow-hidden rounded-full', className)} aria-hidden="true">
      {r.won > 0 && <span className="rounded-full bg-ink" style={{ width: pct(r.won) }} />}
      {r.drawn > 0 && <span className="rounded-full bg-faint" style={{ width: pct(r.drawn) }} />}
      {r.lost > 0 && <span className="rounded-full bg-line" style={{ width: pct(r.lost) }} />}
    </span>
  );
}

/** Légende de RecordBar, affichée une seule fois par liste. */
export function RecordLegend({ labels }: { labels: { W: string; D: string; L: string } }) {
  return (
    <span className="flex items-center gap-3 text-[0.75rem] text-muted">
      <span className="flex items-center gap-1.5">
        <span className="h-1 w-3 rounded-full bg-ink" aria-hidden="true" />
        {labels.W}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-1 w-3 rounded-full bg-faint" aria-hidden="true" />
        {labels.D}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-1 w-3 rounded-full bg-line" aria-hidden="true" />
        {labels.L}
      </span>
    </span>
  );
}
