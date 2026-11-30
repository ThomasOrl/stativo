import type {
  ClubCompetition,
  ClubSummary,
  Fixture,
  FixtureDetail,
  LeagueSummary,
  MatchStatus,
  Player,
  ProviderInfo,
  StandingRow,
  StandingTable,
  TeamRef,
  TopScorer,
  PlayerProfile,
} from '../../../../shared/domain';
import { seasonForDate } from '../../../../shared/domain';
import type { FootballProvider } from '../FootballProvider';
import { buildSeason, winnerOf, type BaseFixture, type DemoSeason } from './season';
import { isGoal } from './simulator';
import { squadFor } from './squads';
import {
  CLUB_BY_ID,
  CONTINENTAL_GROUPS,
  COUNTRY_FLAGS,
  CUP_FOR_COUNTRY,
  DEMO_CLUBS,
  DEMO_COMPETITIONS,
  LEAGUE_FOR_COUNTRY,
  requireClub,
  type DemoClub,
} from './world';

const MINUTE = 60_000;

export const demoLogoUrl = (id: string) => `/api/demo/logos/${encodeURIComponent(id)}.svg`;

const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

interface Clock {
  status: MatchStatus;
  minute: number | null;
  /** Les événements jusqu'à cette minute sont visibles (Infinity une fois le match fini, -1 avant le coup d'envoi). */
  visibleUntil: number;
}

/** Déduit l'état d'un match de l'heure réelle : deux mi-temps de 45' et 15' de pause. */
export function matchClock(kickoff: Date, now: Date): Clock {
  const elapsed = (now.getTime() - kickoff.getTime()) / MINUTE;
  if (elapsed < 0) return { status: 'scheduled', minute: null, visibleUntil: -1 };
  if (elapsed < 47) {
    const minute = Math.min(45, Math.floor(elapsed) + 1);
    return { status: 'live', minute, visibleUntil: minute };
  }
  if (elapsed < 62) return { status: 'halftime', minute: 45, visibleUntil: 45 };
  if (elapsed < 111) {
    const minute = Math.min(90, Math.floor(elapsed - 62) + 46);
    return { status: 'live', minute, visibleUntil: minute };
  }
  return { status: 'finished', minute: null, visibleUntil: Infinity };
}

export interface DemoProviderOptions {
  /** Ramène la prochaine journée de championnat à « maintenant » pour prévisualiser le direct. */
  simulateLiveMatchday?: boolean;
  now?: () => Date;
}

export class DemoProvider implements FootballProvider {
  private readonly seasons = new Map<number, DemoSeason>();
  private readonly now: () => Date;

  constructor(private readonly options: DemoProviderOptions = {}) {
    this.now = options.now ?? (() => new Date());
  }

  info(): ProviderInfo {
    return {
      source: 'demo',
      isDemo: true,
      label: 'Stativo demo data (fictional clubs)',
      currentSeason: seasonForDate(this.now()),
      attribution: null,
      coverage: { fullSeason: true, previousSeasons: true, squads: true },
      // Coupe continentale fictive : jamais de vrais clubs en démo.
      featuredCompetition: { id: 'demo-ccc', name: DEMO_COMPETITIONS['demo-ccc']!.name },
    };
  }

  async searchClubs(query: string): Promise<ClubSummary[]> {
    const q = normalize(query.trim());
    return DEMO_CLUBS.filter((c) => c.leagueId !== null)
      .filter((c) => {
        if (!q) return true;
        const league = c.leagueId ? DEMO_COMPETITIONS[c.leagueId]!.name : '';
        return [c.name, c.shortName, c.country, league].some((v) => normalize(v).includes(q));
      })
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((c) => this.toSummary(c));
  }

  async listLeagues(): Promise<LeagueSummary[]> {
    return Object.entries(LEAGUE_FOR_COUNTRY).map(([country, id]) => ({
      id,
      name: DEMO_COMPETITIONS[id]!.name,
      country,
      countryFlag: COUNTRY_FLAGS[country] ?? null,
      logo: demoLogoUrl(id),
    }));
  }

