import type { Lineup, LineupPlayer, MatchEvent, MatchEventType } from '../../../../shared/domain';
import { Rng } from './random';
import { pickLineup, type DemoPlayer } from './squads';
import { requireClub } from './world';

export interface SimulatedStats {
  possessionHome: number;
  shots: [number, number];
  shotsOnTarget: [number, number];
  corners: [number, number];
  fouls: [number, number];
}

export interface SimulatedMatch {
  /** Tous les événements des 90 minutes, triés par minute. */
  events: MatchEvent[];
  finalScore: { home: number; away: number };
  /** Résultat de la séance de tirs au but pour les matchs à élimination directe terminés à égalité. */
  penalties: { home: number; away: number } | null;
  stats: SimulatedStats;
  lineups: [Lineup, Lineup];
}

const toLineupPlayer = (p: DemoPlayer): LineupPlayer => ({
  id: p.id,
  name: p.name,
  number: p.number,
  position: p.position,
});

const ref = (p: DemoPlayer) => ({ id: p.id, name: p.name });

interface Pending {
  minute: number;
  side: 0 | 1;
  kind: 'goal' | 'penalty-goal' | 'own-goal' | 'missed-penalty' | 'yellow' | 'red' | 'sub';
}

export function simulateMatch(fixtureId: string, homeId: string, awayId: string, options: { knockout: boolean; neutral: boolean }): SimulatedMatch {
  const rng = new Rng(`match:${fixtureId}`);
  const home = requireClub(homeId);
  const away = requireClub(awayId);
  const ids = [homeId, awayId] as const;

  const homeAdv = options.neutral ? 0 : 0.25;
  const ratio = home.strength / away.strength;
  const lambdaHome = Math.max(0.2, 1.25 * Math.pow(ratio, 2.2) + homeAdv);
  const lambdaAway = Math.max(0.15, 1.05 * Math.pow(1 / ratio, 2.2));

  const goals: [number, number] = [Math.min(rng.poisson(lambdaHome), 7), Math.min(rng.poisson(lambdaAway), 7)];

  const pending: Pending[] = [];
  ([0, 1] as const).forEach((side) => {
    for (let i = 0; i < goals[side]; i++) {
      const roll = rng.next();
      const kind = roll < 0.1 ? 'penalty-goal' : roll < 0.14 ? 'own-goal' : 'goal';
      pending.push({ minute: rng.int(1, 90), side, kind });
    }
    if (rng.chance(0.06)) pending.push({ minute: rng.int(5, 88), side, kind: 'missed-penalty' });
    const yellows = Math.min(rng.poisson(1.7), 5);
    for (let i = 0; i < yellows; i++) pending.push({ minute: rng.int(8, 90), side, kind: 'yellow' });
    if (rng.chance(0.04)) pending.push({ minute: rng.int(30, 88), side, kind: 'red' });
    const subs = rng.int(3, 5);
    for (let i = 0; i < subs; i++) pending.push({ minute: rng.int(46, 86), side, kind: 'sub' });
  });

  // Traitement chronologique, pour qu'un joueur soit toujours sur le terrain quand il intervient.
  pending.sort((a, b) => a.minute - b.minute);

  const lineups = ids.map((id) => pickLineup(id, fixtureId));
  const onPitch = lineups.map((l) => [...l.startXI]);
  const bench = lineups.map((l) => [...l.bench]);
  const booked = [new Set<string>(), new Set<string>()];
  const subbedOn = [new Set<string>(), new Set<string>()];
  const events: MatchEvent[] = [];

  const scorerWeight = (p: DemoPlayer) => ({ GK: 0, DEF: 1, MID: 3, FWD: 6 })[p.position] * (p.quality / 80);

  for (const ev of pending) {
    const side = ev.side;
    const other = (1 - side) as 0 | 1;
    const pitch = onPitch[side]!;
    const outfield = pitch.filter((p) => p.position !== 'GK');
    if (outfield.length === 0) continue;

    const push = (type: MatchEventType, teamId: string, player: DemoPlayer | null, related: DemoPlayer | null) =>
      events.push({
        minute: ev.minute,
        extraMinute: null,
        type,
        teamId,
        player: player ? ref(player) : null,
        related: related ? ref(related) : null,
      });

    switch (ev.kind) {
      case 'goal': {
        const scorer = rng.weighted(outfield, scorerWeight);
        const mates = outfield.filter((p) => p.id !== scorer.id);
        const assist = mates.length > 0 && rng.chance(0.72) ? rng.weighted(mates, (p) => scorerWeight(p) + 1) : null;
        push('goal', ids[side], scorer, assist);
        break;
      }
      case 'penalty-goal':
      case 'missed-penalty':
        push(ev.kind, ids[side], rng.weighted(outfield, scorerWeight), null);
        break;
      case 'own-goal': {
        // Compté pour l'équipe qui en profite, mais le joueur appartient à l'adversaire.
        const defenders = onPitch[other]!.filter((p) => p.position === 'DEF' || p.position === 'MID');
        push('own-goal', ids[side], defenders.length ? rng.pick(defenders) : null, null);
        break;
      }
      case 'yellow': {
        const player = rng.pick(outfield);
        if (booked[side]!.has(player.id)) {
          push('second-yellow', ids[side], player, null);
          onPitch[side] = pitch.filter((p) => p.id !== player.id);
        } else {
          booked[side]!.add(player.id);
          push('yellow', ids[side], player, null);
        }
        break;
      }
      case 'red': {
        const player = rng.pick(outfield);
        push('red', ids[side], player, null);
        onPitch[side] = pitch.filter((p) => p.id !== player.id);
        break;
      }
      case 'sub': {
        const starters = outfield.filter((p) => !subbedOn[side]!.has(p.id));
        if (starters.length === 0) break;
        const pos = rng.pick(starters);
        const replacement = bench[side]!.find((p) => p.position === pos.position) ?? bench[side]!.find((p) => p.position !== 'GK');
        if (!replacement) break;
        bench[side] = bench[side]!.filter((p) => p.id !== replacement.id);
        subbedOn[side]!.add(replacement.id);
        onPitch[side] = [...pitch.filter((p) => p.id !== pos.id), replacement];
        push('substitution', ids[side], replacement, pos);
        break;
      }
    }
  }

  const finalScore = {
    home: events.filter((e) => e.teamId === homeId && isGoal(e.type)).length,
    away: events.filter((e) => e.teamId === awayId && isGoal(e.type)).length,
  };

  let penalties: SimulatedMatch['penalties'] = null;
  if (options.knockout && finalScore.home === finalScore.away) {
    const a = rng.int(3, 5);
    let b = rng.int(2, 5);
    if (a === b) b = a - 1;
    penalties = rng.chance(home.strength / (home.strength + away.strength))
      ? { home: Math.max(a, b), away: Math.min(a, b) }
      : { home: Math.min(a, b), away: Math.max(a, b) };
  }

  const possessionHome = Math.round(Math.min(72, Math.max(28, 50 + (home.strength - away.strength) * 0.9 + (options.neutral ? 0 : 3) + rng.int(-6, 6))));
  const shotsOnTarget: [number, number] = [finalScore.home + rng.poisson(lambdaHome * 1.8 + 1), finalScore.away + rng.poisson(lambdaAway * 1.8 + 1)];
  const stats: SimulatedStats = {
    possessionHome,
    shotsOnTarget,
    shots: [shotsOnTarget[0] + rng.poisson(6), shotsOnTarget[1] + rng.poisson(5)],
    corners: [rng.poisson(4 + lambdaHome), rng.poisson(3.5 + lambdaAway)],
    fouls: [rng.poisson(11), rng.poisson(12)],
  };

  const toLineup = (idx: 0 | 1): Lineup => ({
    teamId: ids[idx],
    formation: '4-3-3',
    coach: null,
    startXI: lineups[idx]!.startXI.map(toLineupPlayer),
    substitutes: lineups[idx]!.bench.map(toLineupPlayer),
  });

  return { events, finalScore, penalties, stats, lineups: [toLineup(0), toLineup(1)] };
}

export function isGoal(type: MatchEventType): boolean {
  return type === 'goal' || type === 'penalty-goal' || type === 'own-goal';
}
