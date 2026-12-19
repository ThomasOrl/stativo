import 'dotenv/config';

export type ProviderName = 'demo' | 'api-football' | 'sportscore';

function readProvider(): ProviderName {
  const raw = (process.env.FOOTBALL_PROVIDER ?? 'demo').trim().toLowerCase();
  if (raw === 'demo' || raw === 'api-football' || raw === 'sportscore') return raw;
  throw new Error(`Unknown FOOTBALL_PROVIDER "${raw}". Use "demo", "sportscore" or "api-football".`);
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  provider: readProvider(),
  apiFootball: {
    key: process.env.API_FOOTBALL_KEY?.trim() ?? '',
    baseUrl: process.env.API_FOOTBALL_BASE_URL?.trim() || 'https://v3.football.api-sports.io',
  },
  sportscore: {
    baseUrl: process.env.SPORTSCORE_BASE_URL?.trim() || 'https://sportscore.com',
    userAgent: process.env.SPORTSCORE_USER_AGENT?.trim() || 'stativo/0.1',
  },
  /** Adresse publique fournie par Render ; absente en local, où il n'y a rien à garder éveillé. */
  publicUrl: process.env.RENDER_EXTERNAL_URL?.trim() || null,
  demoLiveMatch: process.env.DEMO_LIVE_MATCH === 'true',
} as const;

if (env.provider === 'api-football' && !env.apiFootball.key) {
  throw new Error('FOOTBALL_PROVIDER=api-football requires API_FOOTBALL_KEY in backend/.env');
}
