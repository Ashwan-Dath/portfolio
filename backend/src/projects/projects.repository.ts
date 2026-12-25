/**
 * projects/projects.repository.ts
 * All project SQL lives here, behind the ProjectsRepository interface (tests use an in-memory version).
 * Used by: server.ts (creates it) and projects/projects.routes.ts (uses it).
 */
import type { Pool } from 'pg';
import type { Project } from '../types.js';

export interface ProjectsRepository {
  /** Every project, in display order. */
  listAll(): Promise<Project[]>;
  /** Projects matching a tsquery (see lib/tsquery.ts), best match first. */
  search(tsQuery: string, limit: number): Promise<Project[]>;
}

/** A row as PostgreSQL returns it (snake_case columns; text[] arrives as a JavaScript array). */
type ProjectRow = {
  slug: string;
  title: string;
  summary: string;
  tech: string[];
  highlights: string[];
  repo_url: string | null;
  live_url: string | null;
  year: number | null;
};

const toProject = (row: ProjectRow): Project => ({
  slug: row.slug,
  title: row.title,
  summary: row.summary,
  tech: row.tech,
  highlights: row.highlights,
  repoUrl: row.repo_url,
  liveUrl: row.live_url,
  year: row.year,
});

const COLUMNS = 'slug, title, summary, tech, highlights, repo_url, live_url, year';

export function createPgProjectsRepository(pool: Pool): ProjectsRepository {
  return {
    async listAll() {
      const { rows } = await pool.query<ProjectRow>(
        `SELECT ${COLUMNS} FROM projects ORDER BY sort_order, year DESC NULLS LAST`,
      );
      return rows.map(toProject);
    },

    async search(tsQuery, limit) {
      // to_tsquery('english', ...) stems words like the search_vector column does ("hooks" → "hook").
      // @@ means "matches"; the GIN index makes it fast. ts_rank scores title and tech matches higher.
      const { rows } = await pool.query<ProjectRow>(
        `SELECT ${COLUMNS}
         FROM projects, to_tsquery('english', $1) AS query
         WHERE search_vector @@ query
         ORDER BY ts_rank(search_vector, query) DESC, sort_order
         LIMIT $2`,
        [tsQuery, limit],
      );
      return rows.map(toProject);
    },
  };
}
