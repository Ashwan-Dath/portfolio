/**
 * db/seed.ts
 * Loads seed/projects.json into the projects table. The file is the single source of truth:
 * `npm run migrate` adds missing slugs only. `npm run seed` syncs the file, updating listed rows
 * and removing rows no longer listed. Both commands are safe to repeat.
 * Used by: db/cli.ts, locally and in the deploy workflow.
 */
import { readFile } from 'node:fs/promises';
import type { Pool } from 'pg';
import { z } from 'zod';
import type { Project } from '../types.js';

/** A project as written in the seed file: the API's Project plus its display order. */
export type SeedProject = Project & { sortOrder: number };

/** The rules every project in the file must follow (they mirror the table's constraints). */
const seedProjectSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, digits and single dashes'),
  title: z.string().min(1),
  summary: z.string().min(1),
  tech: z.array(z.string().min(1)),
  highlights: z.array(z.string().min(1)).default([]),
  repoUrl: z.url().nullable(),
  liveUrl: z.url().nullable(),
  year: z.number().int().min(2000).max(2100).nullable(),
  sortOrder: z.number().int(),
});

/**
 * Checks the seed file's contents. On a mistake it throws, naming the exact place,
 * e.g. "Invalid seed file: projects[1].title: Invalid input".
 */
export function parseSeedProjects(json: unknown): SeedProject[] {
  const result = z.array(seedProjectSchema).safeParse(json);
  if (!result.success) {
    const issue = result.error.issues[0];
    const [index, ...field] = issue?.path ?? [];
    const where = index === undefined ? 'the file' : `projects[${String(index)}].${field.map(String).join('.')}`;
    throw new Error(`Invalid seed file: ${where}: ${issue?.message ?? 'Invalid input'}`);
  }
  return result.data;
}

/** Inserts only projects whose slug is missing, all in one transaction. Returns the inserted count. */
export async function seedMissingProjects(
  pool: Pool,
  file: string,
  log: (message: string) => void,
): Promise<number> {
  const projects = parseSeedProjects(JSON.parse(await readFile(file, 'utf8')));
  const client = await pool.connect();
  let inserted = 0;
  try {
    await client.query('BEGIN');
    for (const project of projects) {
      const result = await client.query(
        `INSERT INTO projects (slug, title, summary, tech, highlights, repo_url, live_url, year, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (slug) DO NOTHING`,
        [
          project.slug,
          project.title,
          project.summary,
          project.tech,
          project.highlights ?? [],
          project.repoUrl,
          project.liveUrl,
          project.year,
          project.sortOrder,
        ],
      );
      inserted += result.rowCount ?? 0;
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
  log(`Added ${inserted} missing projects.`);
  return inserted;
}

/** Upserts every project in `file` and deletes the rest, all in one transaction. Returns the count. */
export async function seedProjects(pool: Pool, file: string, log: (message: string) => void): Promise<number> {
  const projects = parseSeedProjects(JSON.parse(await readFile(file, 'utf8')));
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const project of projects) {
      // Insert, or update the existing row with the same slug ("upsert").
      await client.query(
        `INSERT INTO projects (slug, title, summary, tech, highlights, repo_url, live_url, year, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (slug) DO UPDATE SET
           title = EXCLUDED.title, summary = EXCLUDED.summary, tech = EXCLUDED.tech,
           highlights = EXCLUDED.highlights,
           repo_url = EXCLUDED.repo_url, live_url = EXCLUDED.live_url, year = EXCLUDED.year,
           sort_order = EXCLUDED.sort_order, updated_at = now()`,
        [
          project.slug,
          project.title,
          project.summary,
          project.tech,
          project.highlights ?? [],
          project.repoUrl,
          project.liveUrl,
          project.year,
          project.sortOrder,
        ],
      );
    }
    // Remove projects that were deleted from the file.
    await client.query('DELETE FROM projects WHERE slug <> ALL($1::text[])', [projects.map((p) => p.slug)]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
  log(`Seeded ${projects.length} projects.`);
  return projects.length;
}
