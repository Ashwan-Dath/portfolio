/**
 * Tests for the database helpers that don't need a database: which migrations run, and seed-file checks.
 */
import { describe, expect, it } from 'vitest';
import { listPendingMigrations } from '../src/db/migrate.js';
import { parseSeedProjects } from '../src/db/seed.js';

const validProject = {
  slug: 'this-portfolio',
  title: 'This portfolio',
  summary: 'A summary.',
  tech: ['React'],
  repoUrl: null,
  liveUrl: null,
  year: 2026,
  sortOrder: 1,
};

describe('listPendingMigrations', () => {
  // Proves migrations run once each, in order, and stray files are ignored.
  it('returns unapplied NNN_name.sql files in order, ignoring other files', () => {
    expect(
      listPendingMigrations(['002_b.sql', '001_a.sql', 'README.md', '003_c.sql', 'x.sql'], new Set(['001_a.sql'])),
    ).toEqual(['002_b.sql', '003_c.sql']);
  });
});

describe('parseSeedProjects', () => {
  it('accepts a valid seed file', () => {
    const projects = parseSeedProjects([validProject, { ...validProject, slug: 'second-one', sortOrder: 2 }]);
    expect(projects).toHaveLength(2);
    expect(projects[1]?.sortOrder).toBe(2);
  });

  // Proves a mistake in the file names the exact project and field.
  it('names the bad field in a broken seed file', () => {
    expect(() => parseSeedProjects([validProject, { ...validProject, title: undefined }])).toThrow(
      /projects\[1\]\.title/,
    );
  });

  it('rejects a slug with spaces or capitals', () => {
    expect(() => parseSeedProjects([{ ...validProject, slug: 'My Project' }])).toThrow(/slug/);
  });

  // Proves the real seed file in the repo is valid.
  it('accepts the repository seed file', async () => {
    const { readFile } = await import('node:fs/promises');
    const json: unknown = JSON.parse(await readFile(new URL('../seed/projects.json', import.meta.url), 'utf8'));
    expect(parseSeedProjects(json).length).toBeGreaterThan(0);
  });
});
