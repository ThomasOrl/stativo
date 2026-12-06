import type { ApiErrorBody, ApiSuccess } from '@shared/domain';

/**
 * L'unique client HTTP du frontend. Il ne parle qu'au backend Stativo (`/api`),
 * qui détient la clé du fournisseur, met en cache et normalise les données.
 */
const BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Délai maximal d'une requête. Sur iPhone, une requête en cours quand l'app passe en arrière-plan peut ne
 * jamais aboutir : sans délai, TanStack Query attendrait cette requête indéfiniment au lieu d'en relancer
 * une, et l'écran resterait figé (par exemple sur la minute d'un match terminé depuis).
 */
const REQUEST_TIMEOUT_MS = 25_000;

function withTimeout(signal: AbortSignal | undefined): AbortSignal {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  if (!signal) return timeout;
  // `AbortSignal.any` manque sur les Safari antérieurs à 17.4 : on garde alors le signal de l'appelant.
  return typeof AbortSignal.any === 'function' ? AbortSignal.any([signal, timeout]) : signal;
}

export async function apiGet<T>(path: string, params?: Record<string, string | number | undefined>, signal?: AbortSignal): Promise<ApiSuccess<T>> {
  const query = params
    ? '?' +
      new URLSearchParams(
        Object.entries(params)
          .filter((entry): entry is [string, string | number] => entry[1] !== undefined)
          .map(([k, v]) => [k, String(v)]),
      ).toString()
    : '';

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}${query}`, { signal: withTimeout(signal), headers: { Accept: 'application/json' } });
  } catch (err) {
    // Abandon voulu par TanStack Query (page quittée, requête remplacée) : rien à signaler.
    if (err instanceof DOMException && err.name === 'AbortError' && signal?.aborted) throw err;
    throw new ApiError(0, 'network_error', 'Stativo cannot reach its server. Check that the backend is running, then try again.');
  }

  if (!res.ok) {
    let body: ApiErrorBody | null = null;
    try {
      body = (await res.json()) as ApiErrorBody;
    } catch {
      /* erreur qui n'est pas du JSON */
    }
    throw new ApiError(res.status, body?.error.code ?? 'http_error', body?.error.message ?? `Request failed with HTTP ${res.status}.`);
  }
  return (await res.json()) as ApiSuccess<T>;
}
