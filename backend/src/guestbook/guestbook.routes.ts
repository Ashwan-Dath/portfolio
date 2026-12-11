/**
 * guestbook/guestbook.routes.ts
 * The guestbook endpoints, mounted at /v1/guestbook:
 *   GET  /v1/guestbook?limit=20  → the newest notes
 *   POST /v1/guestbook           → save a note { name, message, website? }
 * Both answers include timings, which the website's timing chart shows.
 * Used by: server.ts.
 */
import express, { type Router } from 'express';
import { HttpError } from '../lib/http-error.js';
import { hashIp } from '../lib/ip-hash.js';
import { sendWithTimings, timed } from '../lib/timing.js';
import type { GuestbookRepository } from './guestbook.repository.js';
import { createNoteSchema, listNotesQuerySchema } from './guestbook.schema.js';

/** Each visitor may post this many notes per window. */
export const RATE_LIMIT = { maxNotes: 3, windowMinutes: 10 } as const;

export function createGuestbookRouter(deps: { repo: GuestbookRepository; ipHashSalt: string }): Router {
  const router = express.Router();

  router.get('/', async (req, res) => {
    // Invalid input throws a ZodError, which the error handler turns into a 400.
    const { limit } = listNotesQuerySchema.parse(req.query);
    const { result: notes, ms } = await timed(() => deps.repo.listRecent(limit));
    sendWithTimings(res, 200, { notes }, ms);
  });

  router.post('/', async (req, res) => {
    const input = createNoteSchema.parse(req.body);

    // Honeypot filled in: a bot. Answer exactly like a success so it learns nothing, but save nothing.
    if (input.website?.trim()) {
      const note = { id: '0', name: input.name, message: input.message, createdAt: new Date().toISOString() };
      sendWithTimings(res, 201, { note }, 0);
      return;
    }

    // The website's server forwards the visitor's IP in X-Client-IP (only it holds the internal key,
    // so the header can be trusted). Without it, all such requests share one "unknown" bucket.
    const ip = req.get('x-client-ip')?.trim() || 'unknown';
    const ipHash = hashIp(ip, deps.ipHashSalt);

    // Both queries count as database time on the timing chart.
    const { result: note, ms } = await timed(async () => {
      const recent = await deps.repo.countRecentByIpHash(ipHash, RATE_LIMIT.windowMinutes);
      if (recent >= RATE_LIMIT.maxNotes) {
        throw new HttpError(429, 'RATE_LIMITED', 'You can leave 3 notes every 10 minutes. Please try again later.');
      }
      return deps.repo.create({ name: input.name, message: input.message, ipHash });
    });
    sendWithTimings(res, 201, { note }, ms);
  });

  return router;
}
