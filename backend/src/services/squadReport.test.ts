import { describe, expect, it } from 'vitest';
import type { FixtureDetail, LineupPlayer, MatchEvent } from '../../../shared/domain';
import { buildSquadReport } from './squadReport';

// Feuilles de match fictives : seules les formes comptent ici.
const p = (id: string, number: number, position: LineupPlayer['position'] = 'MID'): LineupPlayer => ({ id, name: id.replace('-', ' '), number, position });
const team = (id: string) => ({ id, name: id, shortName: null, logo: null });

function match(id: string, kickoff: string, starters: LineupPlayer[], subs: LineupPlayer[], events: MatchEvent[]): FixtureDetail {
  return {
    id,
    season: 2026,
    competition: { id: 'liga', name: 'Liga', type: 'league', logo: null, round: null },
    kickoff,
    status: 'finished',
    minute: null,
    venue: null,
    home: team('club'),
    away: team('rival'),
    score: { home: 1, away: 0 },
    penalties: null,
    events,
    lineups: [{ teamId: 'club', formation: null, coach: null, startXI: starters, substitutes: subs }],
    statistics: null,
  };
}

const ev = (type: MatchEvent['type'], player: string | null, related: string | null = null, teamId = 'club'): MatchEvent => ({
  minute: 10,
  extraMinute: null,
  type,
  teamId,
  player: player ? { id: player, name: player } : null,
  related: related ? { id: related, name: related } : null,
});

describe('buildSquadReport', () => {
  const m1 = match(
    'm1',
    '2026-10-01T18:00:00Z',
    [p('ana-keeper', 1, 'GK'), p('bo-striker', 9, 'FWD')],
    [p('cy-sub', 14)],
    [
      ev('goal', 'bo-striker'),
      // Remplacement sans identifiant : la source ne donne que le nom (ici avec un espace au lieu du tiret).
      { ...ev('substitution', null), player: { id: 'cy sub', name: 'cy sub' }, related: { id: 'bo striker', name: 'bo striker' } },
    ],
  );
  const m2 = match('m2', '2026-10-08T18:00:00Z', [p('ana-keeper', 1, 'GK'), p('cy-sub', 10)], [p('bo-striker', 9, 'FWD')], [ev('yellow', 'cy-sub')]);

  it('counts starts, appearances off the bench and unused subs', () => {
    const r = buildSquadReport([m1, m2], 'club');
    const byId = Object.fromEntries(r.players.map((x) => [x.id, x]));
    expect(byId['ana-keeper']).toMatchObject({ starts: 2, cameOn: 0, unusedSub: 0 });
    expect(byId['cy-sub']).toMatchObject({ starts: 1, cameOn: 1, unusedSub: 0, yellowCards: 1 });
    expect(byId['bo-striker']).toMatchObject({ starts: 1, cameOn: 0, unusedSub: 1, goals: 1 });
    expect(r.matchesWithLineups).toBe(2);
  });

  it('keeps the latest shirt number', () => {
    const r = buildSquadReport([m2, m1], 'club');
    expect(r.players.find((x) => x.id === 'cy-sub')?.number).toBe(10);
  });

  it('merges a player seen with and without a slug, keeping the slug', () => {
    const named = match('m6', '2026-10-20T18:00:00Z', [{ id: 'Dee Young', name: 'Dee Young', number: 30, position: 'DEF' }], [], []);
    const slugged = match('m7', '2026-10-27T18:00:00Z', [{ id: 'dee-young', name: 'Dee Young', number: 30, position: 'DEF' }], [], []);
    const r = buildSquadReport([slugged, named], 'club');
    expect(r.players).toHaveLength(1);
    expect(r.players[0]).toMatchObject({ id: 'dee-young', starts: 2 });
  });

  it('merges two spellings of a name that share a slug', () => {
    const short = match('m8', '2026-11-01T18:00:00Z', [{ id: 'eve-long-name', name: 'Eve Long', number: 41, position: 'DEF' }], [], []);
    const full = match('m9', '2026-11-08T18:00:00Z', [{ id: 'eve-long-name', name: 'Eve Long Name', number: 41, position: 'DEF' }], [], []);
    const r = buildSquadReport([short, full], 'club');
    expect(r.players).toHaveLength(1);
    expect(r.players[0]).toMatchObject({ name: 'Eve Long Name', starts: 2 });
  });

  it('leaves assists unavailable when the source never provides them', () => {
    expect(buildSquadReport([m1], 'club').players[0]?.assists).toBeNull();
    const withAssist = match('m3', '2026-10-15T18:00:00Z', [p('bo-striker', 9), p('cy-sub', 10)], [], [ev('goal', 'bo-striker', 'cy-sub')]);
    expect(buildSquadReport([withAssist], 'club').players.find((x) => x.id === 'cy-sub')?.assists).toBe(1);
  });

  it('ignores matches without the club lineup and unfinished matches', () => {
    const noLineup = { ...m1, id: 'm4', lineups: null };
    const upcoming = { ...m2, id: 'm5', status: 'scheduled' as const };
    const r = buildSquadReport([noLineup, upcoming, null], 'club');
    expect(r).toEqual({ matchesWithLineups: 0, matchesPlayed: 1, players: [] });
  });
});
