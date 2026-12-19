import compression from 'compression';
import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { keepAwake } from './keepAwake';
import { errorHandler, notFound } from './middleware/errors';
import { ApiFootballProvider } from './providers/apiFootball/ApiFootballProvider';
import { DemoProvider } from './providers/demo/DemoProvider';
import { SportScoreProvider } from './providers/sportscore/SportScoreProvider';
import type { FootballProvider } from './providers/FootballProvider';
import { apiRouter } from './routes/api';
import { FootballService } from './services/footballService';
import { frontendBuild, securityHeaders } from './web';

function createProvider(): FootballProvider {
  if (env.provider === 'api-football') return new ApiFootballProvider(env.apiFootball.key, env.apiFootball.baseUrl);
  if (env.provider === 'sportscore') return new SportScoreProvider(env.sportscore.baseUrl, env.sportscore.userAgent);
  return new DemoProvider({ simulateLiveMatchday: env.demoLiveMatch });
}

const provider = createProvider();
const service = new FootballService(provider);

const web = frontendBuild();

const app = express();
app.disable('x-powered-by');
// Derrière le proxy de l'hébergeur : l'IP et le protocole viennent des en-têtes X-Forwarded-*.
app.set('trust proxy', 1);
app.use(securityHeaders(web?.hashes));
app.use(cors({ origin: env.corsOrigins }));
app.use(compression());
app.use('/api', apiRouter(service));
web?.mount(app);
app.use(notFound);
app.use(errorHandler);

app.listen(env.port, () => {
  const info = provider.info();
  console.log(`[stativo-api] listening on http://localhost:${env.port} · provider: ${info.label}${info.isDemo ? ' (DEMO)' : ''}`);
  if (web) console.log('[stativo-api] serving the frontend build from frontend/dist');
  if (env.publicUrl) keepAwake(env.publicUrl);
});
