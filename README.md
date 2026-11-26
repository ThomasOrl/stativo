# STATIVO

> Your club. Your stats. Your passion.

STATIVO builds a personal football dashboard around one favourite club.

## Getting started

```bash
npm install
cp backend/.env.example backend/.env   # already done for local dev
npm run dev                            # API on :4000, web app on :5173
```

Open http://localhost:5173 and choose a club.

| Script | What it does |
| --- | --- |
| `npm run dev` | Runs the backend and the frontend together |
| `npm test` | Unit tests (statistics, club colours, demo match clock) |
| `npm run typecheck` | TypeScript checks for both apps |
| `npm run build` | Production build of the frontend |

### Previewing a live match

Set `DEMO_LIVE_MATCH=true` in `backend/.env` and restart. Each demo league's next
matchday then kicks off 20 minutes before server start, so the dashboard shows a
live score that updates on its own.

## Mobile first

STATIVO is designed for phones first (390 px reference), and desktop builds on that:

- bottom navigation with large touch targets, and a sticky header that keeps the club visible;
- the live score or countdown sits between the two crests, so the next match fits on one screen;
- tabs on the match page (Timeline, Stats, Lineups);
- installable on the home screen (web manifest, icons, safe areas). There is no offline mode yet.

## Data sources

The backend chooses the provider with `FOOTBALL_PROVIDER` in `backend/.env`.

- **`sportscore`** (default): real data from [SportScore](https://sportscore.com/). It is free and needs no key, with about 10,000 requests a day per IP. Its terms require a visible "Powered by SportScore" link, which the app shows on every page.
  - Covers recent and upcoming matches, live scores, league tables, match events and lineups.
  - Does not cover full-season history, past seasons, squads, venues or detailed match statistics.
  - Onboarding lists the leagues in `backend/src/config/sportscore.ts`.
- **`demo`**: a deterministic world of **fictional** clubs. Every screen is labelled "Demo".
- **`api-football`**: requires `API_FOOTBALL_KEY`. The adapter is not verified yet.

The browser never calls the provider directly. The backend caches responses, with TTLs that follow the match clock, and serves the last known data if the provider is temporarily unavailable.

## Architecture

```
shared/domain.ts        Normalized domain model shared by both apps (null = unavailable)
backend/src
  providers/            FootballProvider interface, demo world, API-Football adapter
  services/             FootballService: caching + provenance metadata
  cache/                In-memory TTL cache with request de-duplication
  routes/ middleware/   REST API (/api/...) and error handling
frontend/src
  services/             API client, fixture/competition/statistics logic
  context/              ClubContext (favourite club), ThemeContext (club colours → CSS vars)
  hooks/                TanStack Query hooks with live-aware polling
  components/           layout, dashboard, club-selector, common
  pages/                Welcome, Dashboard, MatchDetails, Settings (+ upcoming sections)
```

Club colours are applied as `--club-*` CSS variables. The accent is adjusted
automatically so it stays legible on dark surfaces: a navy kit is lightened, and a
white kit uses its secondary or gold colour.

## Roadmap

- [x] Phase 1: foundation, design system, onboarding, dynamic club themes, dashboard, match details
- [ ] Phase 2: connect and verify the real provider
- [ ] Phase 3: season history, calendar, statistics charts, squad and player profiles
- [ ] Phase 4: accounts and sync (Supabase), performance and polish
