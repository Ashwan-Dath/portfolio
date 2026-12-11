/**
 * db/pool.ts
 * A connection pool to PostgreSQL: a few database connections kept open and shared between requests,
 * so each request doesn't pay to open a new one.
 * Used by: server.ts and db/cli.ts.
 */
import pg, { type Pool } from 'pg';
import type { Logger } from 'pino';

export function createPool(databaseUrl: string, logger: Logger): Pool {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    // Small on purpose: Neon's free plan and a single Cloud Run instance don't need more.
    max: 5,
    // Close connections idle for 30 s, so Neon can go to sleep when nobody visits.
    idleTimeoutMillis: 30_000,
    // Wait up to 10 s for a connection: enough for a sleeping Neon database to wake up.
    connectionTimeoutMillis: 10_000,
  });
  // A connection that breaks while idle (e.g. Neon restarted) must not crash the server; just log it.
  pool.on('error', (error) => logger.error({ err: error }, 'Idle database connection failed'));
  // No connection is opened here: the first query opens one, which keeps server startup (cold start) fast.
  return pool;
}
