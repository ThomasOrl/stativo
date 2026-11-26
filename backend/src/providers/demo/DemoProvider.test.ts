import { describe, expect, it } from 'vitest';
import { DemoProvider, matchClock } from './DemoProvider';

describe('matchClock', () => {
  const kickoff = new Date('2026-11-26T20:00:00Z');
  const at = (min: number) => matchClock(kickoff, new Date(kickoff.getTime() + min * 60_000));

  it('follows two halves and a break', () => {
    expect(at(-1).status).toBe('scheduled');
    expect(at(10)).toMatchObject({ status: 'live', minute: 11 });
    expect(at(50).status).toBe('halftime');
    expect(at(70)).toMatchObject({ status: 'live', minute: 54 });
    expect(at(120).status).toBe('finished');
  });
});

describe('DemoProvider', () => {
  const now = new Date('2026-11-26T19:00:00Z');
  const provider = new DemoProvider({ now: () => now });

  it('never reveals a score before kick-off', async () => {
    const fixtures = await provider.getClubFixtures('demo-valdeluna', 2026);
    for (const f of fixtures.filter((x) => x.status === 'scheduled')) expect(f.score).toEqual({ home: null, away: null });
    expect(fixtures.every((f) => f.home.id === 'demo-valdeluna' || f.away.id === 'demo-valdeluna')).toBe(true);
  });

  it('scores equal the goal events of finished matches', async () => {
    const fixtures = await provider.getClubFixtures('demo-northbridge', 2026);
    const done = fixtures.find((f) => f.status === 'finished')!;
    const detail = (await provider.getFixture(done.id))!;
    const goals = detail.events!.filter((e) => ['goal', 'penalty-goal', 'own-goal'].includes(e.type));
    expect(goals.filter((e) => e.teamId === done.home.id).length).toBe(done.score.home);
    expect(goals.filter((e) => e.teamId === done.away.id).length).toBe(done.score.away);
  });

  it('only lists fictional league clubs in search', async () => {
    const clubs = await provider.searchClubs('');
    expect(clubs).toHaveLength(20);
    expect(clubs.every((c) => c.id.startsWith('demo-'))).toBe(true);
  });
});

describe('DemoProvider leagues', () => {
  const provider = new DemoProvider({ now: () => new Date('2026-11-26T19:00:00Z') });

  it('lists each fictional league with its own clubs', async () => {
    const leagues = await provider.listLeagues();
    expect(leagues.map((l) => l.id)).toEqual(['demo-apd', 'demo-lso']);
    const clubs = await provider.getLeagueClubs('demo-lso', 2026);
    expect(clubs).toHaveLength(10);
    expect(clubs.every((c) => c.league?.id === 'demo-lso')).toBe(true);
  });
});
