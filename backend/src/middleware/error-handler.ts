/**
 * middleware/error-handler.ts
 * Turns every failure into one JSON error shape: { error: { code, message } }.
 * Expected problems (bad input, rate limit, wrong key) get a clear message; anything unexpected is logged
 * in full but answered with a generic 500, so stack traces and internals never reach a client.
 * Used by: app.ts (registered last, after all routes).
 */
import type { ErrorRequestHandler, RequestHandler, Response } from 'express';
import type { Logger } from 'pino';
import { ZodError } from 'zod';
import { HttpError } from '../lib/http-error.js';
import type { ApiError, ErrorCode } from '../types.js';

function sendError(res: Response, status: number, code: ErrorCode, message: string): void {
  const body: ApiError = { error: { code, message } };
  res.status(status).json(body);
}

/** Any request that matched no route ends up here. */
export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new HttpError(404, 'NOT_FOUND', 'No such route.'));
};

export function createErrorHandler(logger: Logger): ErrorRequestHandler {
  return (err, _req, res, next) => {
    // If part of the answer was already sent, let Express close the connection.
    if (res.headersSent) {
      next(err);
      return;
    }
    if (err instanceof HttpError) {
      sendError(res, err.status, err.code, err.message);
      return;
    }
    // Input failed a zod schema: report the first problem, e.g. "name: Name is required".
    if (err instanceof ZodError) {
      const issue = err.issues[0];
      const field = issue?.path.map(String).join('.') || 'request';
      sendError(res, 400, 'VALIDATION_ERROR', `${field}: ${issue?.message ?? 'Invalid input'}`);
      return;
    }
    // Errors from express.json(): body over the 10 kB limit, or not valid JSON.
    const type = (err as { type?: unknown } | null)?.type;
    if (type === 'entity.too.large') {
      sendError(res, 413, 'VALIDATION_ERROR', 'Request body too large.');
      return;
    }
    if (type === 'entity.parse.failed') {
      sendError(res, 400, 'VALIDATION_ERROR', 'Request body is not valid JSON.');
      return;
    }
    logger.error({ err }, 'Unhandled error');
    sendError(res, 500, 'INTERNAL', 'Something went wrong.');
  };
}