  async getLeagueClubs(leagueId: string, _season: number): Promise<ClubSummary[]> {
    return DEMO_CLUBS.filter((c) => c.leagueId === leagueId)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((c) => this.toSummary(c));
  }

  async getClub(clubId: string): Promise<ClubSummary | null> {
    const club = CLUB_BY_ID.get(clubId);
    return club ? this.toSummary(club) : null;
  }

  async getClubSeasons(clubId: string): Promise<number[]> {
    if (!CLUB_BY_ID.has(clubId)) return [];
    const current = this.info().currentSeason;
    return [current, current - 1];
  }

  async getClubFixtures(clubId: string, season: number): Promise<Fixture[]> {
    const s = this.season(season);
    if (!s) return [];
    const now = this.now();
    return s.fixtures.filter((f) => (f.homeId === clubId || f.awayId === clubId) && this.isVisible(f, s, now)).map((f) => this.toFixture(f, now));
  }

  async getCompetitionFixtures(competitionId: string, season: number): Promise<Fixture[]> {
    const s = this.season(season);
    if (!s) return [];
    const now = this.now();
    return s.fixtures
      .filter((f) => f.competitionId === competitionId && this.isVisible(f, s, now))
      .map((f) => this.toFixture(f, now))
      .sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  }

  async getFixture(fixtureId: string): Promise<FixtureDetail | null> {
    const match = /-(\d{4})-/.exec(fixtureId);
    const s = match ? this.season(Number(match[1])) : undefined;
    const base = s?.byId.get(fixtureId);
    const now = this.now();
    if (!s || !base || !this.isVisible(base, s, now)) return null;

    const fixture = this.toFixture(base, now);
    const clock = matchClock(base.kickoff, now);
    if (clock.status === 'scheduled') {
      return { ...fixture, events: [], lineups: null, statistics: null };
    }

    // Les statistiques s'accumulent au fil du match.
    const progress = clock.visibleUntil === Infinity ? 1 : clock.visibleUntil / 90;
    const scale = (v: number) => Math.round(v * progress);
    const st = base.sim.stats;
    const pair = (v: [number, number]) => ({ home: scale(v[0]), away: scale(v[1]) });

    return {
      ...fixture,
      events: base.sim.events.filter((e) => e.minute <= clock.visibleUntil),
      lineups: base.sim.lineups,
      statistics: {
        possession: { home: st.possessionHome, away: 100 - st.possessionHome },
        shots: pair(st.shots),
        shotsOnTarget: pair(st.shotsOnTarget),
        corners: pair(st.corners),
        fouls: pair(st.fouls),
      },
    };
  }

  async getStandings(competitionId: string, season: number): Promise<StandingTable[]> {
    const s = this.season(season);
    const comp = DEMO_COMPETITIONS[competitionId];
    if (!s || !comp) return [];
    const now = this.now();

    if (comp.type === 'league') {
      const clubs = DEMO_CLUBS.filter((c) => c.leagueId === competitionId).map((c) => c.id);
      return [{ competitionId, group: null, rows: this.table(s, competitionId, clubs, now) }];
    }
    if (comp.type === 'continental') {
      return Object.entries(CONTINENTAL_GROUPS).map(([group, clubs]) => ({
        competitionId,
        group: `Group ${group}`,
        rows: this.table(s, competitionId, clubs, now),
      }));
    }
    return [];
  }

  /** Le monde de démo ne suit pas les buteurs sur la saison. */
  async getTopScorers(_competitionId: string, _season: number): Promise<TopScorer[]> {
    return [];
  }

  /** Le monde de démo n'a pas de fiches joueurs détaillées. */
  async getPlayer(_playerId: string): Promise<PlayerProfile | null> {
    return null;
  }

