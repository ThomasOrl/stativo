import type { ClubColors } from '@shared/domain';

type Rgb = [number, number, number];

/** La marque est encre et craie, comme un cadre de but : elle ne concurrence jamais les couleurs du club. */
export const BRAND_ACCENT_LIGHT = '#0B1220';
export const BRAND_ACCENT_DARK = '#F5F5F7';
const LIGHT_SURFACE: Rgb = [255, 255, 255];
const DARK_SURFACE: Rgb = [21, 21, 23];
const INK: Rgb = [11, 18, 32];
/** Contraste minimal d'un texte courant (WCAG AA). */
const TEXT_CONTRAST = 4.5;
/** Parts d'accent dans `--club-wash` (sur la carte) et `--club-tint` (sur le fond), par thème : voir index.css. */
const WASH_LIGHT = 0.06;
const WASH_DARK = 0.09;
const TINT_LIGHT = 0.07;
const TINT_DARK = 0.12;

export function hexToRgb(hex: string): Rgb | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1]!;
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const toHex = ([r, g, b]: Rgb) =>
  '#' +
  [r, g, b]
    .map((v) => Math.round(v).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();

export function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

function saturation([r, g, b]: Rgb): number {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  if (max === min) return 0;
  const l = (max + min) / 2;
  return (max - min) / (1 - Math.abs(2 * l - 1));
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function toHsl([r, g, b]: Rgb): [number, number, number] {
  const [rr, gg, bb] = [r / 255, g / 255, b / 255];
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === rr ? ((gg - bb) / d + (gg < bb ? 6 : 0)) / 6 : max === gg ? ((bb - rr) / d + 2) / 6 : ((rr - gg) / d + 4) / 6;
  return [h, s, l];
}

function fromHsl([h, s, l]: [number, number, number]): Rgb {
  // Formule HSL → RGB standard (CSS Color 4).
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h * 12) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255)) as Rgb;
}

/**
 * La couleur vive principale du club (dans l'ordre du maillot : primaire, secondaire, accent),
 * rendue lisible en la fonçant (thème clair) ou en l'éclaircissant (thème sombre). Respecter
 * l'ordre du maillot préserve l'identité : le Barça reste bleu en thème sombre au lieu de basculer
 * sur sa troisième couleur.
 */
function legibleAccent(colors: Rgb[], direction: 'darker' | 'lighter', backgrounds: (accent: Rgb) => Rgb[]): Rgb | null {
  // Une couleur peu saturée (blanc, noir, gris) ne dit rien du club : on prend la première vraiment vive.
  const main = colors.find((c) => saturation(c) > 0.25);
  if (!main) return null;
  // L'accent sert de texte (titres, onglet actif) : 4,5:1 sur chaque fond où il se pose, y compris
  // les fonds teintés par l'accent lui-même (voile des cartes vedettes, teinte de l'en-tête).
  const legible = (c: Rgb) => backgrounds(c).every((bg) => contrast(c, bg) >= TEXT_CONTRAST);
  // On ne change que la luminosité, par petits pas, en gardant teinte et saturation : un bleu ciel
  // devient un bleu franc au lieu d'un gris-bleu (ce que donnerait un mélange avec du noir).
  const [h, s, l0] = toHsl(main);
  const step = direction === 'darker' ? -0.02 : 0.02;
  let rgb = main;
  for (let l = l0; l > 0 && l < 1 && !legible(rgb);) {
    l = Math.min(1, Math.max(0, l + step));
    rgb = fromHsl([h, s, l]);
  }
  return rgb;
}

const onColor = (rgb: Rgb) => (contrast(rgb, INK) >= contrast(rgb, [255, 255, 255]) ? '#0B1220' : '#FFFFFF');

export interface ResolvedClubTheme {
  primary: string;
  secondary: string;
  /** Accent lisible comme texte sur la carte claire et son voile club (contraste ≥ 4,5:1). */
  accentLight: string;
  onAccentLight: string;
  /** Accent lisible comme texte sur la carte sombre et son voile club (contraste ≥ 4,5:1). */
  accentDark: string;
  onAccentDark: string;
  /** Deux couleurs du maillot qui restent visibles en liseré sur la surface de chaque thème. */
  bandLight: [string, string];
  bandDark: [string, string];
  /** Légère teinte du club sur le fond de page de chaque thème (en-tête, barre du navigateur). */
  tintLight: string;
  tintDark: string;
}

const LIGHT_BG: Rgb = [245, 246, 248];
const DARK_BG: Rgb = [0, 0, 0];

/**
 * Couleurs du maillot pour un liseré, dans l'ordre du maillot, en sautant celles qui
 * disparaîtraient sur la surface (un maillot blanc sur une carte blanche). Retombe sur
 * l'accent pour que le liseré ne disparaisse jamais.
 */
function bandColors(rgbs: Rgb[], surface: Rgb, accent: Rgb): [string, string] {
  const visible = rgbs.filter((c) => contrast(c, surface) >= 1.6);
  const first = visible[0] ?? accent;
  const second = visible.find((c) => c !== first) ?? first;
  return [toHex(first), toHex(second)];
}

/** `amount` de `color` posé sur `base`, en hexadécimal opaque (pour <meta name="theme-color">). */
export function tint(color: string, base: Rgb, amount: number): string {
  const rgb = hexToRgb(color) ?? hexToRgb(BRAND_ACCENT_LIGHT)!;
  return toHex(mix(base, rgb, amount));
}

/**
 * Transforme les couleurs brutes du club en accents, liserés et teintes qui gardent Stativo
 * lisible dans les deux thèmes. Les maillots monochromes (blanc/noir) prennent l'encre de la marque.
 */
export function resolveClubTheme(colors: ClubColors | null | undefined): ResolvedClubTheme {
  const rgbs = colors
    ? [colors.primary, colors.secondary, colors.accent]
        .filter((c): c is string => Boolean(c))
        .map(hexToRgb)
        .filter((c): c is Rgb => c !== null)
    : [];

  const light =
    legibleAccent(rgbs, 'darker', (c) => [LIGHT_SURFACE, mix(LIGHT_SURFACE, c, WASH_LIGHT), mix(LIGHT_BG, c, TINT_LIGHT)]) ?? hexToRgb(BRAND_ACCENT_LIGHT)!;
  const dark =
    legibleAccent(rgbs, 'lighter', (c) => [DARK_SURFACE, mix(DARK_SURFACE, c, WASH_DARK), mix(DARK_BG, c, TINT_DARK)]) ?? hexToRgb(BRAND_ACCENT_DARK)!;
  const kit = rgbs.length ? rgbs : [hexToRgb(BRAND_ACCENT_LIGHT)!, hexToRgb(BRAND_ACCENT_DARK)!];

  return {
    primary: colors?.primary ?? BRAND_ACCENT_LIGHT,
    secondary: colors?.secondary ?? BRAND_ACCENT_DARK,
    accentLight: toHex(light),
    onAccentLight: onColor(light),
    accentDark: toHex(dark),
    onAccentDark: onColor(dark),
    bandLight: bandColors(kit, LIGHT_SURFACE, light),
    bandDark: bandColors(kit, DARK_SURFACE, dark),
    tintLight: tint(toHex(light), LIGHT_BG, TINT_LIGHT),
    tintDark: tint(toHex(dark), DARK_BG, TINT_DARK),
  };
}
