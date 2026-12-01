import { describe, expect, it } from 'vitest';
import { BRAND_ACCENT_DARK, BRAND_ACCENT_LIGHT, contrast, hexToRgb, resolveClubTheme } from './color';

const white = hexToRgb('#FFFFFF')!;
const darkCard = hexToRgb('#151517')!;

describe('resolveClubTheme', () => {
  it('falls back to the brand ink without club colours', () => {
    const t = resolveClubTheme(null);
    expect([t.accentLight, t.accentDark]).toEqual([BRAND_ACCENT_LIGHT, BRAND_ACCENT_DARK]);
  });

  it('uses the navy of a white kit on light surfaces', () => {
    expect(resolveClubTheme({ primary: '#FFFFFF', secondary: '#1E2A5A', accent: '#C9A227' }).accentLight).toBe('#1E2A5A');
  });

  it('keeps every accent legible in both themes', () => {
    for (const colors of [
      { primary: '#004D98', secondary: '#A50044' },
      { primary: '#FACC15', secondary: '#111827' },
      { primary: '#6CABDD', secondary: '#1C2C5B' },
    ]) {
      const t = resolveClubTheme(colors);
      expect(contrast(hexToRgb(t.accentLight)!, white)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(hexToRgb(t.accentDark)!, darkCard)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps a dark red accent readable as small text on the club wash in dark mode', () => {
    const accent = hexToRgb(resolveClubTheme({ primary: '#C8102E', secondary: '#FFFFFF' }).accentDark)!;
    const wash = darkCard.map((v, i) => v + (accent[i]! - v) * 0.09) as [number, number, number];
    expect(contrast(accent, darkCard)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(accent, wash)).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps the main kit colour in dark mode instead of a third colour', () => {
    const t = resolveClubTheme({ primary: '#004D98', secondary: '#A50044', accent: '#EDBB00' });
    const [r, g, b] = hexToRgb(t.accentDark)!;
    expect(b).toBeGreaterThan(r);
    expect(b).toBeGreaterThan(g);
  });

  it('uses the brand ink for monochrome kits', () => {
    expect(resolveClubTheme({ primary: '#FFFFFF', secondary: '#000000' }).accentLight).toBe(BRAND_ACCENT_LIGHT);
  });
});

describe('club stripe colours', () => {
  it('skips a white kit colour on light surfaces', () => {
    const t = resolveClubTheme({ primary: '#FFFFFF', secondary: '#00529F', accent: '#FEBE10' });
    expect(t.bandLight[0]).toBe('#00529F');
    expect(t.bandLight).not.toContain('#FFFFFF');
  });

  it('keeps kit order when both colours are visible', () => {
    expect(resolveClubTheme({ primary: '#004D98', secondary: '#A50044' }).bandLight).toEqual(['#004D98', '#A50044']);
  });
});
