import type { Lineup, LineupPlayer, Position } from '@shared/domain';

/*
 * Placement d'une composition sur le terrain. La source ne donne que le poste de chaque
 * titulaire (gardien, défenseur, milieu, attaquant) : on place donc les joueurs par ligne,
 * jamais à un couloir précis qu'on aurait inventé.
 */

export interface PlacedPlayer {
  player: LineupPlayer;
  /** Position horizontale, de 0 (gauche) à 1 (droite). */
  x: number;
  /** Position verticale, de 0 (ligne médiane, en haut) à 1 (ligne de but, en bas). */
  y: number;
  /** Nombre de joueurs sur la même ligne : il fixe la place disponible pour chaque nom. */
  lineSize: number;
}

export interface PitchLayout {
  placed: PlacedPlayer[];
  /** Titulaires sans poste connu : listés à part plutôt que posés au hasard. */
  unplaced: LineupPlayer[];
}

const LINES: Position[] = ['GK', 'DEF', 'MID', 'FWD'];

/** Hauteur du gardien, puis bornes entre lesquelles les lignes de champ se répartissent. */
const GK_Y = 0.88;
const BACK_Y = 0.64;
const FRONT_Y = 0.13;

/** Null quand on ne peut rien placer : pas de gardien ni de ligne de champ identifiée. */
export function pitchLayout(lineup: Lineup): PitchLayout | null {
  const byLine = new Map<Position, LineupPlayer[]>(LINES.map((l) => [l, []]));
  const unplaced: LineupPlayer[] = [];
  for (const p of lineup.startXI) {
    if (p.position) byLine.get(p.position)!.push(p);
    else unplaced.push(p);
  }

  const outfield = (['DEF', 'MID', 'FWD'] as const).filter((l) => byLine.get(l)!.length > 0);
  if (outfield.length === 0) return null;

  const placed: PlacedPlayer[] = [];
  const spread = (players: LineupPlayer[], y: number) =>
    players.forEach((player, i) => placed.push({ player, x: (i + 1) / (players.length + 1), y, lineSize: players.length }));

  spread(byLine.get('GK')!, GK_Y);
  // Les lignes présentes se partagent l'espace, de la défense (en bas) à l'attaque (en haut).
  outfield.forEach((line, i) => {
    const y = outfield.length === 1 ? (BACK_Y + FRONT_Y) / 2 : BACK_Y - ((BACK_Y - FRONT_Y) * i) / (outfield.length - 1);
    spread(byLine.get(line)!, y);
  });

  return { placed, unplaced };
}
