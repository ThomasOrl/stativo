/**
 * Construit la liste complète et déterministe des matchs d'une saison de démo.
 *
 * Les résultats sont simulés une fois pour toutes au départ ; ce que l'API expose
 * à un instant donné (statut, minute en direct, score partiel, tirage des tours
 * à élimination directe) est déduit de l'heure courante dans `DemoProvider`.
 */
import { Rng } from './random';
import { simulateMatch, type SimulatedMatch } from './simulator';
import { CONTINENTAL_GROUPS, CUP_FOR_COUNTRY, DEMO_CLUBS, LEAGUE_CLUBS, LEAGUE_FOR_COUNTRY, requireClub } from './world';
import type { Venue } from '../../../../shared/domain';

export interface BaseFixture {
  id: string;
  season: number;
  competitionId: string;
  round: string;
  group: string | null;
  kickoff: Date;
  homeId: string;
  awayId: string;
  venue: Venue;
  knockout: boolean;
  /** Matchs à élimination directe dont les vainqueurs se retrouvent ici ; visible une fois les deux terminés. */
  feeders: [string, string] | null;
  sim: SimulatedMatch;
}

export interface DemoSeason {
  season: number;
  fixtures: BaseFixture[];
  byId: Map<string, BaseFixture>;
}

const DAY = 24 * 60 * 60 * 1000;

/** Le samedi qui tombe le 15 août de l'année de début de saison, ou juste après (UTC). */
function seasonAnchor(season: number): Date {
  const d = new Date(Date.UTC(season, 7, 15));
  const offset = (6 - d.getUTCDay() + 7) % 7;
  return new Date(d.getTime() + offset * DAY);
}

function at(anchor: Date, dayOffset: number, hour: number, minute = 0): Date {
  const d = new Date(anchor.getTime() + dayOffset * DAY);
  d.setUTCHours(hour, minute, 0, 0);
  return d;
}

/** Championnat aller simple par la méthode du cercle : renvoie des journées de paires [domicile, extérieur]. */
function roundRobin(teams: string[]): Array<Array<[string, string]>> {
  const list = [...teams];
  const n = list.length;
  const rounds: Array<Array<[string, string]>> = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs: Array<[string, string]> = [];
    for (let i = 0; i < n / 2; i++) {
      const a = list[i]!;
      const b = list[n - 1 - i]!;
      pairs.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(pairs);
    list.splice(1, 0, list.pop()!);
  }
  return rounds;
}

const LEAGUE_SLOTS: Array<[number, number, number]> = [
  // [décalage en jours depuis le samedi, heure, minute]
  [0, 12, 30],
  [0, 15, 0],
  [0, 17, 30],
  [1, 13, 0],
  [1, 19, 0],
];

