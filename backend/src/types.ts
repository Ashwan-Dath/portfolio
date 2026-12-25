/**
 * types.ts
 * The shapes of the JSON this API sends and receives.
 * Keep in sync with the first block of frontend/src/lib/api-types.ts: both apps read and write the same JSON.
 */

/** One guestbook note. `id` is a string because PostgreSQL bigint IDs can exceed JavaScript's safe integers. */
export type Note = {
  id: string;
  name: string;
  message: string;
  /** ISO 8601 timestamp, for example "2026-10-30T10:00:00.000Z". */
  createdAt: string;
};

/** One portfolio project, as shown in the Work section. */
export type Project = {
  /** URL-safe unique key, for example "this-portfolio". */
  slug: string;
  title: string;
  summary: string;
  /** Technologies used, shown as chips and used by search. */
  tech: string[];
  /** Selected work and outcomes, shown as bullets on the portfolio. */
  highlights?: string[];
  repoUrl: string | null;
  liveUrl: string | null;
  year: number | null;
};

/** Timings the API measures itself and returns with every response. */
export type ServerTimings = {
  /** Time from the request reaching Express to the response leaving it. */
  totalMs: number;
  /** Part of totalMs spent waiting for PostgreSQL. */
  dbMs: number;
  /** True on the first request a fresh Cloud Run container handles (it had to start up). */
  coldStart: boolean;
};

/** Machine-readable error codes. Clients show `message`; code is for logic and logs. */
export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'UNAUTHORIZED'
  | 'NOT_FOUND'
  | 'INTERNAL'
  | 'UPSTREAM_UNAVAILABLE';

/** Every error response has this shape. */
export type ApiError = { error: { code: ErrorCode; message: string } };
