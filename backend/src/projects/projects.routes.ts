/**
 * projects/projects.routes.ts
 * The project search endpoint, mounted at /v1/projects:
 *   GET /v1/projects          → every project
 *   GET /v1/projects?q=react  → projects matching the words, best match first
 * Used by: server.ts.
 */
import express, { type Router } from 'express';
import { z } from 'zod';
import { sendWithTimings, timed } from '../lib/timing.js';
import { toPrefixTsQuery } from '../lib/tsquery.js';
import type { ProjectsRepository } from './projects.repository.js';

/** Most results a search returns. */
export const SEARCH_LIMIT = 20;

/** `q` is optional and at most 100 characters (the website's search box allows the same). */
const searchQuerySchema = z.object({ q: z.string().max(100).optional() });

export function createProjectsRouter(deps: { repo: ProjectsRepository }): Router {
  const router = express.Router();

  router.get('/', async (req, res) => {
    const { q } = searchQuerySchema.parse(req.query);
    // An empty or symbols-only query has no words to search for, so it lists everything instead.
    const tsQuery = toPrefixTsQuery(q ?? '');
    const { result: projects, ms } = await timed(() =>
      tsQuery ? deps.repo.search(tsQuery, SEARCH_LIMIT) : deps.repo.listAll(),
    );
    sendWithTimings(res, 200, { projects }, ms);
  });

  return router;
}