export function buildSeason(season: number): DemoSeason {
  const anchor = seasonAnchor(season);
  const fixtures: BaseFixture[] = [];
  const homeVenue = (clubId: string) => requireClub(clubId).venue;

  const add = (f: Omit<BaseFixture, 'sim' | 'season'>) => {
    const sim = simulateMatch(f.id, f.homeId, f.awayId, { knockout: f.knockout, neutral: f.venue !== homeVenue(f.homeId) });
    fixtures.push({ ...f, season, sim });
  };

  // Championnats : aller-retour, une journée toutes les deux semaines, trêve hivernale après la 9e journée.
  for (const country of Object.keys(LEAGUE_FOR_COUNTRY)) {
    const leagueId = LEAGUE_FOR_COUNTRY[country]!;
    const rng = new Rng(`league:${leagueId}:${season}`);
    const teams = rng.shuffle(LEAGUE_CLUBS(leagueId).map((c) => c.id));
    const firstHalf = roundRobin(teams);
    const rounds = [...firstHalf, ...firstHalf.map((r) => r.map(([h, a]) => [a, h] as [string, string]))];
    rounds.forEach((pairs, r) => {
      const day = r * 14 + (r >= 9 ? 14 : 0);
      pairs.forEach(([homeId, awayId], i) => {
        const [d, h, m] = LEAGUE_SLOTS[i % LEAGUE_SLOTS.length]!;
        add({
          id: `${leagueId}-${season}-r${r + 1}-${i + 1}`,
          competitionId: leagueId,
          round: `Matchday ${r + 1}`,
          group: null,
          kickoff: at(anchor, day + d, h, m),
          homeId,
          awayId,
          venue: homeVenue(homeId),
          knockout: false,
          feeders: null,
        });
      });
    });
  }

  // Phase de groupes continentale : mardi soir (groupe A) et mercredi soir (groupe B).
  const continentalDays = [24, 45, 59, 80, 101, 115];
  Object.entries(CONTINENTAL_GROUPS).forEach(([group, teams], gi) => {
    const rr = roundRobin(teams);
    const rounds = [...rr, ...rr.map((r) => r.map(([h, a]) => [a, h] as [string, string]))];
    rounds.forEach((pairs, md) => {
      pairs.forEach(([homeId, awayId], i) => {
        add({
          id: `demo-ccc-${season}-${group}-md${md + 1}-${i + 1}`,
          competitionId: 'demo-ccc',
          round: `Group ${group}, matchday ${md + 1}`,
          group,
          kickoff: at(anchor, continentalDays[md]! + gi, i === 0 ? 17 : 20, i === 0 ? 45 : 0),
          homeId,
          awayId,
          venue: homeVenue(homeId),
          knockout: false,
          feeders: null,
        });
      });
    });
  });

  // Coupes nationales : tableau de 16 (10 clubs du championnat + 6 clubs de division inférieure).
  const cupRounds: Array<{ name: string; day: number }> = [
    { name: 'Round of 16', day: 74 },
    { name: 'Quarter-finals', day: 158 },
    { name: 'Semi-finals', day: 200 },
    { name: 'Final', day: 270 },
  ];
  for (const country of Object.keys(CUP_FOR_COUNTRY)) {
    const cupId = CUP_FOR_COUNTRY[country]!;
    const rng = new Rng(`cup:${cupId}:${season}`);
    let entrants: Array<{ clubId: string; from: string | null }> = rng
      .shuffle(DEMO_CLUBS.filter((c) => c.country === country).map((c) => c.id))
      .map((clubId) => ({ clubId, from: null }));

    cupRounds.forEach((round, ri) => {
      const next: Array<{ clubId: string; from: string | null }> = [];
      for (let i = 0; i < entrants.length; i += 2) {
        const a = entrants[i]!;
        const b = entrants[i + 1]!;
        const isFinal = round.name === 'Final';
        const id = `${cupId}-${season}-k${ri + 1}-${i / 2 + 1}`;
        const venue: Venue = isFinal
          ? { name: country === 'Spain' ? 'Estadio Nacional Solaris' : 'Albion National Stadium', city: null, capacity: 80000 }
          : homeVenue(a.clubId);
        add({
          id,
          competitionId: cupId,
          round: round.name,
          group: null,
          kickoff: at(anchor, round.day, i % 4 === 0 ? 18 : 20, i % 4 === 0 ? 0 : 15),
          homeId: a.clubId,
          awayId: b.clubId,
          venue,
          knockout: true,
          feeders: a.from && b.from ? [a.from, b.from] : null,
        });
        const f = fixtures[fixtures.length - 1]!;
        next.push({ clubId: winnerOf(f), from: id });
      }
      entrants = next;
    });
  }

  fixtures.sort((a, b) => a.kickoff.getTime() - b.kickoff.getTime());
  return { season, fixtures, byId: new Map(fixtures.map((f) => [f.id, f])) };
}

export function winnerOf(f: BaseFixture): string {
  const { home, away } = f.sim.finalScore;
  if (home !== away) return home > away ? f.homeId : f.awayId;
  if (f.sim.penalties) return f.sim.penalties.home > f.sim.penalties.away ? f.homeId : f.awayId;
  return f.homeId;
}
