import type { PlayerStats, SquadPlayer } from '@shared/domain';
import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { ClubLogo } from '@/components/common/ClubLogo';
import { EmptyState, ErrorState, Skeleton } from '@/components/common/States';
import { usePlayerProfile } from '@/hooks/useFootballData';
import { useI18n } from '@/i18n';

function Tile({ value, label, note }: { value: ReactNode; label: string; note?: string | null }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 bg-card px-3.5 py-3">
      <span className="figure text-[1.6rem]">{value}</span>
      <span className="text-[0.75rem] text-muted">{label}</span>
      {note && <span className="text-[0.7rem] text-ink/80">{note}</span>}
    </div>
  );
}

/** Un chiffre absent s'affiche en tiret : jamais de faux zéro. */
const show = (v: number | null) => v ?? '–';

function DetailedStats({ stats }: { stats: PlayerStats }) {
  const { t } = useI18n();
  // Le pourcentage n'est calculé que si les deux chiffres existent.
  const accuracy = stats.passes && stats.accuratePasses !== null ? Math.round((stats.accuratePasses / stats.passes) * 100) : null;
  return (
    <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-card border border-line bg-line">
      <Tile value={show(stats.matches)} label={t.player.matches} />
      <Tile value={show(stats.minutes)} label={t.player.minutes} />
      <Tile value={show(stats.goals)} label={t.player.goals} />
      <Tile value={show(stats.assists)} label={t.player.assists} />
      <Tile value={show(stats.shots)} label={t.player.shots} note={stats.shotsOnTarget !== null ? t.player.onTarget(stats.shotsOnTarget) : null} />
      <Tile value={show(stats.keyPasses)} label={t.player.keyPasses} />
      <Tile value={show(stats.passes)} label={t.player.passes} note={accuracy !== null ? t.player.accuracy(accuracy) : null} />
      <Tile value={show(stats.dribbles)} label={t.player.dribbles} />
      <Tile value={show(stats.tackles)} label={t.player.tackles} />
    </dl>
  );
}

interface Props {
  player: SquadPlayer;
  /** Nombre de matchs analysés pour l'effectif, rappelé dans le titre de la première section. */
  matches: number;
  onClose: () => void;
}

/**
 * Fiche joueur : ce que disent les compositions récentes (toujours disponible), puis les
 * statistiques détaillées de la source pour une compétition, chargées à l'ouverture.
 */
export function PlayerSheet({ player, matches, onClose }: Props) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);
  const profile = usePlayerProfile(player.id);
  const data = profile.data?.data;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // showModal donne le piège de focus, la touche Échap et le fond assombri sans rien réinventer.
    if (!dialog.open) dialog.showModal();
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, []);

  const subtitle = [player.number !== null ? t.player.number(player.number) : null, player.position ? t.player.position[player.position] : null]
    .filter(Boolean)
    .join(', ');

  return (
    <dialog
      ref={ref}
      className="sheet m-0 mt-auto max-h-[88dvh] w-full max-w-none overflow-y-auto rounded-t-[1.75rem] border border-line bg-bg p-0 text-ink shadow-hero backdrop:bg-black/45 sm:m-auto sm:max-w-lg sm:rounded-[1.75rem]"
      aria-labelledby="player-sheet-title"
      onClose={onClose}
      // Un clic sur le fond (hors du contenu) ferme la fiche, comme sur iOS.
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
    >
      <div className="flex flex-col gap-6 px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto h-1 w-10 rounded-full bg-line sm:hidden" aria-hidden="true" />
        <header className="flex items-center gap-4">
          <ClubLogo src={data?.photo ?? null} name={player.name} className="size-16 rounded-full bg-card-hi" />
          <div className="min-w-0 flex-1">
            <h2 id="player-sheet-title" className="text-xl leading-tight font-semibold tracking-[-0.02em]">
              {player.name}
            </h2>
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="grid size-11 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-card-hi hover:text-ink"
            aria-label={t.player.close}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </header>

        <section>
          <h3 className="mb-2 px-1 text-[0.8rem] text-muted">{t.player.recent(matches)}</h3>
          <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-card border border-line bg-line">
            <Tile value={player.starts} label={t.player.starts} />
            <Tile value={player.cameOn} label={t.player.cameOn} />
            <Tile value={player.goals} label={t.player.goals} />
          </dl>
        </section>

        <section aria-busy={profile.isPending}>
          {profile.isPending ? (
            <div aria-label={t.player.loading}>
              <Skeleton className="mb-2 h-4 w-48 rounded" />
              <Skeleton className="h-60 rounded-card" />
            </div>
          ) : profile.isError ? (
            <ErrorState compact error={profile.error} onRetry={() => void profile.refetch()} />
          ) : data?.stats && data.competition ? (
            <>
              <h3 className="mb-2 px-1 text-[0.8rem] text-muted">{t.player.detailed(data.competition)}</h3>
              <DetailedStats stats={data.stats} />
              <p className="mt-2 px-1 text-[0.75rem] text-subtle">{t.player.detailedHint}</p>
            </>
          ) : (
            <EmptyState>{t.player.noStats}</EmptyState>
          )}
        </section>
      </div>
    </dialog>
  );
}
