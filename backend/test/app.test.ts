/**
 * Tests for src/app.ts: the public health check, the internal key, 404s, hidden internals on 500,
 * body limits, bad JSON and security headers. A tiny test router stands in for the real routes.
 */
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { silentLogger, TEST_KEY } from './fakes.js';

function buildApp() {
  const router = express.Router();
  router.get('/boom', () => {
    throw new Error('secret detail');
  });
  router.post('/echo', (req, res) => {
    res.json(req.body);
  });
  return createApp({ internalApiKey: TEST_KEY, logger: silentLogger, routes: [{ path: '/test', router }] });
}

describe('createApp', () => {
  // Proves the health check needs no key (Cloud Run and the deploy smoke test use it).
  it('GET /health is public', async () => {
    const res = await request(buildApp()).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  // Proves /v1 is closed without the internal key...
  it('rejects /v1 without the key', async () => {
    const res = await request(buildApp()).get('/v1/test/boom');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  // ...and with a wrong one.
  it('rejects /v1 with a wrong key', async () => {
    const res = await request(buildApp()).get('/v1/test/boom').set('X-Internal-Key', 'x'.repeat(32));
    expect(res.status).toBe(401);
  });

  it('returns JSON 404 for unknown routes', async () => {
    const res = await request(buildApp()).get('/v1/nope').set('X-Internal-Key', TEST_KEY);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  // Proves a crash answers with a generic message: no error text, no stack trace.
  it('hides internals on 500', async () => {
    const res = await request(buildApp()).get('/v1/test/boom').set('X-Internal-Key', TEST_KEY);
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL');
    expect(res.text).not.toContain('secret detail');
    expect(res.text).not.toContain('at ');
  });

  // Proves oversized bodies are refused before any route runs.
  it('rejects bodies over 10kb', async () => {
    const res = await request(buildApp())
      .post('/v1/test/echo')
      .set('X-Internal-Key', TEST_KEY)
      .send({ text: 'x'.repeat(11_000) });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects malformed JSON', async () => {
    const res = await request(buildApp())
      .post('/v1/test/echo')
      .set('X-Internal-Key', TEST_KEY)
      .set('Content-Type', 'application/json')
      .send('{bad');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  // Proves helmet's headers are on and Express isn't advertised.
  it('sets security headers', async () => {
    const res = await request(buildApp()).get('/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
