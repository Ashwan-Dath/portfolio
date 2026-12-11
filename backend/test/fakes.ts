/**
 * test/fakes.ts
 * In-memory stand-ins for the database repositories, plus shared test values. Route tests use these, so
 * they run in milliseconds with no PostgreSQL. (The real SQL is checked by running against Neon.)
 */
import type { GuestbookRepository, NewNote } from '../src/guestbook/guestbook.repository.js';
import { createLogger } from '../src/logger.js';
import type { ProjectsRepository } from '../src/projects/projects.repository.js';
import type { Note, Project } from '../src/types.js';

export const TEST_KEY = 'k'.repeat(32);
export const TEST_SALT = 's'.repeat(16);
export const silentLogger = createLogger('silent');

/** A guestbook "database" in an array. `created` records what was saved, for assertions. */
export function createFakeGuestbookRepository(seed: Note[] = []): GuestbookRepository & { created: NewNote[] } {
  const notes = [...seed];
  const created: NewNote[] = [];
  const savedAt: Array<{ ipHash: string; at: number }> = [];
  let nextId = 100;
  return {
    created,
    async listRecent(limit) {
      return notes.slice(0, limit);
    },
    async countRecentByIpHash(ipHash, windowMinutes) {
      const since = Date.now() - windowMinutes * 60_000;
      return savedAt.filter((entry) => entry.ipHash === ipHash && entry.at > since).length;
    },
    async create(note) {
      created.push(note);
      savedAt.push({ ipHash: note.ipHash, at: Date.now() });
      const saved: Note = {
        id: String(nextId++),
        name: note.name,
        message: note.message,
        createdAt: new Date().toISOString(),
      };
      notes.unshift(saved);
      return saved;
    },
  };
}

/** A projects "database". Search matches the first search word against titles and tech names. */
export function createFakeProjectsRepository(
  projects: Project[],
): ProjectsRepository & { searchCalls: Array<{ tsQuery: string; limit: number }> } {
  const searchCalls: Array<{ tsQuery: string; limit: number }> = [];
  return {
    searchCalls,
    async listAll() {
      return projects;
    },
    async search(tsQuery, limit) {
      searchCalls.push({ tsQuery, limit });
      const word = (tsQuery.split(' & ')[0] ?? '').replace(':*', '');
      return projects.filter((p) => `${p.title} ${p.tech.join(' ')}`.toLowerCase().includes(word)).slice(0, limit);
    },
  };
}
