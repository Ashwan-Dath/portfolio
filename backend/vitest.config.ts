/**
 * vitest.config.ts
 * Settings for the API's unit tests (`npm test`). They run in plain Node with fake repositories,
 * so no database is needed to run them.
 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
});
