import type { Player, Position } from '../../../../shared/domain';
import { Rng } from './random';
import { FOREIGN_NATIONALITIES, NAME_POOLS, requireClub } from './world';

export interface DemoPlayer extends Player {
  position: Position;
  /** Plus c'est haut, plus le joueur a de chances d'être titulaire et de marquer. */
  quality: number;
}

const SHAPE: Array<[Position, number[]]> = [
  ['GK', [1, 13, 25]],
  ['DEF', [2, 3, 4, 5, 12, 15, 22, 24]],
  ['MID', [6, 8, 10, 14, 16, 18, 20, 23]],
  ['FWD', [7, 9, 11, 17, 19]],
];

const cache = new Map<string, DemoPlayer[]>();

export function squadFor(clubId: string): DemoPlayer[] {
  const cached = cache.get(clubId);
  if (cached) return cached;

  const club = requireClub(clubId);
  const rng = new Rng(`squad:${clubId}`);
  const usedNames = new Set<string>();
  const players: DemoPlayer[] = [];

  for (const [position, numbers] of SHAPE) {
    numbers.forEach((number, idx) => {
      const foreign = rng.chance(0.3);
      const nationality = foreign ? rng.pick(FOREIGN_NATIONALITIES) : club.country;
      const pool = NAME_POOLS[foreign ? 'International' : club.country] ?? NAME_POOLS.International!;
      let name = '';
      do {
        name = `${rng.pick(pool.first)} ${rng.pick(pool.last)}`;
      } while (usedNames.has(name));
      usedNames.add(name);

      players.push({
        id: `${clubId}-p${number}`,
        name,
        number,
        position,
        nationality,
        photo: null,
        age: rng.int(18, 34),
        // Les premiers joueurs de chaque ligne sont les titulaires habituels.
        quality: Math.max(40, 92 - idx * 6 + rng.int(-4, 4)),
      });
    });
  }

  cache.set(clubId, players);
  return players;
}

/** Choisit un onze de départ en 4-3-3, avec un peu de rotation selon le match. */
export function pickLineup(clubId: string, seed: string): { startXI: DemoPlayer[]; bench: DemoPlayer[] } {
  const rng = new Rng(`lineup:${seed}:${clubId}`);
  const squad = squadFor(clubId);
  const need: Record<Position, number> = { GK: 1, DEF: 4, MID: 3, FWD: 3 };
  const startXI: DemoPlayer[] = [];

  for (const pos of ['GK', 'DEF', 'MID', 'FWD'] as Position[]) {
    const candidates = squad
      .filter((p) => p.position === pos)
      .map((p) => ({ p, score: p.quality + rng.int(-12, 12) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, need[pos])
      .map((c) => c.p);
    startXI.push(...candidates);
  }

  const starters = new Set(startXI.map((p) => p.id));
  const bench = squad
    .filter((p) => !starters.has(p.id))
    .sort((a, b) => b.quality - a.quality)
    .slice(0, 9);
  return { startXI, bench };
}
