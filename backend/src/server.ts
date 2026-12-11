/**
 * server.ts
 * The program that starts the API. It wires everything together: settings → logger → database pool →
 * repositories → routes → Express app → listening on the port. It also shuts down cleanly when
 * Cloud Run (or Ctrl+C) asks it to stop.
 * Run with `npm run dev` locally, or `node dist/server.js` in the Docker image.
 */
import { createApp } from './app.js';
import { type Config, loadConfig, loadDotEnvIfPresent } from './config.js';
import { createPool } from './db/pool.js';
import { createPgGuestbookRepository } from './guestbook/guestbook.repository.js';
import { createGuestbookRouter } from './guestbook/guestbook.routes.js';
import { createLogger } from './logger.js';
import { createPgProjectsRepository } from './projects/projects.repository.js';
import { createProjectsRouter } from './projects/projects.routes.js';

loadDotEnvIfPresent();

let config: Config;
try {
  config = loadConfig(process.env);
} catch (error) {
  // A clear one-line reason ("Invalid environment: DATABASE_URL") instead of a stack trace.
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

const logger = createLogger(config.logLevel);
const pool = createPool(config.databaseUrl, logger);

const app = createApp({
  internalApiKey: config.internalApiKey,
  logger,
  routes: [
    {
      path: '/guestbook',
      router: createGuestbookRouter({ repo: createPgGuestbookRepository(pool), ipHashSalt: config.ipHashSalt }),
    },
    { path: '/projects', router: createProjectsRouter({ repo: createPgProjectsRepository(pool) }) },
  ],
});

const server = app.listen(config.port, (error) => {
  if (error) {
    logger.fatal({ err: error }, `Could not listen on port ${config.port}`);
    process.exit(1);
  }
  logger.info(`API listening on http://localhost:${config.port}`);
});

/**
 * Graceful shutdown: stop accepting new requests, let in-flight ones finish, close the database pool,
 * then exit. Cloud Run sends SIGTERM and allows 10 seconds, so give up and exit after 9.
 */
function shutdown(signal: string): void {
  logger.info(`${signal} received, shutting down`);
  setTimeout(() => process.exit(1), 9_000).unref();
  server.close(() => {
    pool.end().then(
      () => process.exit(0),
      () => process.exit(1),
    );
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