  async getClubCompetitions(clubId: string, season: number): Promise<ClubCompetition[]> {
    const club = CLUB_BY_ID.get(clubId);
    const s = this.season(season);
    if (!club || !s) return [];
    const now = this.now();
    const result: ClubCompetition[] = [];

    const base = (id: string): Omit<ClubCompetition, 'position' | 'points' | 'played' | 'tableSize' | 'stage' | 'active'> => {
      const comp = DEMO_COMPETITIONS[id]!;
      return { id, name: comp.name, type: comp.type, country: comp.country, logo: demoLogoUrl(id), season };
    };

    if (club.leagueId) {
      const [table] = await this.getStandings(club.leagueId, season);
      const row = table?.rows.find((r) => r.team.id === clubId) ?? null;
      const lastRound = s.fixtures.filter((f) => f.competitionId === club.leagueId && f.kickoff <= now).length;
      result.push({
        ...base(club.leagueId),
        position: row?.rank ?? null,
        points: row?.points ?? null,
        played: row?.played ?? null,
        tableSize: table?.rows.length ?? null,
        stage: lastRound === 0 ? 'Season not started' : null,
        active: true,
      });
    }

    const cupId = CUP_FOR_COUNTRY[club.country];
    if (cupId) result.push({ ...base(cupId), ...this.cupState(s, cupId, clubId, now) });

    const group = Object.entries(CONTINENTAL_GROUPS).find(([, clubs]) => clubs.includes(clubId));
    if (group) {
      const tables = await this.getStandings('demo-ccc', season);
      const table = tables.find((t) => t.group === `Group ${group[0]}`);
      const row = table?.rows.find((r) => r.team.id === clubId) ?? null;
      result.push({
        ...base('demo-ccc'),
        position: row?.rank ?? null,
        points: row?.points ?? null,
        played: row?.played ?? null,
        tableSize: table?.rows.length ?? null,
        stage: `Group ${group[0]}`,
        active: true,
      });
    }
    return result;
  }

  async getSquad(clubId: string): Promise<Player[]> {
    if (!CLUB_BY_ID.has(clubId)) return [];
    return squadFor(clubId).map(({ quality: _quality, ...player }) => player);
  }

  // ---------------------------------------------------------------------------

  private season(season: number): DemoSeason | undefined {
    const current = this.info().currentSeason;
    if (season !== current && season !== current - 1) return undefined;
    let s = this.seasons.get(season);
    if (!s) {
      s = buildSeason(season);
      if (this.options.simulateLiveMatchday && season === current) this.moveNextMatchdayToNow(s);
      this.seasons.set(season, s);
    }
    return s;
  }

  /** Aide à la prévisualisation : la prochaine journée de chaque championnat a commencé il y a 20 minutes. */
  private moveNextMatchdayToNow(s: DemoSeason) {
    const now = this.now();
    const kickoff = new Date(now.getTime() - 20 * MINUTE);
    for (const leagueId of Object.values(LEAGUE_FOR_COUNTRY)) {
      const next = s.fixtures.find((f) => f.competitionId === leagueId && f.kickoff > now);
      if (!next) continue;
      for (const f of s.fixtures) {
        if (f.competitionId === leagueId && f.round === next.round) f.kickoff = kickoff;
      }
    }
    s.fixtures.sort((a, b) => a.kickoff.getTime() - b.kickoff.getTime());
  }

  /** Un match à élimination directe n'existe qu'une fois les deux matchs qui y mènent terminés. */
  private isVisible(f: BaseFixture, s: DemoSeason, now: Date): boolean {
    if (!f.feeders) return true;
    return f.feeders.every((id) => {
      const feeder = s.byId.get(id);
      return feeder !== undefined && matchClock(feeder.kickoff, now).status === 'finished' && this.isVisible(feeder, s, now);
    });
  }

  private teamRef(clubId: string): TeamRef {
    const c = requireClub(clubId);
    return { id: c.id, name: c.name, shortName: c.shortName, logo: demoLogoUrl(c.id) };
  }

