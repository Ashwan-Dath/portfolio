/**
 * Tests for project search: turning typed text into a safe prefix tsquery, and the endpoint itself.
 */
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { toPrefixTsQuery } from '../src/lib/tsquery.js';
import { createProjectsRouter } from '../src/projects/projects.routes.js';
import type { Project } from '../src/types.js';
import { createFakeProjectsRepository, silentLogger, TEST_KEY } from './fakes.js';

const PROJECTS: Project[] = [
  { slug: 'a', title: 'Portfolio', summary: 's', tech: ['React', 'PostgreSQL'], repoUrl: null, liveUrl: null, year: 2026 },
  { slug: 'b', title: 'Payments', summary: 's', tech: ['Java'], repoUrl: null, liveUrl: null, year: 2024 },
];

function setup() {
  const repo = createFakeProjectsRepository(PROJECTS);
  const app = createApp({
    internalApiKey: TEST_KEY,
    logger: silentLogger,
    routes: [{ path: '/projects', router: createProjectsRouter({ repo }) }],
  });
  const get = (query = '') => request(app).get(`/v1/projects${query}`).set('X-Internal-Key', TEST_KEY);
  return { repo, get };
}

describe('toPrefixTsQuery', () => {
  // Proves typed text becomes letters-and-digits words with prefix matching, so it's safe for to_tsquery.
  it.each([
    ['  React  hooks!! ', 'react:* & hooks:*'],
    ['Next.js', 'next:* & js:*'],
    ["'; DROP TABLE", 'drop:* & table:*'],
    ['café', 'café:*'],
    ['', null],
    ['!!! ---', null],
  ])('toPrefixTsQuery(%j) → %j', (input, expected) => {
    expect(toPrefixTsQuery(input)).toBe(expected);
  });

  // Proves a huge paste becomes a small query.
  it('keeps at most 8 words of at most 32 characters', () => {
    expect(toPrefixTsQuery('a b c d e f g h i j')?.split(' & ')).toHaveLength(8);
    expect(toPrefixTsQuery('x'.repeat(40))).toBe(`${'x'.repeat(32)}:*`);
  });
});

describe('GET /v1/projects', () => {
  it('lists all projects when there is no q', async () => {
    const { repo, get } = setup();
    const res = await get();
    expect(res.status).toBe(200);
    expect(res.body.projects).toHaveLength(2);
    expect(repo.searchCalls).toHaveLength(0);
    expect(typeof res.body.timings.dbMs).toBe('number');
  });

  // Proves a search hands PostgreSQL the prefix query and the result limit.
  it('searches with a prefix tsquery', async () => {
    const { repo, get } = setup();
    await get('?q=react%20hooks');
    expect(repo.searchCalls[0]).toEqual({ tsQuery: 'react:* & hooks:*', limit: 20 });
  });

  it('lists everything when q has only symbols', async () => {
    const { repo, get } = setup();
    const res = await get('?q=%25%25%25');
    expect(res.body.projects).toHaveLength(2);
    expect(repo.searchCalls).toHaveLength(0);
  });

  it('rejects q over 100 characters', async () => {
    const res = await setup().get(`?q=${'a'.repeat(101)}`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
