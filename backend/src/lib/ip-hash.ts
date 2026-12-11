/**
 * lib/ip-hash.ts
 * Turns a visitor's IP address into a one-way fingerprint for the rate limit. The same IP always gives
 * the same hash, but the IP can't be recovered from it, and the secret salt stops anyone from hashing
 * every possible IP to reverse it. The real IP is never stored.
 * Used by: guestbook/guestbook.routes.ts.
 */
import { createHash } from 'node:crypto';

/** SHA-256 of "salt:ip", as 64 hex characters (fits the char(64) ip_hash column). */
export function hashIp(ip: string, salt: string): string {
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex');
}
