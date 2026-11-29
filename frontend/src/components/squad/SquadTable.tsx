import type { Position, SquadPlayer } from '@shared/domain';
import clsx from 'clsx';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';
import { Unavailable } from '@/components/common/Card';
import { useI18n } from '@/i18n';

export type SquadSort = 'apps' | 'goals';

export interface SquadGroup {
  key: Position | 'none';
  players: SquadPlayer[];
}

interface Props {
  groups: SquadGroup[];
  sort: SquadSort;
  onSort: (s: SquadSort) => void;
  /** Absent pour un joueur connu seulement par son nom : il n'a pas de fiche. */
  openFor: (p: SquadPlayer) => (() => void) | undefined;
  /** Une seule rangée de poste à la fois : pas besoin d'intertitre. */
  showGroupRows: boolean;
}

const played = (p: SquadPlayer) => p.starts + p.cameOn;

/** Un zéro reste un vrai zéro (il a été compté), seulement atténué pour laisser ressortir les chiffres. */
function Count({ value, strong }: { value: number; strong?: boolean }) {
  return <span className={clsx(value === 0 ? 'text-faint' : strong ? 'font-medium text-ink' : 'text-ink')}>{value}</span>;
}

/**
 * L'effectif en tableau, pour le desktop : une ligne par joueur et une colonne par chiffre, les postes en
 * intertitres comme les zones du classement. Les en-têtes Matchs et Buts trient (même état d'URL que
 * le sélecteur mobile). Sur téléphone, la page garde ses listes par poste.
 */
export function SquadTable({ groups, sort, onSort, openFor, showGroupRows }: Props) {
  const { t } = useI18n();
  const hasAssists = groups.some((g) => g.players.some((p) => p.assists !== null));
  // N°, joueur, matchs, titulaire, entrées, banc, buts, (passes), jaunes, rouges, chevron.
  const columns = 10 + (hasAssists ? 1 : 0);
  const num = 'w-20 px-2 text-right tabular';

  const sortHeader = (key: SquadSort, label: string) => (
    <th scope="col" className={clsx(num, 'p-0 font-normal')} aria-sort={sort === key ? 'descending' : 'none'}>
      <button
        type="button"
        onClick={() => onSort(key)}
        className={clsx(
          'inline-flex h-11 w-full items-center justify-end gap-0.5 transition-colors hover:text-ink',
          sort === key ? 'font-medium text-ink' : 'text-muted',
        )}
      >
        <ChevronDown className={clsx('size-3.5', sort !== key && 'invisible')} aria-hidden="true" />
        {label}
      </button>
    </th>
  );
  const abbr = (short: string, long: string): ReactNode => (
    <abbr title={long} className="no-underline">
      {short}
    </abbr>
  );

  return (
    <div className="overflow-hidden rounded-card border border-line bg-card">
      <table className="w-full text-sm" aria-label={t.squad.table.label}>
        <thead>
          <tr className="text-[0.75rem] text-muted">
            <th scope="col" className="w-14 py-2.5 pr-3 pl-5 text-right font-normal">
              {t.squad.table.number}
            </th>
            <th scope="col" className="py-2.5 text-left font-normal">
              {t.squad.table.player}
            </th>
            {sortHeader('apps', t.squad.table.apps)}
            <th scope="col" className={clsx(num, 'font-normal')}>
              {t.squad.table.starts}
            </th>
            <th scope="col" className={clsx(num, 'font-normal')}>
              {t.squad.table.cameOn}
            </th>
            <th scope="col" className={clsx(num, 'font-normal')}>
              {abbr(t.squad.table.bench, t.squad.table.benchLong)}
            </th>
            {sortHeader('goals', t.squad.table.goals)}
            {hasAssists && (
              <th scope="col" className={clsx(num, 'font-normal')}>
                {t.squad.table.assists}
              </th>
            )}
            <th scope="col" className="w-12 px-2 text-right font-normal">
              {abbr(t.squad.table.yellow, t.squad.table.yellowLong)}
            </th>
            <th scope="col" className="w-12 px-2 text-right font-normal">
              {abbr(t.squad.table.red, t.squad.table.redLong)}
            </th>
            <th scope="col" className="w-10 pr-4">
              <span className="sr-only">{t.common.details}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => (
            <Fragment key={g.key}>
              {showGroupRows && (
                <tr>
                  <th
                    scope="colgroup"
                    colSpan={columns}
                    className="border-t border-line bg-card-hi/50 px-5 py-1.5 text-left text-[0.75rem] font-normal text-muted"
                  >
                    {g.key === 'none' ? t.squad.positions.none : t.squad.positions[g.key]}
                  </th>
                </tr>
              )}
              {g.players.length === 0 && (
                <tr className="border-t border-line">
                  <td colSpan={columns} className="px-5 py-3 text-muted">
                    {t.squad.noPlayer}
                  </td>
                </tr>
              )}
              {g.players.map((p) => {
                const open = openFor(p);
                const benchOnly = played(p) === 0;
                return (
                  // Le bouton du nom s'étend à toute la ligne (after:inset-0) : un clic n'importe où ouvre la fiche.
                  <tr key={p.id} className={clsx('relative border-t border-line', open && 'cursor-pointer transition-colors hover:bg-card-hi')}>
                    <td className="py-2 pr-3 pl-5 text-right">
                      <span className="figure text-lg text-muted">{p.number ?? '–'}</span>
                    </td>
                    <td className="p-0">
                      {open ? (
                        <button
                          type="button"
                          onClick={open}
                          className={clsx(
                            'flex h-12 w-full items-center text-left after:absolute after:inset-0',
                            benchOnly ? 'text-muted' : 'font-medium text-ink',
                          )}
                          aria-label={t.player.open(p.name)}
                        >
                          {p.name}
                        </button>
                      ) : (
                        <span className={clsx('flex h-12 items-center', benchOnly ? 'text-muted' : 'font-medium text-ink')}>{p.name}</span>
                      )}
                    </td>
                    <td className={num}>
                      <Count value={played(p)} strong />
                    </td>
                    <td className={num}>
                      <Count value={p.starts} />
                    </td>
                    <td className={num}>
                      <Count value={p.cameOn} />
                    </td>
                    <td className={num}>
                      <Count value={p.unusedSub} />
                    </td>
                    <td className={num}>
                      <Count value={p.goals} strong />
                    </td>
                    {hasAssists && <td className={num}>{p.assists === null ? <Unavailable label="–" /> : <Count value={p.assists} />}</td>}
                    <td className="px-2 text-right tabular">
                      <Count value={p.yellowCards} />
                    </td>
                    <td className="px-2 text-right tabular">
                      <Count value={p.redCards} />
                    </td>
                    <td className="pr-4 text-right">{open && <ChevronRight className="inline size-4 text-faint" aria-hidden="true" />}</td>
                  </tr>
                );
              })}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}
