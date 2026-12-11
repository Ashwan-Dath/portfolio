/**
 * guestbook/guestbook.repository.ts
 * All guestbook SQL lives here. Routes talk to the GuestbookRepository interface, not to the database,
 * so tests can swap in an in-memory version (test/fakes.ts).
 * Every query uses $1, $2 placeholders: values are sent separately from the SQL, so visitor text can
 * never change what a query does (no SQL injection).
 * Used by: server.ts (creates it) and guestbook/guestbook.routes.ts (uses it).
 */
import type { Pool } from 'pg';
import type { Note } from '../types.js';

/** A note about to be saved. */
export type NewNote = { name: string; message: string; ipHash: string };

export interface GuestbookRepository {
  /** The newest visible notes, newest first. */
  listRecent(limit: number): Promise<Note[]>;
  /** How many notes this visitor posted in the last `windowMinutes` minutes (for the rate limit). */
  countRecentByIpHash(ipHash: string, windowMinutes: number): Promise<number>;
  /** Saves a note and returns it with its id and time. */
  create(note: NewNote): Promise<Note>;
}

/** A row as PostgreSQL returns it (pg turns timestamptz into a JavaScript Date). */
type NoteRow = { id: string; name: string; message: string; created_at: Date };

const toNote = (row: NoteRow): Note => ({
  id: row.id,
  name: row.name,
  message: row.message,
  createdAt: row.created_at.toISOString(),
});

export function createPgGuestbookRepository(pool: Pool): GuestbookRepository {
  return {
    async listRecent(limit) {
      // id::text: bigint ids can exceed JavaScript's safe integer range, so they travel as strings.
      const { rows } = await pool.query<NoteRow>(
        `SELECT id::text AS id, name, message, created_at
         FROM guestbook_notes
         WHERE NOT is_hidden
         ORDER BY created_at DESC
         LIMIT $1`,
        [limit],
      );
      return rows.map(toNote);
    },

    async countRecentByIpHash(ipHash, windowMinutes) {
      const { rows } = await pool.query<{ count: number }>(
        `SELECT count(*)::int AS count
         FROM guestbook_notes
         WHERE ip_hash = $1 AND created_at > now() - make_interval(mins => $2)`,
        [ipHash, windowMinutes],
      );
      return rows[0]?.count ?? 0;
    },

    async create(note) {
      const { rows } = await pool.query<NoteRow>(
        `INSERT INTO guestbook_notes (name, message, ip_hash)
         VALUES ($1, $2, $3)
         RETURNING id::text AS id, name, message, created_at`,
        [note.name, note.message, note.ipHash],
      );
      const row = rows[0];
      if (!row) throw new Error('INSERT returned no row');
      return toNote(row);
    },
  };
}
