import { describe, expect, it } from 'vitest';
import { competitionType, fixtureIdFor, mapIncidents, mapMatch, mapStatistics, mapStatus, splitFixtureId, type RawMatch } from './mappers';

// Synthetic sample in the shape returned by the live API (names are fictional).
const raw: RawMatch = {
  home: 'Northbridge',
  away: 'Kingsport',
  home_logo: 'https://img.example/home.png',
  away_logo: '',
  home_score: '2',
  away_score: '1',
  status: 'finished',
  status_text: 'Finished',
  live_minute: null,
  time: '2026-11-25T17:45:00+00:00',
  competition: 'Example Premier League',
  competition_logo: 'https://img.example/comp.png',
  url: '/football/match/northbridge-vs-kingsport/ab12cd34ef56gh7/',
  home_slug: 'northbridge',
  away_slug: 'kingsport',
  competition_slug: 'example-premier-league',
  country: 'England',
};

describe('SportScore mappers', () => {
  it('builds a fixture id that round-trips to the match lookup slug', () => {
    const id = fixtureIdFor(raw);
    expect(id).toBe('ab12cd34ef56gh7-northbridge-vs-kingsport');
    expect(splitFixtureId(id)).toEqual({ matchId: 'ab12cd34ef56gh7', pair: 'northbridge-vs-kingsport' });
  });

  it('maps a finished match with numeric scores and missing logos as null', () => {
    const f = mapMatch(raw);
    expect(f.status).toBe('finished');
    expect(f.score).toEqual({ home: 2, away: 1 });
    expect(f.away.logo).toBeNull();
    expect(f.venue).toBeNull();
    expect(f.season).toBe(2026);
  });

  it('never shows a score before kick-off', () => {
    const f = mapMatch({ ...raw, status: 'upcoming', status_text: 'Not started', home_score: null, away_score: null });
    expect(f.status).toBe('scheduled');
    expect(f.score).toEqual({ home: null, away: null });
  });

  it('maps live states', () => {
    expect(mapStatus('live', 'Second half', 67)).toBe('live');
    expect(mapStatus('live', 'Half-time', null)).toBe('halftime');
    expect(mapStatus('postponed', 'Postponed', null)).toBe('postponed');
    expect(mapStatus('mystery', '', null)).toBe('unknown');
  });

  it('classifies competitions', () => {
    expect(competitionType('UEFA Champions League')).toBe('continental');
    expect(competitionType('Copa del Rey')).toBe('cup');
    expect(competitionType('Spanish La Liga')).toBe('league');
    expect(competitionType('International Club Friendly')).toBe('other');
  });

  it('maps incidents to sides, with substitutions in and out', () => {
    const events = mapIncidents(
      [
        { time: 31, type: 'Goal', side: 'away', player: 'A. Player', slug: 'a-player' },
        { time: 45, type: 'Substitution', side: 'home', player: '', player_in: 'In Player', player_out: 'Out Player' },
        { time: 70, type: 'Yellow card', side: 'home', player: 'B. Player' },
        { time: 80, type: 'Var', side: 'home', player: '' },
      ],
      'northbridge',
      'kingsport',
    );
    expect(events.map((e) => [e.type, e.teamId])).toEqual([
      ['goal', 'kingsport'],
      ['substitution', 'northbridge'],
      ['yellow', 'northbridge'],
    ]);
    expect(events[1]!.player?.name).toBe('In Player');
    expect(events[1]!.related?.name).toBe('Out Player');
    expect(events[0]!.related).toBeNull();
  });

  it('treats empty statistics as unavailable', () => {
    expect(mapStatistics([])).toBeNull();
    expect(mapStatistics([{ type: 'Ball possession', home: '58', away: '42' }])?.possession).toEqual({ home: 58, away: 42 });
  });
});
