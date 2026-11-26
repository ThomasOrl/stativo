import type { ClubColors } from '@shared/domain';

type Rgb = [number, number, number];

export const BRAND_ACCENT = '#4DA3FF';
export const BRAND_ACCENT_2 = '#7CC4FF';
/** Card background the accent must stay legible against. */
const SURFACE = '#17253A';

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

export interface ResolvedClubTheme {
  primary: string;
  secondary: string;
  /** Legible accent on dark surfaces (≥ 3:1 against cards). */
  accent: string;
  onAccent: string;
}

/**
 * Turns raw club colours into a theme that keeps STATIVO readable:
 * picks the most vivid club colour that contrasts with the dark surface,
 * lightening it if necessary, and falls back to the brand blue.
 */
export function resolveClubTheme(colors: ClubColors | null | undefined): ResolvedClubTheme {
  const surface = hexToRgb(SURFACE)!;
  const brand: ResolvedClubTheme = { primary: BRAND_ACCENT, secondary: BRAND_ACCENT_2, accent: BRAND_ACCENT, onAccent: '#0B1220' };
  if (!colors) return brand;

  const candidates = [colors.primary, colors.secondary, colors.accent]
    .filter((c): c is string => Boolean(c))
    .map((hex) => ({ hex, rgb: hexToRgb(hex) }))
    .filter((c): c is { hex: string; rgb: Rgb } => c.rgb !== null);
  if (candidates.length === 0) return brand;

  const vivid = candidates.filter((c) => saturation(c.rgb) > 0.3);
  let accentRgb: Rgb | null = vivid.find((c) => contrast(c.rgb, surface) >= 3)?.rgb ?? null;

  if (!accentRgb && vivid[0]) {
    // Lighten the main vivid colour until it reads on the dark surface.
    let rgb = vivid[0].rgb;
    for (let i = 0; i < 12 && contrast(rgb, surface) < 3; i++) rgb = mix(rgb, [255, 255, 255], 0.12);
    accentRgb = rgb;
  }
  if (!accentRgb) {
    // Monochrome kits (white/black): keep the STATIVO accent.
    accentRgb = hexToRgb(BRAND_ACCENT)!;
  }

  const onAccent = contrast(accentRgb, [11, 18, 32]) >= contrast(accentRgb, [255, 255, 255]) ? '#0B1220' : '#FFFFFF';
  return {
    primary: colors.primary,
    secondary: colors.secondary,
    accent: toHex(accentRgb),
    onAccent,
  };
}
