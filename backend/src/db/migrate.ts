/**
 * db/migrate.ts
 * Applies the SQL files in migrations/ to the database, each exactly once, in name order
 * (001_..., 002_...). A bookkeeping table, schema_migrations, remembers which ones already ran.
 * Used by: db/cli.ts (`npm run migrate`), locally and in the deploy workflow.
 */
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Pool } from 'pg';

/** Migration files are named like 001_init.sql: three digits, an underscore, lowercase words. */
const MIGRATION_FILE = /^\d{3}_[a-z0-9_]+\.sql$/;

/** The migration files that haven't run yet, in the order to run them. Other files are ignored. */
export function listPendingMigrations(files: string[], applied: ReadonlySet<string>): string[] {
  return files.filter((file) => MIGRATION_FILE.test(file) && !applied.has(file)).sort();
}

/**
 * Runs every pending migration. Each one runs inside a transaction together with its bookkeeping row,
 * so a failing migration changes nothing and can simply be fixed and re-run.
 * Returns the names it applied.
 */
export async function runMigrations(pool: Pool, dir: string, log: (message: string) => void): Promise<string[]> {
  await pool.query(
    'CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())',
  );
  const { rows } = await pool.query<{ name: string }>('SELECT name FROM schema_migrations');
  const pending = listPendingMigrations(await readdir(dir), new Set(rows.map((row) => row.name)));

  for (const name of pending) {
    const sql = await readFile(path.join(dir, name), 'utf8');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
      await client.query('COMMIT');
      log(`Applied ${name}`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  if (pending.length === 0) log('Database is up to date.');
  return pending;
}
