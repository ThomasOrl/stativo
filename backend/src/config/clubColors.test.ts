import { describe, expect, it } from 'vitest';
import { colorsForSportScoreTeam } from './clubColors';

const HEX = /^#[0-9A-F]{6}$/;

describe('colorsForSportScoreTeam', () => {
  it('gives colours to clubs of every browsable league', () => {
    for (const slug of ['rc-lens', 'newcastle-united', 'villarreal-cf', 'como', 'sc-freiburg', 'feyenoord']) {
      expect(colorsForSportScoreTeam(slug), slug).not.toBeNull();
    }
  });

  it('only holds six-digit upper-case hex colours', () => {
    for (const slug of ['rc-lens', 'aston-villa', 'willem-ii', 'liverpool']) {
      const c = colorsForSportScoreTeam(slug)!;
      for (const v of [c.primary, c.secondary, c.accent].filter(Boolean)) expect(v).toMatch(HEX);
    }
  });

  it('returns null for an unknown club', () => {
    expect(colorsForSportScoreTeam('not-a-club')).toBeNull();
  });
});
