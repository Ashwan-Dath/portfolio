/**
 * Tests for src/config.ts: defaults, type conversion, and error messages that name variables without
 * ever printing their (secret) values.
 */
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';
import { TEST_KEY, TEST_SALT } from './fakes.js';

const valid = {
  DATABASE_URL: 'postgresql://user:pass@host/db?sslmode=require',
  INTERNAL_API_KEY: TEST_KEY,
  IP_HASH_SALT: TEST_SALT,
};

describe('loadConfig', () => {
  // Proves the defaults for optional settings.
  it('applies defaults', () => {
    expect(loadConfig(valid)).toMatchObject({ port: 8080, nodeEnv: 'development', logLevel: 'info' });
  });

  // Proves environment strings are turned into numbers.
  it('reads PORT as a number', () => {
    expect(loadConfig({ ...valid, PORT: '3000' }).port).toBe(3000);
  });

  // Proves a broken setup names every problem, and never leaks a secret into the error.
  it('names every bad variable but never echoes values', () => {
    const run = () => loadConfig({ INTERNAL_API_KEY: 'short-secret' });
    expect(run).toThrow(/DATABASE_URL/);
    expect(run).toThrow(/INTERNAL_API_KEY/);
    expect(run).toThrow(/IP_HASH_SALT/);
    expect(run).not.toThrow(/short-secret/);
  });

  // Proves a non-PostgreSQL URL is caught at startup.
  it('rejects a non-postgres DATABASE_URL', () => {
    expect(() => loadConfig({ ...valid, DATABASE_URL: 'mysql://x' })).toThrow(/DATABASE_URL/);
  });
});
