/**
 * middleware/require-internal-key.ts
 * Only the website's Next.js server may call /v1/*: it sends the shared secret in the X-Internal-Key header.
 * Browsers never see that key, so the API is not open to the public even though its URL is.
 * Used by: app.ts.
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import type { RequestHandler } from 'express';
import { HttpError } from '../lib/http-error.js';

/** SHA-256 of a string. Comparing fixed-length digests means the comparison can't leak the key's length. */
const digest = (value: string) => createHash('sha256').update(value).digest();

export function requireInternalKey(expectedKey: string): RequestHandler {
  const expected = digest(expectedKey);
  return (req, _res, next) => {
    const given = req.get('x-internal-key');
    // timingSafeEqual takes the same time whether the first or last byte differs, so attackers can't
    // guess the key one character at a time by measuring response times.
    if (!given || !timingSafeEqual(digest(given), expected)) {
      next(new HttpError(401, 'UNAUTHORIZED', 'Missing or invalid internal key.'));
      return;
    }
    next();
  };
}
