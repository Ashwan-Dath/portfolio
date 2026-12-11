/**
 * Tests for the guestbook: text cleaning, IP hashing, and both endpoints (listing, saving, validation,
 * rate limit, honeypot, cold-start flag), using the in-memory repository from fakes.ts.
 */
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createGuestbookRouter } from '../src/guestbook/guestbook.routes.js';
import { cleanText } from '../src/guestbook/guestbook.schema.js';
import { hashIp } from '../src/lib/ip-hash.js';
import type { Note } from '../src/types.js';
import { createFakeGuestbookRepository, silentLogger, TEST_KEY, TEST_SALT } from './fakes.js';

const SEED: Note[] = [
  { id: '2', name: 'Meera', message: 'Nice work.', createdAt: '2026-10-28T09:12:00.000Z' },
  { id: '1', name: 'Daniel', message: 'Great search.', createdAt: '2026-10-25T16:40:00.000Z' },
];

function setup() {
  const repo = createFakeGuestbookRepository(SEED);
  const app = createApp({
    internalApiKey: TEST_KEY,
    logger: silentLogger,
    routes: [{ path: '/guestbook', router: createGuestbookRouter({ repo, ipHashSalt: TEST_SALT }) }],
  });
  const post = (body: object, ip?: string) => {
    const req = request(app).post('/v1/guestbook').set('X-Internal-Key', TEST_KEY);
    if (ip) req.set('X-Client-IP', ip);
    return req.send(body);
  };
  return { app, repo, post };
}

describe('cleanText', () => {
  // Proves invisible characters and extra blank lines go, but HTML stays as plain text.
  it('strips control chars, normalises newlines, trims', () => {
    expect(cleanText(' Ada \u0007')).toBe('Ada');
    expect(cleanText('a\r\n\r\n\r\n\r\nb')).toBe('a\n\nb');
    expect(cleanText('<script>alert(1)</script>')).toBe('<script>alert(1)</script>');
  });
});

describe('hashIp', () => {
  // Proves the hash is stable, fits the column, and depends on the secret salt.
  it('is stable, 64 hex chars, and salt-dependent', () => {
    const hash = hashIp('203.0.113.7', TEST_SALT);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hashIp('203.0.113.7', TEST_SALT)).toBe(hash);
    expect(hashIp('203.0.113.7', 'another-salt-value')).not.toBe(hash);
  });
});

describe('GET /v1/guestbook', () => {
  it('lists recent notes with timings', async () => {
    const res = await request(setup().app).get('/v1/guestbook').set('X-Internal-Key', TEST_KEY);
    expect(res.status).toBe(200);
    expect(res.body.notes).toHaveLength(2);
    expect(typeof res.body.timings.totalMs).toBe('number');
    expect(typeof res.body.timings.dbMs).toBe('number');
    expect(typeof res.body.timings.coldStart).toBe('boolean');
  });

  it.each(['0', '51'])('rejects limit=%s', async (limit) => {
    const res = await request(setup().app).get(`/v1/guestbook?limit=${limit}`).set('X-Internal-Key', TEST_KEY);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('POST /v1/guestbook', () => {
  // Proves a valid note is saved (trimmed) and the Server-Timing header is sent.
  it('creates a note', async () => {
    const res = await setup().post({ name: ' Ada ', message: 'Hi!' });
    expect(res.status).toBe(201);
    expect(res.body.note.name).toBe('Ada');
    expect(res.headers['server-timing']).toContain('db;dur=');
  });

  // Proves HTML arrives and is stored as plain text (the website shows it as text, so it's harmless).
  it('stores <script> text unchanged', async () => {
    const { repo, post } = setup();
    const message = '<b>hi</b><script>x</script>';
    const res = await post({ name: 'Mallory', message });
    expect(res.body.note.message).toBe(message);
    expect(repo.created[0]?.message).toBe(message);
  });

  it('rejects an empty name and an over-long message', async () => {
    const { post } = setup();
    const noName = await post({ name: '   ', message: 'Hi' });
    expect(noName.status).toBe(400);
    expect(noName.body.error.message).toContain('name');

    const tooLong = await post({ name: 'Ada', message: 'x'.repeat(281) });
    expect(tooLong.status).toBe(400);
    expect(tooLong.body.error.message).toContain('message');
  });

  // Proves the rate limit: 3 notes per visitor per 10 minutes, counted per visitor.
  it('rate-limits the 4th note in 10 minutes per IP', async () => {
    const { post } = setup();
    for (let i = 0; i < 3; i++) {
      expect((await post({ name: 'Ada', message: `Note ${i}` }, '203.0.113.7')).status).toBe(201);
    }
    const fourth = await post({ name: 'Ada', message: 'One more' }, '203.0.113.7');
    expect(fourth.status).toBe(429);
    expect(fourth.body.error.code).toBe('RATE_LIMITED');

    expect((await post({ name: 'Bo', message: 'Hello' }, '198.51.100.4')).status).toBe(201);
  });

  // Proves bots that fill the hidden field get a normal-looking answer, but nothing is saved.
  it('drops honeypot submissions silently', async () => {
    const { repo, post } = setup();
    const res = await post({ name: 'Bot', message: 'Buy now', website: 'spam.example' });
    expect(res.status).toBe(201);
    expect(repo.created).toHaveLength(0);
  });

  it('works without X-Client-IP', async () => {
    expect((await setup().post({ name: 'Ada', message: 'Hi' })).status).toBe(201);
  });

  // Proves only the first request a new server instance handles is flagged as a cold start.
  it('reports coldStart true only on the first request', async () => {
    const { app } = setup();
    const first = await request(app).get('/v1/guestbook').set('X-Internal-Key', TEST_KEY);
    const second = await request(app).get('/v1/guestbook').set('X-Internal-Key', TEST_KEY);
    expect(first.body.timings.coldStart).toBe(true);
    expect(second.body.timings.coldStart).toBe(false);
  });
});
