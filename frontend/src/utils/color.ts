import type { ClubColors } from '@shared/domain';

type Rgb = [number, number, number];

/** The brand is ink and chalk, like a goal frame: it never competes with club colours. */
export const BRAND_ACCENT_LIGHT = '#0B1220';
export const BRAND_ACCENT_DARK = '#F5F5F7';
const LIGHT_SURFACE: Rgb = [255, 255, 255];
const DARK_SURFACE: Rgb = [21, 21, 23];
const INK: Rgb = [11, 18, 32];

export function hexToRgb(hex: string): Rgb | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1]!;
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const toHex = ([r, g, b]: Rgb) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();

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

/**
 * The club's main vivid colour (kit order: primary, secondary, accent), made
 * legible on `surface` by nudging it towards `towards` (black on light, white
 * on dark). Keeping kit order preserves identity: Barça stays blue in dark
 * mode instead of jumping to its third colour.
 */
function legibleAccent(colors: Rgb[], surface: Rgb, towards: Rgb, min: number): Rgb | null {
  const main = colors.find((c) => saturation(c) > 0.25);
  if (!main) return null;
  let rgb = main;
  for (let i = 0; i < 20 && contrast(rgb, surface) < min; i++) rgb = mix(rgb, towards, 0.08);
  return rgb;
}

const onColor = (rgb: Rgb) => (contrast(rgb, INK) >= contrast(rgb, [255, 255, 255]) ? '#0B1220' : '#FFFFFF');

export interface ResolvedClubTheme {
  primary: string;
  secondary: string;
  /** Accent legible as text on white surfaces (≥ 4.5:1). */
  accentLight: string;
  onAccentLight: string;
  /** Accent legible on dark surfaces (≥ 3:1). */
  accentDark: string;
  onAccentDark: string;
  /** Two kit colours that stay visible as a stripe on each theme's surface. */
  bandLight: [string, string];
  bandDark: [string, string];
  /** Faint club tint of each theme's page background (header, browser bar). */
  tintLight: string;
  tintDark: string;
}

const LIGHT_BG: Rgb = [245, 246, 248];
const DARK_BG: Rgb = [0, 0, 0];

/**
 * Kit colours for a stripe, in kit order, skipping any colour that would
 * vanish on the surface (a white kit on a white card). Falls back to the
 * accent so the stripe never disappears.
 */
function bandColors(rgbs: Rgb[], surface: Rgb, accent: Rgb): [string, string] {
  const visible = rgbs.filter((c) => contrast(c, surface) >= 1.6);
  const first = visible[0] ?? accent;
  const second = visible.find((c) => c !== first) ?? first;
  return [toHex(first), toHex(second)];
}

/** `amount` of `color` over `base`, as an opaque hex (for <meta name="theme-color">). */
export function tint(color: string, base: Rgb, amount: number): string {
  const rgb = hexToRgb(color) ?? hexToRgb(BRAND_ACCENT_LIGHT)!;
  return toHex(mix(base, rgb, amount));
}

/**
 * Turns raw club colours into accents, stripes and tints that keep STATIVO
 * readable in both themes. Monochrome kits (white/black) take the brand ink.
 */
export function resolveClubTheme(colors: ClubColors | null | undefined): ResolvedClubTheme {
  const rgbs = colors
    ? [colors.primary, colors.secondary, colors.accent]
        .filter((c): c is string => Boolean(c))
        .map(hexToRgb)
        .filter((c): c is Rgb => c !== null)
    : [];

  const light = legibleAccent(rgbs, LIGHT_SURFACE, [0, 0, 0], 4.5) ?? hexToRgb(BRAND_ACCENT_LIGHT)!;
  const dark = legibleAccent(rgbs, DARK_SURFACE, [255, 255, 255], 3) ?? hexToRgb(BRAND_ACCENT_DARK)!;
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
    tintLight: tint(toHex(light), LIGHT_BG, 0.07),
    tintDark: tint(toHex(dark), DARK_BG, 0.12),
  };
}
