/**
 * app.ts
 * Builds the Express app: security headers, request logging, timing, JSON parsing, the public health check,
 * the key-protected /v1 routes, and the error handling, in that order.
 * It receives its routes from server.ts instead of creating them, so tests can build the same app with
 * fake data and no database.
 * Used by: server.ts and the tests.
 */
import express, { type Express, type Router } from 'express';
import helmet from 'helmet';
import type { Logger } from 'pino';
import { pinoHttp } from 'pino-http';
import { createColdStartTracker, startTimer } from './lib/timing.js';
import { createErrorHandler, notFoundHandler } from './middleware/error-handler.js';
import { requireInternalKey } from './middleware/require-internal-key.js';

export type AppDeps = {
  internalApiKey: string;
  logger: Logger;
  /** Routers to mount under /v1, e.g. { path: '/guestbook', router }. Each path starts with "/". */
  routes: Array<{ path: string; router: Router }>;
};

export function createApp(deps: AppDeps): Express {
  const app = express();
  const isColdStart = createColdStartTracker();

  // Security headers (no sniffing, no framing, no "X-Powered-By: Express" advertising the stack).
  app.use(helmet());
  // One structured log line per request: method, path, status, duration.
  app.use(pinoHttp({ logger: deps.logger }));
  // Start this request's stopwatch and note whether it is the container's first request.
  app.use((_req, res, next) => {
    res.locals.elapsedMs = startTimer();
    res.locals.coldStart = isColdStart();
    next();
  });
  // Parse JSON bodies, refusing anything over 10 kB (a note is at most a few hundred bytes).
  app.use(express.json({ limit: '10kb' }));

  // Public: lets Cloud Run and the deploy workflow check the app is up. Reveals nothing.
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Everything under /v1 needs the internal key.
  const v1 = express.Router();
  v1.use(requireInternalKey(deps.internalApiKey));
  for (const route of deps.routes) v1.use(route.path, route.router);
  app.use('/v1', v1);

  app.use(notFoundHandler);
  app.use(createErrorHandler(deps.logger));
  return app;
}
