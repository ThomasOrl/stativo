import { Router } from 'express';
import { HttpError } from '../middleware/errors';
import { demoLogoSvg } from '../providers/demo/logos';
import type { FootballService } from '../services/footballService';

const ID_PATTERN = /^[A-Za-z0-9_-]{1,160}$/;

function id(value: unknown, name = 'id'): string {
  if (typeof value !== 'string' || !ID_PATTERN.test(value)) throw new HttpError(400, 'invalid_parameter', `Invalid ${name}.`);
  return value;
}

function season(value: unknown, fallback: number): number {
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1990 || n > 2100) throw new HttpError(400, 'invalid_parameter', 'Invalid season.');
  return n;
}

function found<T>(payload: { data: T | null }, what: string) {
  if (payload.data === null) throw new HttpError(404, 'not_found', `${what} not found.`);
  return payload;
}

export function apiRouter(service: FootballService): Router {
  const r = Router();
  const current = () => service.info().currentSeason;

  r.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  r.get('/meta', (_req, res) => {
    res.json({ data: service.info() });
  });

  r.get('/clubs/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 60) : '';
    res.json(await service.searchClubs(q));
  });

  r.get('/leagues', async (_req, res) => {
    res.json(await service.listLeagues());
  });

  r.get('/leagues/:id/clubs', async (req, res) => {
    res.json(await service.getLeagueClubs(id(req.params.id), season(req.query.season, current())));
  });

  r.get('/clubs/:id', async (req, res) => {
    res.json(found(await service.getClub(id(req.params.id)), 'Club'));
  });

  r.get('/clubs/:id/seasons', async (req, res) => {
    res.json(await service.getClubSeasons(id(req.params.id)));
  });

  r.get('/clubs/:id/competitions', async (req, res) => {
    res.json(await service.getClubCompetitions(id(req.params.id), season(req.query.season, current())));
  });

  r.get('/clubs/:id/fixtures', async (req, res) => {
    res.json(await service.getClubFixtures(id(req.params.id), season(req.query.season, current())));
  });

  r.get('/clubs/:id/squad-report', async (req, res) => {
    res.json(await service.getSquadReport(id(req.params.id), season(req.query.season, current())));
  });

  r.get('/clubs/:id/squad', async (req, res) => {
    res.json(await service.getSquad(id(req.params.id)));
  });

  r.get('/competitions/:id/standings', async (req, res) => {
    res.json(await service.getStandings(id(req.params.id), season(req.query.season, current())));
  });

  r.get('/competitions/:id/fixtures', async (req, res) => {
    res.json(await service.getCompetitionFixtures(id(req.params.id), season(req.query.season, current())));
  });

  r.get('/competitions/:id/topscorers', async (req, res) => {
    res.json(await service.getTopScorers(id(req.params.id), season(req.query.season, current())));
  });

  r.get('/players/:id', async (req, res) => {
    res.json(found(await service.getPlayer(id(req.params.id)), 'Player'));
  });

  r.get('/fixtures/:id', async (req, res) => {
    res.json(found(await service.getFixture(id(req.params.id)), 'Match'));
  });

  // Écussons générés pour le monde de démo fictif.
  r.get('/demo/logos/:file', (req, res) => {
    const svg = demoLogoSvg(req.params.file.replace(/\.svg$/, ''));
    if (!svg) throw new HttpError(404, 'not_found', 'Logo not found.');
    res.type('image/svg+xml').set('Cache-Control', 'public, max-age=86400').send(svg);
  });

  return r;
}
