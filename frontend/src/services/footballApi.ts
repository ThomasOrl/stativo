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
    res = await fetch(`${BASE}${path}${query}`, { signal, headers: { Accept: 'application/json' } });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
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
