import type { Lineup, LineupPlayer, Position } from '@shared/domain';
import { describe, expect, it } from 'vitest';
import { pitchLayout } from './lineupService';

const player = (n: number, position: Position | null): LineupPlayer => ({ id: `p${n}`, name: `Player ${n}`, number: n, position });
const lineup = (positions: Array<Position | null>): Lineup => ({
  teamId: 't',
  formation: null,
  coach: null,
  startXI: positions.map((p, i) => player(i + 1, p)),
  substitutes: [],
});

describe('pitchLayout', () => {
  it('places a 4-3-3 on four lines, goalkeeper at the bottom and forwards at the top', () => {
    const layout = pitchLayout(lineup(['GK', 'DEF', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'FWD', 'FWD', 'FWD']))!;
    const ys = [...new Set(layout.placed.map((p) => p.y))];
    expect(ys).toHaveLength(4);
    const y = (pos: Position) => layout.placed.find((p) => p.player.position === pos)!.y;
    expect(y('GK')).toBeGreaterThan(y('DEF'));
    expect(y('DEF')).toBeGreaterThan(y('MID'));
    expect(y('MID')).toBeGreaterThan(y('FWD'));
    expect(layout.unplaced).toEqual([]);
  });

  it('spreads a line evenly across the width', () => {
    const layout = pitchLayout(lineup(['GK', 'DEF', 'DEF', 'DEF', 'DEF', 'MID', 'FWD']))!;
    const xs = layout.placed.filter((p) => p.player.position === 'DEF').map((p) => p.x);
    expect(xs).toEqual([0.2, 0.4, 0.6, 0.8]);
    expect(layout.placed.find((p) => p.player.position === 'GK')!.x).toBe(0.5);
  });

  it('lists players without a position apart instead of guessing', () => {
    const layout = pitchLayout(lineup(['GK', 'DEF', 'MID', null]))!;
    expect(layout.unplaced.map((p) => p.id)).toEqual(['p4']);
    expect(layout.placed).toHaveLength(3);
  });

  it('gives up when no outfield line is known', () => {
    expect(pitchLayout(lineup([null, null, null]))).toBeNull();
    expect(pitchLayout(lineup(['GK', null]))).toBeNull();
  });
});
