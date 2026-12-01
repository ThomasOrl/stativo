import type { Position, SquadPlayer } from '@shared/domain';
import clsx from 'clsx';
import { ChevronRight } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { Card } from '@/components/common/Card';
import { EmptyState, ErrorState, Skeleton } from '@/components/common/States';
import { PlayerSheet } from '@/components/squad/PlayerSheet';
import { SquadTable, type SquadSort } from '@/components/squad/SquadTable';
import { Page } from '@/components/layout/Page';
import { useSelectedClub } from '@/context/ClubContext';
import { useSquadReport } from '@/hooks/useFootballData';
import { useCurrentSeason } from '@/hooks/useSeason';
import { useI18n } from '@/i18n';

const POSITIONS: Position[] = ['GK', 'DEF', 'MID', 'FWD'];
type Filter = Position | 'all';
type Sort = SquadSort;

const isFilter = (v: string | null): v is Filter => v === 'all' || POSITIONS.includes(v as Position);
const played = (p: SquadPlayer) => p.starts + p.cameOn;
/** Même motif que la validation des identifiants côté API : un nom seul (avec espaces) n'a pas de fiche. */
const hasProfile = (p: SquadPlayer) => /^[A-Za-z0-9_-]{1,160}$/.test(p.id);

/* ---------- Ligne joueur ---------- */

function PlayerRow({ player, onOpen }: { player: SquadPlayer; onOpen?: () => void }) {
  const { t } = useI18n();
  const benchOnly = played(player) === 0;
  // La ligne secondaire ne cite que ce qui existe : pas de « 0 carton » qui ferait du bruit.
  const details = [
    benchOnly ? t.squad.benchOnly(player.unusedSub) : null,
    player.starts ? t.squad.starts(player.starts) : null,
    player.cameOn ? t.squad.cameOn(player.cameOn) : null,
    player.assists ? t.squad.assists(player.assists) : null,
    player.yellowCards ? t.squad.yellow(player.yellowCards) : null,
    player.redCards ? t.squad.red(player.redCards) : null,
  ].filter(Boolean);

  const content = (
    <>
      <span className="figure w-8 shrink-0 text-right text-xl text-muted @max-[18rem]:w-auto @max-[18rem]:text-base">{player.number ?? '–'}</span>
      <div className="min-w-0 flex-1">
        <p className={clsx('text-[0.95rem]', !benchOnly && 'font-medium text-ink')}>{player.name}</p>
        <p className="mt-0.5 text-[0.8rem] text-muted">{details.join(', ')}</p>
      </div>
      {player.goals > 0 && (
        <p className="shrink-0 text-right">
          <span className="figure block text-2xl text-ink @max-[18rem]:text-xl">{player.goals}</span>
          <span className="text-[0.7rem] text-muted">{t.squad.goals(player.goals)}</span>
        </p>
      )}
      {onOpen && <ChevronRight className="size-4 shrink-0 text-faint" aria-hidden="true" />}
    </>
  );
  const row = clsx('flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left sm:px-5 @max-[18rem]:gap-2 @max-[18rem]:px-3', benchOnly && 'text-muted');

  return (
    <li>
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          className={clsx(row, 'transition-colors hover:bg-card-hi active:bg-card-hi')}
          aria-label={t.player.open(player.name)}
        >
          {content}
        </button>
      ) : (
        <div className={row}>{content}</div>
      )}
    </li>
  );
}

/* ---------- Contrôles ---------- */

function PositionFilter({ value, onChange }: { value: Filter; onChange: (f: Filter) => void }) {
  const { t } = useI18n();
  const pill = (active: boolean) =>
    clsx(
      'flex h-11 shrink-0 items-center rounded-full px-4 text-sm transition-colors',
      active ? 'bg-ink font-medium text-bg' : 'border border-line bg-card text-muted hover:text-ink',
    );
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label={t.squad.filter}>
      <div className="flex w-max gap-2">
        {(['all', ...POSITIONS] as const).map((f) => (
          <button key={f} type="button" className={pill(value === f)} aria-pressed={value === f} onClick={() => onChange(f)}>
            {f === 'all' ? t.squad.all : t.squad.positions[f]}
          </button>
        ))}
      </div>
    </div>
  );
}

function SortToggle({ value, onChange }: { value: Sort; onChange: (s: Sort) => void }) {
  const { t } = useI18n();
  return (
    <div className="flex rounded-lg bg-card-hi p-0.5 text-xs" role="group" aria-label={t.squad.sort}>
      {(['apps', 'goals'] as const).map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onChange(s)}
          aria-pressed={value === s}
          className={clsx('touch-target h-8 rounded-md px-3 transition-colors', value === s ? 'bg-card font-medium text-ink shadow-xs' : 'text-muted')}
        >
          {s === 'apps' ? t.squad.byApps : t.squad.byGoals}
        </button>
      ))}
    </div>
  );
}

/* ---------- Page ---------- */

function SquadSkeleton() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label={t.squad.loading}>
      <Skeleton className="h-24 rounded-card" />
      <Skeleton className="h-11 w-72 rounded-full" />
      <Skeleton className="h-[28rem] rounded-card" />
    </div>
  );
}

