import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { ApiErrorBody } from '../../../shared/domain';
import { ProviderError } from '../providers/FootballProvider';

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const notFound: RequestHandler = (_req, res) => {
  const body: ApiErrorBody = { error: { code: 'not_found', message: 'Resource not found.' } };
  res.status(404).json(body);
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let status = 500;
  let code = 'internal_error';
  let message = 'Unexpected server error.';

  if (err instanceof HttpError || err instanceof ProviderError) {
    status = err.status;
    code = err.code;
    message = err.message;
  } else if (err instanceof Error && err.name === 'TimeoutError') {
    status = 504;
    code = 'provider_timeout';
    message = 'The football data provider did not respond in time.';
  }

  if (status >= 500) console.error('[stativo-api]', err);
  const body: ApiErrorBody = { error: { code, message } };
  res.status(status).json(body);
};
