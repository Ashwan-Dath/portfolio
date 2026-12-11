/**
 * config.ts
 * Reads and checks the API's settings from environment variables, once, at startup.
 * A missing or wrong setting stops the server immediately with a message naming it, instead of failing
 * later in a confusing way. Values (passwords, keys) are never printed.
 * Used by: server.ts and db/cli.ts.
 */
import { existsSync } from 'node:fs';
import { z } from 'zod';

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

export type Config = {
  port: number;
  nodeEnv: 'development' | 'test' | 'production';
  databaseUrl: string;
  internalApiKey: string;
  ipHashSalt: string;
  logLevel: (typeof LOG_LEVELS)[number];
};

/** The rules for each variable. Names match the .env file and Cloud Run's settings. */
const envSchema = z.object({
  // Cloud Run tells the app which port to listen on through PORT; 8080 locally.
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  // The Neon connection string, e.g. postgresql://user:password@host/db?sslmode=require
  DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//),
  // Shared secret the Next.js server sends in X-Internal-Key. Long, so it can't be guessed.
  INTERNAL_API_KEY: z.string().min(32),
  // Mixed into visitor IPs before hashing (see lib/ip-hash.ts), so stored hashes can't be reversed.
  IP_HASH_SALT: z.string().min(16),
  LOG_LEVEL: z.enum(LOG_LEVELS).default('info'),
});

/**
 * Validates the environment and returns typed settings.
 * Throws `Invalid environment: NAME, NAME` listing every bad variable, never their values.
 */
export function loadConfig(env: Record<string, string | undefined>): Config {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const names = [...new Set(result.error.issues.map((issue) => String(issue.path[0])))];
    throw new Error(`Invalid environment: ${names.join(', ')}`);
  }
  const values = result.data;
  return {
    port: values.PORT,
    nodeEnv: values.NODE_ENV,
    databaseUrl: values.DATABASE_URL,
    internalApiKey: values.INTERNAL_API_KEY,
    ipHashSalt: values.IP_HASH_SALT,
    logLevel: values.LOG_LEVEL,
  };
}

/**
 * For local development: loads backend/.env into process.env if the file exists.
 * Production (Cloud Run) never reads a file; its settings come from Secret Manager.
 */
export function loadDotEnvIfPresent(): void {
  if (process.env.NODE_ENV === 'production') return;
  if (existsSync('.env')) process.loadEnvFile('.env');
}