  private toSummary(c: DemoClub): ClubSummary {
    const leagueId = c.leagueId ?? LEAGUE_FOR_COUNTRY[c.country] ?? null;
    return {
      ...this.teamRef(c.id),
      country: c.country,
      countryFlag: COUNTRY_FLAGS[c.country] ?? null,
      league: c.leagueId && leagueId ? { id: leagueId, name: DEMO_COMPETITIONS[leagueId]!.name } : null,
      colors: c.colors,
      founded: c.founded,
      venue: c.venue,
    };
  }

  private toFixture(f: BaseFixture, now: Date): Fixture {
    const clock = matchClock(f.kickoff, now);
    const comp = DEMO_COMPETITIONS[f.competitionId]!;
    const visibleGoals = f.sim.events.filter((e) => isGoal(e.type) && e.minute <= clock.visibleUntil);
    const started = clock.status !== 'scheduled';
    return {
      id: f.id,
      season: f.season,
      competition: { id: comp.id, name: comp.name, type: comp.type, logo: demoLogoUrl(comp.id), round: f.round },
      kickoff: f.kickoff.toISOString(),
      status: clock.status,
      minute: clock.minute,
      venue: f.venue,
      home: this.teamRef(f.homeId),
      away: this.teamRef(f.awayId),
      score: {
        home: started ? visibleGoals.filter((e) => e.teamId === f.homeId).length : null,
        away: started ? visibleGoals.filter((e) => e.teamId === f.awayId).length : null,
      },
      penalties: clock.status === 'finished' ? f.sim.penalties : null,
    };
  }

  private table(s: DemoSeason, competitionId: string, clubIds: string[], now: Date): StandingRow[] {
    const rows = new Map<string, StandingRow>(
      clubIds.map((id) => [
        id,
        { rank: 0, team: this.teamRef(id), played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, goalDiff: 0, points: 0, zone: null },
      ]),
    );
    for (const f of s.fixtures) {
      if (f.competitionId !== competitionId || matchClock(f.kickoff, now).status !== 'finished') continue;
      const home = rows.get(f.homeId);
      const away = rows.get(f.awayId);
      if (!home || !away) continue;
      const { home: hg, away: ag } = f.sim.finalScore;
      home.played++;
      away.played++;
      home.goalsFor += hg;
      home.goalsAgainst += ag;
      away.goalsFor += ag;
      away.goalsAgainst += hg;
      if (hg > ag) {
        home.won++;
        away.lost++;
      } else if (hg < ag) {
        away.won++;
        home.lost++;
      } else {
        home.drawn++;
        away.drawn++;
      }
    }
    const list = [...rows.values()].map((r) => ({
      ...r,
      goalDiff: r.goalsFor - r.goalsAgainst,
      points: r.won * 3 + r.drawn,
    }));
    list.sort((a, b) => b.points - a.points || b.goalDiff - a.goalDiff || b.goalsFor - a.goalsFor || a.team.name.localeCompare(b.team.name));
    return list.map((r, i) => ({ ...r, rank: i + 1 }));
  }

  private cupState(s: DemoSeason, cupId: string, clubId: string, now: Date) {
    const ties = s.fixtures.filter((f) => f.competitionId === cupId && (f.homeId === clubId || f.awayId === clubId) && this.isVisible(f, s, now));
    const last = ties[ties.length - 1];
    const common = { position: null, points: null, played: ties.filter((t) => matchClock(t.kickoff, now).status === 'finished').length, tableSize: null };
    if (!last) return { ...common, stage: null, active: null };
    if (matchClock(last.kickoff, now).status !== 'finished') return { ...common, stage: last.round, active: true };
    if (winnerOf(last) !== clubId) return { ...common, stage: `Out in the ${last.round.toLowerCase()}`, active: false };
    if (last.round === 'Final') return { ...common, stage: 'Winner', active: false };
    return { ...common, stage: `Through the ${last.round.toLowerCase()}`, active: true };
  }
}
