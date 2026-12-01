import type { Fixture, TeamRef } from '@shared/domain';

/**
 * Image de partage d'un match (1080 × 1350, le format portrait des messageries et des stories).
 * Toujours en thème clair : l'image doit rester lisible dans n'importe quelle conversation.
 * Les écussons viennent de CDN qui autorisent le CORS ; s'ils ne chargent pas, on dessine les initiales.
 */

const W = 1080;
const H = 1350;
const FONT = '"Geist Variable", ui-sans-serif, system-ui, sans-serif';

const C = {
  bg: '#f5f6f8',
  card: '#ffffff',
  line: '#e4e7ec',
  ink: '#0b1220',
  muted: '#5b6576',
  subtle: '#677181',
  faint: '#98a1ae',
  live: '#e11d48',
  chip: '#f1f3f6',
};

export interface ShareCardLabels {
  /** Ligne au-dessus du score (« Terminé », « En direct », date du match à venir…). */
  status: string;
  /** Mise en avant du direct : la ligne de statut passe dans la couleur du direct. */
  live: boolean;
  /** Ligne sous le score (tirs au but), ou null. */
  detail: string | null;
  /** Grand texte central quand il n'y a pas de score (heure du coup d'envoi, « Reporté »). */
  centre: string | null;
  /** Mention en pied d'image : « Powered by SportScore » ou l'avertissement de démo. */
  footer: string | null;
  competition: string;
}

export interface ShareCardTheme {
  accent: string;
  band: [string, string];
}

/** Couleurs du club favori en thème clair, lues sur les variables posées par ThemeContext. */
export function readClubTheme(): ShareCardTheme {
  const s = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => s.getPropertyValue(name).trim() || fallback;
  return {
    accent: v('--club-accent-light', C.ink),
    band: [v('--club-band-1-light', C.ink), v('--club-band-2-light', C.faint)],
  };
}

