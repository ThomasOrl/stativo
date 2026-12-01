# Stativo

> Your club. Your stats. Your passion.

Stativo is a personal football dashboard built around one favourite club: its next match, recent form, standings, calendar, squad and the Champions League, with real data. It is designed for phones first and installs on the home screen as a web app.

**Live:** https://stativo.onrender.com (free hosting: the first visit after a quiet night can take about a minute to wake the server)

*"Stativo" is Italian for goalpost; the logo is a goal seen from the front, in its real 3:1 proportions.*

## Features

- **Dashboard:** next match with a countdown or the live score, recent results, form (wins, draws, losses, goals), the club's position in each competition.
- **Match page:** timeline of goals, cards and substitutions, lineups drawn on a pitch, and a share button that renders a 1080 × 1350 image card for the native share sheet.
- **Standings:** every competition the club plays in, with qualification and relegation zones, a position card and top scorers.
- **Calendar:** month grid with the opponent's crest on match days, filters by competition.
- **Champions League:** each match day for every club, the full table and top scorers, the favourite club highlighted.
- **Squad:** rebuilt from recent lineups and match events (starts, appearances off the bench, goals, cards), with a player sheet for each player.
- **Team pages:** the same views from any other club's point of view, plus head-to-head meetings.
- **Three languages:** French, English and Spanish, detected from the device and switchable at any time.
- **Club identity:** the interface takes the colours of the chosen club, adjusted so text stays readable in light and dark themes.

## Stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, React Router |
| Backend | Node.js 24, Express 5, TypeScript (run with `tsx`) |
| Quality | Vitest (61 tests), strict TypeScript, ESLint and Prettier |
| Hosting | Render (one service serves the API and the built frontend) |

## Engineering choices

- **One domain model for both apps.** `shared/domain.ts` defines matches, clubs, standings and players once. Providers map their raw data into it, so the frontend never depends on a provider's format.
- **Swappable data providers.** A `FootballProvider` interface has three implementations: SportScore (live data), a demo world of fictional clubs, and an API-Football adapter.
- **The browser never calls the provider.** Requests go through the backend, which caches responses with durations that follow the match clock (30 s during a live match) and serves the last known data when the provider fails.
- **Missing data is never shown as zero.** Unavailable figures are `null` and render as "not available"; demo data is always labelled.
- **Working around the source's limits.** SportScore has no club search, no squads and no per-competition fixture list. The app builds the club directory from league tables, the squad from lineups, and competition fixtures from each club's schedule.
- **Mobile first and accessible.** Built for a 390 px screen, with 44 px touch targets, text contrast of at least 4.5:1, screen reader labels, and layouts that stay usable with text enlarged to 200%.
- **Colour that stays legible.** Each club's accent colour is derived from its kit and only lightened or darkened until it reaches 4.5:1 contrast on every surface it is used on.

## Getting started

Requires Node.js 24 or later.

```bash
npm install
cp backend/.env.example backend/.env
npm run dev            # API on :4000, web app on :5173
```

Open http://localhost:5173 and choose a club.

| Script | What it does |
| --- | --- |
| `npm run dev` | Runs the backend and the frontend together |
| `npm test` | Unit tests |
| `npm run typecheck` | TypeScript checks for both apps |
| `npm run lint` | ESLint and Prettier (run `npm run lint:install` once first) |
| `npm run build` | Production build |
| `npm start` | Serves the API and the built frontend on one port |

To preview a live match without waiting for one, use the demo provider and set `DEMO_LIVE_MATCH=true` in `backend/.env`.

## Data sources

The backend picks the provider with `FOOTBALL_PROVIDER` in `backend/.env`.

- **`sportscore`** (default): real data from [SportScore](https://sportscore.com/), free and without a key. Its terms require a visible "Powered by SportScore" link, shown on every page. It covers recent and upcoming matches, live scores, league tables, match events and lineups for the Premier League, La Liga, Serie A, Bundesliga, Ligue 1 and Eredivisie, plus the Champions League. It does not cover past seasons, official squads or detailed match statistics, and the app says so instead of guessing.
- **`demo`**: a deterministic world of fictional clubs, labelled "Demo" on every screen.
- **`api-football`**: requires `API_FOOTBALL_KEY`; the adapter is not verified yet.

## Project structure

```
shared/domain.ts         Domain model shared by both apps (null = unavailable)
backend/src
  providers/             FootballProvider interface, SportScore, demo world, API-Football
  services/              Caching service, squad report built from lineups
  config/                Browsable leagues, club kit colours, environment
  routes/ middleware/    REST API (/api/...) and error handling
  web.ts                 Serves the built frontend with a strict Content Security Policy
frontend/src
  pages/                 Dashboard, Standings, Calendar, Champions, Squad, Team, Match, Settings
  components/            Layout, matches, standings, squad, common UI
  services/              API client and pure logic (statistics, calendar, share card)
  hooks/                 TanStack Query hooks with live-aware polling
  context/               Favourite club, theme and club colours
  i18n/                  English, French and Spanish dictionaries
```

## Deployment

`render.yaml` describes the service: `npm run build`, then `npm start`, with a health check on `/api/health`. Every push to `master` deploys automatically. In production a single Express server serves the API and the frontend, with Helmet security headers and long-term caching for hashed assets.

## Roadmap

- [x] Dashboard, match pages, onboarding and club themes
- [x] Real data from SportScore
- [x] Standings, Calendar, Champions League, Squad and team pages
- [x] French, English and Spanish
- [x] Desktop layout, accessibility pass
- [ ] Pre-match odds from a second data source
- [ ] Offline mode (service worker)
- [ ] Accounts and sync across devices
