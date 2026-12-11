/**
 * lib/http-error.ts
 * An error that already knows its HTTP status and error code, e.g. 429 RATE_LIMITED.
 * Route code throws it; middleware/error-handler.ts turns it into the JSON error response.
 */
import type { ErrorCode } from '../types.js';

export class HttpError extends Error {
  readonly status: number;
  readonly code: ErrorCode;

  constructor(status: number, code: ErrorCode, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}
