/**
 * Core/Http/api-error.ts
 *
 * ApiError — the normalized shape of every backend failure.
 *
 * The backend's error body is { timestamp, status, error, message, details,
 * retryAfterSeconds }, though security and size-limit errors send fewer fields.
 * The interceptor turns ANY HttpErrorResponse into an ApiError via
 * ApiError.fromHttp(), so callers read `message` / `details` /
 * `retryAfterSeconds` and branch on the few STRUCTURAL statuses only (401, 429,
 * 0 / 5xx); every other status is displayed, not branched on.
 *
 * retryAfterSeconds is present only on a rate-limit 429 (login, register,
 * account deletion); null everywhere else. We read it from the body first, then
 * fall back to the Retry-After header.
 *
 * inlineError() is the single rule every facade uses to decide whether an error
 * is shown inline (not a 401 or 429, which the interceptor has already handled).
 */
import { HttpErrorResponse } from '@angular/common/http';

/** Raw error body exactly as the backend sends it. All fields optional — never assumed. */
export interface ApiErrorBody {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  details?: string[];
  retryAfterSeconds?: number | null;
}

/** Human-readable fallback when the backend gave us no usable `message`. */
function fallbackMessage(status: number): string {
  switch (status) {
    case 0:
      return "Couldn't reach the server. Check your connection and try again.";
    case 500:
      return 'Something went wrong on our end. Please try again.';
    case 503:
      return 'A service is temporarily unavailable. Please try again shortly.';
    default:
      return 'The request failed.';
  }
}

/** Parse a Retry-After header value (seconds form) into a number, or null. */
function parseRetryAfter(headerValue: string | null): number | null {
  if (!headerValue) return null;
  const seconds = Number.parseInt(headerValue, 10);
  return Number.isFinite(seconds) ? seconds : null;
}

export class ApiError extends Error {
  /** HTTP status; 0 when the request never reached the server (network/CORS). */
  readonly status: number;
  /** Validation messages, e.g. ["username: must not be blank"]. Never null. */
  readonly details: string[];
  /** Seconds to wait before retrying — only on a 429; null otherwise. */
  readonly retryAfterSeconds: number | null;
  /** The raw error body, when the backend sent one; null for non-JSON failures. */
  readonly raw: ApiErrorBody | null;

  constructor(
    message: string,
    status: number,
    details: string[],
    retryAfterSeconds: number | null,
    raw: ApiErrorBody | null,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.retryAfterSeconds = retryAfterSeconds;
    this.raw = raw;
  }

  /**
   * Normalize an Angular HttpErrorResponse into an ApiError.
   *
   * err.error is the JSON error body on a normal 4xx/5xx; on a network failure it's
   * typically a ProgressEvent (not our body), so we guard for a plain object.
   */
  static fromHttp(err: HttpErrorResponse): ApiError {
    const body: ApiErrorBody | null =
      err.error && typeof err.error === 'object' && !(err.error instanceof ProgressEvent)
        ? (err.error as ApiErrorBody)
        : null;

    const status = err.status;
    const message = body?.message?.trim() || fallbackMessage(status);
    const details = Array.isArray(body?.details) ? body!.details! : [];
    const retryAfterSeconds =
      body?.retryAfterSeconds ?? parseRetryAfter(err.headers?.get('Retry-After') ?? null);

    return new ApiError(message, status, details, retryAfterSeconds, body);
  }
}

/** Options for inlineError. */
export interface InlineErrorOptions {
  /**
   * True for a login or register call (under /auth/). There a 401 means wrong
   * credentials: the error interceptor rethrows it without logging out, so the
   * form must show it.
   */
  readonly loginCall?: boolean;
}

/**
 * The one rule for what a facade shows as its inline error. Returns the
 * ApiError to show, or null when nothing should appear inline:
 *   - anything that isn't an ApiError;
 *   - a 401, because the error interceptor has already logged the session out
 *     (except on a login call, see InlineErrorOptions);
 *   - a 429, because the error interceptor has already shown it as a toast.
 * Every other ApiError is returned unchanged.
 */
export function inlineError(error: unknown, options: InlineErrorOptions = {}): ApiError | null {
  if (!(error instanceof ApiError)) return null;
  if (error.status === 429) return null;
  if (error.status === 401 && !options.loginCall) return null;
  return error;
}