import type { Fixture } from '@shared/domain';
import { isLive } from '@shared/domain';
import { Share } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useProviderInfo } from '@/hooks/useFootballData';
import { useI18n } from '@/i18n';
import { readClubTheme, renderShareCard, type ShareCardLabels } from '@/services/shareCard';
import { formatDate, formatTime } from '@/utils/format';

type State = 'idle' | 'working' | 'saved' | 'error';

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Partage un match : une image (score, ou date et heure s'il est à venir) et une phrase avec le lien de la page.
 * L'image est préparée dès l'affichage, pour que le partage parte directement du geste de l'utilisateur
 * (Safari refuse `navigator.share` après une attente). Sans partage natif, l'image est téléchargée et le texte copié.
 */
export function ShareMatchButton({ fixture, favouriteId }: { fixture: Fixture; favouriteId: string }) {
  const { t } = useI18n();
  const { data: provider } = useProviderInfo();
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<State>('idle');

  const { labels, text } = useMemo(() => {
    const f = fixture;
    // En français et en espagnol, le jour prend une majuscule seulement en début de ligne (sur l'image).
    const dayText = formatDate(f.kickoff, { weekday: 'long', day: 'numeric', month: 'long' });
    const day = capitalize(dayText);
    const started = f.status !== 'scheduled' && f.score.home !== null && f.score.away !== null;
    let status = day;
    let centre: string | null = null;
    if (isLive(f.status)) status = f.status === 'halftime' ? t.common.halfTime : f.minute !== null ? `${t.common.live} ${f.minute}'` : t.common.live;
    else if (f.status === 'finished') status = `${t.common.fullTime}, ${dayText}`;
    else if (f.status === 'postponed' || f.status === 'cancelled') centre = t.match.status[f.status];
    else if (f.status === 'scheduled') centre = formatTime(f.kickoff);
    else status = t.match.status.unknown;

    const competition = f.competition.round ? `${f.competition.name}, ${f.competition.round}` : f.competition.name;
    const footer = provider?.isDemo ? `${t.demo.short}, ${t.demo.long}` : (provider?.attribution?.text ?? null);
    const labels: ShareCardLabels = {
      status,
      live: isLive(f.status),
      centre,
      detail: f.penalties ? t.match.penalties(f.penalties.home, f.penalties.away) : null,
      footer,
      competition,
    };
    const line = started
      ? t.share.result(f.home.name, f.score.home!, f.score.away!, f.away.name)
      : t.share.upcoming(f.home.name, f.away.name, `${dayText}, ${formatTime(f.kickoff)}`);
    const demo = provider?.isDemo ? ` (${t.demo.short})` : '';
    return { labels, text: `${line}${demo}\n${competition}` };
  }, [fixture, provider, t]);

  const url = `${window.location.origin}/match/${encodeURIComponent(fixture.id)}`;
  const fileName = `stativo-${fixture.home.name}-${fixture.away.name}.png`.toLowerCase().replace(/[^a-z0-9.-]+/g, '-');

  // L'image suit le match : elle est refaite quand le score, le statut ou la minute changent (direct).
  useEffect(() => {
    let cancelled = false;
    setFile(null);
    renderShareCard(fixture, favouriteId, labels, readClubTheme())
      .then((blob) => {
        if (!cancelled) setFile(new File([blob], fileName, { type: 'image/png' }));
      })
      .catch(() => {
        // Pas d'image : le partage enverra seulement le texte et le lien.
      });
    return () => {
      cancelled = true;
    };
  }, [fixture, favouriteId, labels, fileName]);

  // Le message de confirmation ou d'erreur s'efface tout seul.
  useEffect(() => {
    if (state !== 'saved' && state !== 'error') return;
    const timer = window.setTimeout(() => setState('idle'), 3000);
    return () => window.clearTimeout(timer);
  }, [state]);

  const share = async () => {
    const message = `${text}\n${url}`;
    try {
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: message });
        return;
      }
      if (typeof navigator.share === 'function') {
        await navigator.share({ text, url });
        return;
      }
    } catch (e) {
      // L'utilisateur a fermé la feuille de partage : rien à signaler.
      if (e instanceof DOMException && e.name === 'AbortError') return;
      if (!(e instanceof DOMException && e.name === 'NotAllowedError')) {
        setState('error');
        return;
      }
    }
    // Pas de partage natif (ou refusé) : l'image est téléchargée et le texte copié.
    setState('working');
    try {
      if (file) {
        const href = URL.createObjectURL(file);
        const a = document.createElement('a');
        a.href = href;
        a.download = file.name;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(href), 1000);
      }
      await navigator.clipboard?.writeText(message);
      setState('saved');
    } catch {
      setState('error');
    }
  };

  const label = state === 'saved' ? t.share.saved : state === 'error' ? t.share.error : t.share.button;
  return (
    <button
      type="button"
      onClick={() => void share()}
      disabled={state === 'working'}
      className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-medium text-ink transition-colors hover:bg-card-hi disabled:opacity-60"
      aria-live="polite"
    >
      <Share className="size-4" aria-hidden="true" />
      {label}
    </button>
  );
}