export function SquadPage() {
  const club = useSelectedClub();
  const season = useCurrentSeason();
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();
  const query = useSquadReport(club.id, season);
  const report = query.data?.data;

  const location = useLocation();
  const navigate = useNavigate();

  // La fiche ouverte vit dans l'URL (?j=) : le bouton retour du téléphone la referme.
  const openId = params.get('j');
  const openPlayer = report?.players.find((p) => p.id === openId) ?? null;
  const openSheet = (id: string) => {
    const p = new URLSearchParams(params);
    p.set('j', id);
    setParams(p, { state: { sheet: true } });
  };
  const closeSheet = () => {
    // Ouverte depuis la liste : on revient en arrière. Ouverte par un lien direct : on retire juste le paramètre.
    if ((location.state as { sheet?: boolean } | null)?.sheet) {
      navigate(-1);
    } else {
      const p = new URLSearchParams(params);
      p.delete('j');
      setParams(p, { replace: true });
    }
  };

  const filterParam = params.get('p');
  const filter: Filter = isFilter(filterParam) ? filterParam : 'all';
  const sort: Sort = params.get('s') === 'goals' ? 'goals' : 'apps';

  // Les paramètres d'URL gardent le filtre et le tri au retour d'une autre page.
  const update = (next: { p?: Filter; s?: Sort }) => {
    const p = new URLSearchParams(params);
    if (next.p) p.set('p', next.p);
    if (next.s) p.set('s', next.s);
    setParams(p, { replace: true });
  };

  const groups = useMemo(() => {
    if (!report) return [];
    const sorted = [...report.players].sort((a, b) =>
      sort === 'goals' ? b.goals - a.goals || played(b) - played(a) : played(b) - played(a) || b.starts - a.starts || b.goals - a.goals,
    );
    const keys: Array<Position | 'none'> = filter === 'all' ? [...POSITIONS, 'none'] : [filter];
    return keys.map((key) => ({ key, players: sorted.filter((p) => (p.position ?? 'none') === key) })).filter((g) => g.players.length > 0 || filter !== 'all');
  }, [report, filter, sort]);

  let body: ReactNode;
  if (query.isPending) {
    body = <SquadSkeleton />;
  } else if (query.isError || !report) {
    body = (
      <Card title={t.squad.loadError}>
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      </Card>
    );
  } else if (report.players.length === 0) {
    body = (
      <Card>
        <EmptyState>{t.squad.noLineups}</EmptyState>
      </Card>
    );
  } else {
    const used = report.players.filter((p) => played(p) > 0).length;
    const scorers = report.players.filter((p) => p.goals > 0).length;
    body = (
      <>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line">
          <div className="flex flex-col-reverse gap-1.5 bg-card px-4 py-3.5 sm:px-5">
            <dt className="text-[0.75rem] text-muted">{t.squad.used}</dt>
            <dd className="figure text-[1.9rem]">{used}</dd>
          </div>
          <div className="flex flex-col-reverse gap-1.5 bg-card px-4 py-3.5 sm:px-5">
            <dt className="text-[0.75rem] text-muted">{t.squad.scorers}</dt>
            <dd className="figure text-[1.9rem]">{scorers}</dd>
          </div>
        </dl>
        <PositionFilter value={filter} onChange={(p) => update({ p })} />
        {/* Desktop : un seul tableau, une colonne par chiffre. */}
        <div className="hidden xl:block">
          <SquadTable
            groups={groups}
            sort={sort}
            onSort={(s) => update({ s })}
            openFor={(p) => (hasProfile(p) ? () => openSheet(p.id) : undefined)}
            showGroupRows={filter === 'all'}
          />
        </div>
        {/* Téléphone et tablette : une liste par poste. */}
        <div className="flex flex-col gap-6 xl:hidden">
          {groups.map((g, i) => (
            <Card
              key={g.key}
              title={g.key === 'none' ? t.squad.positions.none : t.squad.positions[g.key]}
              action={i === 0 ? <SortToggle value={sort} onChange={(s) => update({ s })} /> : undefined}
              flush
            >
              {g.players.length === 0 ? (
                <div className="px-4 py-3 sm:px-5">
                  <EmptyState>{t.squad.noPlayer}</EmptyState>
                </div>
              ) : (
                <ul className="@container divide-y divide-line">
                  {g.players.map((p) => (
                    <PlayerRow key={p.id} player={p} onOpen={hasProfile(p) ? () => openSheet(p.id) : undefined} />
                  ))}
                </ul>
              )}
            </Card>
          ))}
        </div>
      </>
    );
  }

  return (
    <Page
      title={t.nav.squad}
      subtitle={
        report && report.matchesWithLineups > 0
          ? report.matchesWithLineups === report.matchesPlayed
            ? t.squad.subtitle(report.matchesWithLineups)
            : t.squad.partial(report.matchesWithLineups, report.matchesPlayed)
          : null
      }
    >
      {body}
      {openPlayer && report && <PlayerSheet key={openPlayer.id} player={openPlayer} matches={report.matchesWithLineups} onClose={closeSheet} />}
    </Page>
  );
}
