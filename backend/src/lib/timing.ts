/**
 * lib/timing.ts
 * The API measures its own time and reports it with every answer; the website's timing chart uses
 * these numbers for the Express and PostgreSQL bars.
 * Used by: app.ts (starts the clock per request) and the route files (time database calls, send results).
 */
import type { Response } from 'express';
import type { ServerTimings } from '../types.js';

/** Rounds to one decimal place: 12.3456 → 12.3. */
const round1 = (ms: number) => Math.round(ms * 10) / 10;

/** Starts a stopwatch; calling the returned function gives the milliseconds since it started. */
export function startTimer(): () => number {
  const start = performance.now();
  return () => round1(performance.now() - start);
}

/** Runs `fn` and returns its result plus how long it took (used around database calls). */
export async function timed<T>(fn: () => Promise<T>): Promise<{ result: T; ms: number }> {
  const elapsed = startTimer();
  const result = await fn();
  return { result, ms: elapsed() };
}

/**
 * Returns a function that answers true only the first time it is called. Each Cloud Run container runs
 * one copy of the app, so "first request this app has seen" means "this request had to wait for startup".
 */
export function createColdStartTracker(): () => boolean {
  let first = true;
  return () => {
    const wasFirst = first;
    first = false;
    return wasFirst;
  };
}

/**
 * Sends a JSON answer with the measured timings attached, and the same numbers in a standard
 * Server-Timing header (browser DevTools show it in the Network tab).
 */
export function sendWithTimings(res: Response, status: number, body: Record<string, unknown>, dbMs: number): void {
  const elapsed = res.locals.elapsedMs as (() => number) | undefined;
  const timings: ServerTimings = {
    totalMs: elapsed ? elapsed() : 0,
    dbMs: round1(dbMs),
    coldStart: res.locals.coldStart === true,
  };
  res.set('Server-Timing', `db;dur=${timings.dbMs}, total;dur=${timings.totalMs}`);
  res.status(status).json({ ...body, timings });
}
