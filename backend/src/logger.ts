/**
 * logger.ts
 * Structured logging with pino: every log line is one JSON object, which Google Cloud Logging reads
 * directly (its level shows as a coloured severity, and fields become searchable).
 * Used by: server.ts (the app's logger), app.ts (one line per request), db/cli.ts.
 */
import { pino, type LevelWithSilent, type Logger } from 'pino';

/** pino's level names mapped to the severity names Google Cloud Logging understands. */
const SEVERITY: Record<string, string> = {
  trace: 'DEBUG',
  debug: 'DEBUG',
  info: 'INFO',
  warn: 'WARNING',
  error: 'ERROR',
  fatal: 'CRITICAL',
};

export function createLogger(level: LevelWithSilent): Logger {
  return pino({
    level,
    // Cloud Logging shows the `message` field as the log line's text.
    messageKey: 'message',
    formatters: {
      level: (label) => ({ severity: SEVERITY[label] ?? 'DEFAULT' }),
    },
    // Never write secrets into the logs, even though request headers are logged.
    redact: {
      paths: ['req.headers["x-internal-key"]', 'req.headers.cookie', 'req.headers.authorization'],
      censor: '[redacted]',
    },
  });
}
