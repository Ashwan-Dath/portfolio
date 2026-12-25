/**
 * db/cli.ts
 * Command-line entry for database jobs:
 *   npm run migrate   → apply migrations and add seed projects whose slugs are missing
 *   npm run seed      → load seed/projects.json into the projects table
 * It needs only DATABASE_URL (from backend/.env locally, or the environment in the deploy workflow).
 * Run from the backend folder, so the relative paths below find migrations/ and seed/.
 */
import path from 'node:path';
import { loadDotEnvIfPresent } from '../config.js';
import { createLogger } from '../logger.js';
import { runMigrations } from './migrate.js';
import { createPool } from './pool.js';
import { seedMissingProjects, seedProjects } from './seed.js';

const command = process.argv[2];
if (command !== 'migrate' && command !== 'seed') {
  console.error('Usage: tsx src/db/cli.ts <migrate|seed>');
  process.exit(1);
}

loadDotEnvIfPresent();
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is not set. Copy .env.example to .env and paste your Neon connection string.');
  process.exit(1);
}

const logger = createLogger('info');
const pool = createPool(databaseUrl, logger);
const log = (message: string) => logger.info(message);

try {
  if (command === 'migrate') {
    await runMigrations(pool, path.resolve('migrations'), log);
    await seedMissingProjects(pool, path.resolve('seed', 'projects.json'), log);
  } else {
    await seedProjects(pool, path.resolve('seed', 'projects.json'), log);
  }
} catch (error) {
  logger.error({ err: error }, `${command} failed`);
  process.exitCode = 1;
} finally {
  // Close the connections so the process can exit.
  await pool.end();
}