function loadImage(src: string | null): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 5000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function setFont(ctx: CanvasRenderingContext2D, weight: number, size: number, tracking = 0) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  // letterSpacing n'existe pas partout (Safari récent seulement) : sans lui, le texte reste correct.
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${tracking}px`;
}

/** Coupe un texte en au plus `maxLines` lignes, la dernière terminée par « … » si besoin. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !current) current = next;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = `${kept[maxLines - 1]} ${lines.slice(maxLines).join(' ')}`;
  while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) last = last.slice(0, -1);
  kept[maxLines - 1] = `${last.trimEnd()}…`;
  return kept;
}

function initials(name: string): string {
  return name
    .replace(/^(FC|CF|CD|UD|SD|AC|AS|SS|SC|RC|Real|Club)\s+/i, '')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 3)
    .toUpperCase();
}

function drawCrest(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, team: TeamRef, cx: number, top: number, size: number) {
  if (img && img.naturalWidth > 0) {
    const ratio = Math.min(size / img.naturalWidth, size / img.naturalHeight);
    const w = img.naturalWidth * ratio;
    const h = img.naturalHeight * ratio;
    ctx.drawImage(img, cx - w / 2, top + (size - h) / 2, w, h);
    return;
  }
  ctx.beginPath();
  ctx.arc(cx, top + size / 2, size * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = C.chip;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = C.line;
  ctx.stroke();
  setFont(ctx, 600, size * 0.26);
  ctx.fillStyle = C.muted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initials(team.name), cx, top + size / 2);
  ctx.textBaseline = 'alphabetic';
}

/** Le cadre de but de la marque (proportions réelles 3:1) et le mot-symbole « stativo ». */
function drawWordmark(ctx: CanvasRenderingContext2D, x: number, baseline: number) {
  const s = 3.2; // échelle du tracé SVG 30 × 12
  const top = baseline - 12 * s + 2;
  ctx.save();
  ctx.strokeStyle = C.ink;
  ctx.lineJoin = 'miter';
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.moveTo(x + 3 * s, top + 10.6 * s);
  ctx.lineTo(x + 3 * s, top + 2.2 * s);
  ctx.lineTo(x + 27 * s, top + 2.2 * s);
  ctx.lineTo(x + 27 * s, top + 10.6 * s);
  ctx.stroke();
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = 1.4 * s;
  ctx.beginPath();
  ctx.moveTo(x, top + 10.6 * s);
  ctx.lineTo(x + 30 * s, top + 10.6 * s);
  ctx.stroke();
  ctx.restore();
  setFont(ctx, 600, 46, -2);
  ctx.fillStyle = C.ink;
  ctx.textAlign = 'left';
  ctx.fillText('stativo', x + 30 * s + 18, baseline);
}

function hexToRgba(hex: string, alpha: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return `rgba(11, 18, 32, ${alpha})`;
  const n = parseInt(m[1]!, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

export async function renderShareCard(fixture: Fixture, favouriteId: string, labels: ShareCardLabels, theme: ShareCardTheme): Promise<Blob> {
  const [homeImg, awayImg] = await Promise.all([loadImage(fixture.home.logo), loadImage(fixture.away.logo), document.fonts?.ready]);
  await Promise.all([300, 500, 600].map((w) => document.fonts?.load(`${w} 40px ${FONT}`)).filter(Boolean));

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');

  // Fond et carte, avec la bande aux couleurs du club en haut et un léger lavis de sa couleur.
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  const card = { x: 56, y: 56, w: W - 112, h: H - 112 };
  ctx.save();
  roundRect(ctx, card.x, card.y, card.w, card.h, 56);
  ctx.fillStyle = C.card;
  ctx.fill();
  ctx.clip();
  const wash = ctx.createLinearGradient(0, card.y, 0, card.y + 720);
  wash.addColorStop(0, hexToRgba(theme.accent, 0.07));
  wash.addColorStop(1, hexToRgba(theme.accent, 0));
  ctx.fillStyle = wash;
  ctx.fillRect(card.x, card.y, card.w, 720);
  ctx.fillStyle = theme.band[0];
  ctx.fillRect(card.x, card.y, card.w * 0.7, 14);
  ctx.fillStyle = theme.band[1];
  ctx.fillRect(card.x + card.w * 0.7, card.y, card.w * 0.3, 14);
  ctx.restore();
  roundRect(ctx, card.x, card.y, card.w, card.h, 56);
  ctx.lineWidth = 2;
  ctx.strokeStyle = C.line;
  ctx.stroke();

  const cx = W / 2;
  ctx.textAlign = 'center';

  // Compétition.
  setFont(ctx, 500, 36);
  ctx.fillStyle = C.muted;
  ctx.fillText(wrap(ctx, labels.competition, card.w - 160, 1)[0] ?? '', cx, 196);

  // Écussons et noms.
  const crest = 236;
  const sides = [
    { team: fixture.home, img: homeImg, x: cx - 236 },
    { team: fixture.away, img: awayImg, x: cx + 236 },
  ];
  for (const side of sides) {
    drawCrest(ctx, side.img, side.team, side.x, 272, crest);
    const mine = side.team.id === favouriteId;
    setFont(ctx, mine ? 600 : 500, 44, -0.5);
    ctx.fillStyle = mine ? C.ink : hexToRgba(C.ink, 0.8);
    ctx.textAlign = 'center';
    wrap(ctx, side.team.name, 400, 2).forEach((line, i) => ctx.fillText(line, side.x, 580 + i * 54));
  }

  // Statut, puis le score ou l'heure.
  setFont(ctx, 500, 38);
  ctx.fillStyle = labels.live ? C.live : C.muted;
  ctx.fillText(labels.status, cx, 790);

  const started = fixture.status !== 'scheduled' && fixture.score.home !== null && fixture.score.away !== null;
  if (started) {
    setFont(ctx, 300, 250, -10);
    const home = String(fixture.score.home);
    const away = String(fixture.score.away);
    const gap = 70;
    ctx.fillStyle = C.ink;
    ctx.textAlign = 'right';
    ctx.fillText(home, cx - gap, 1010);
    ctx.textAlign = 'left';
    ctx.fillText(away, cx + gap, 1010);
    ctx.textAlign = 'center';
    ctx.fillStyle = C.faint;
    setFont(ctx, 300, 160);
    ctx.fillText('–', cx, 985);
  } else if (labels.centre) {
    setFont(ctx, 300, labels.centre.length > 6 ? 110 : 200, labels.centre.length > 6 ? -3 : -8);
    ctx.fillStyle = C.ink;
    ctx.fillText(labels.centre, cx, 990);
  }
  if (labels.detail) {
    setFont(ctx, 500, 34);
    ctx.fillStyle = C.muted;
    ctx.fillText(labels.detail, cx, 1070);
  }

  // Pied : la marque à gauche, la mention de la source (ou l'avertissement de démo) à droite.
  ctx.fillStyle = C.line;
  ctx.fillRect(card.x + 64, 1150, card.w - 128, 2);
  drawWordmark(ctx, card.x + 64, 1222);
  if (labels.footer) {
    setFont(ctx, 500, 26);
    ctx.fillStyle = C.subtle;
    ctx.textAlign = 'right';
    ctx.fillText(wrap(ctx, labels.footer, 460, 1)[0] ?? '', card.x + card.w - 64, 1214);
  }

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/png'));
}
