import { describe, expect, it } from 'vitest';
import { BRAND_ACCENT, contrast, hexToRgb, resolveClubTheme } from './color';

const surface = hexToRgb('#17253A')!;

describe('resolveClubTheme', () => {
  it('falls back to the STATIVO accent without club colours', () => {
    expect(resolveClubTheme(null).accent).toBe(BRAND_ACCENT);
  });

  it('uses the vivid gold for a white kit', () => {
    expect(resolveClubTheme({ primary: '#FFFFFF', secondary: '#1E2A5A', accent: '#C9A227' }).accent).toBe('#C9A227');
  });

  it('lightens a dark navy until it is legible on cards', () => {
    const { accent } = resolveClubTheme({ primary: '#004D98', secondary: '#A50044' });
    expect(contrast(hexToRgb(accent)!, surface)).toBeGreaterThanOrEqual(3);
  });

  it('keeps the brand accent for monochrome kits', () => {
    expect(resolveClubTheme({ primary: '#FFFFFF', secondary: '#000000' }).accent).toBe(BRAND_ACCENT);
  });
});
