import { ProviderError } from '../FootballProvider';

/**
 * Client HTTP minimal pour SportScore (https://sportscore.com, sans clé).
 *
 * - Les requêtes passent par une file (2 à la fois, espacées), car le service se
 *   protège en renvoyant des pages HTML 503 quand on l'appelle en rafale.
 * - Les 503/429 et les réponses qui ne sont pas du JSON sont retentées avec un délai croissant.
 * - Un 404 en JSON ({ "error": "..." }) donne `null` : « introuvable » est une information, pas une panne.
 */
const MAX_CONCURRENT = 2;
const MIN_SPACING_MS = 250;
const RETRY_DELAYS_MS = [1500, 4000];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class SportScoreClient {
  private active = 0;
  private lastStart = 0;
  private readonly waiting: Array<() => void> = [];

  constructor(
    private readonly baseUrl: string,
    private readonly userAgent: string,
  ) {}

  /** GET /api/widget/{endpoint}/ avec le football comme sport. */
  async get<T>(endpoint: string, params: Record<string, string | number>): Promise<T | null> {
    const url = new URL(`/api/widget/${endpoint}/`, this.baseUrl);
    url.searchParams.set('sport', 'football');
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));

    for (let attempt = 0; ; attempt++) {
      const res = await this.schedule(() =>
        fetch(url, { headers: { Accept: 'application/json', 'User-Agent': this.userAgent }, signal: AbortSignal.timeout(12_000) }),
      );
      const isJson = (res.headers.get('content-type') ?? '').includes('application/json');

      if (res.ok && isJson) return (await res.json()) as T;
      if (res.status === 404 && isJson) return null;

      const retryable = res.status === 503 || res.status === 429 || res.status >= 500 || !isJson;
      const delay = RETRY_DELAYS_MS[attempt];
      if (retryable && delay !== undefined) {
        await sleep(delay);
        continue;
      }
      if (res.status === 503 || res.status === 429 || !isJson) {
        throw new ProviderError('provider_busy', 'SportScore is busy right now. Data will refresh automatically in a moment.', 503);
      }
      throw new ProviderError('provider_http_error', `SportScore responded with HTTP ${res.status}.`);
    }
  }

  private async schedule<T>(task: () => Promise<T>): Promise<T> {
    if (this.active >= MAX_CONCURRENT) await new Promise<void>((resolve) => this.waiting.push(resolve));
    this.active++;
    try {
      const wait = this.lastStart + MIN_SPACING_MS - Date.now();
      if (wait > 0) await sleep(wait);
      this.lastStart = Date.now();
      return await task();
    } finally {
      this.active--;
      this.waiting.shift()?.();
    }
  }
}
