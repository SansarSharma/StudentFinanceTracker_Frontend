/**
 * Core/Http/api-error.spec.ts
 *
 * Proves the shared inline-error rule: inlineError() returns the ApiError to
 * show, and null for anything that isn't an ApiError, a 401 (already a logout)
 * or a 429 (already a toast). On a login call a 401 means wrong credentials and
 * is shown; a 429 still is not. Also proves ApiError.fromHttp reads the backend
 * body and falls back sensibly when there is none.
 */
import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';

import { ApiError, inlineError } from './api-error';

function apiError(status: number): ApiError {
  return new ApiError(`failure ${status}`, status, [], null, null);
}

describe('inlineError', () => {
  it('returns null for anything that is not an ApiError', () => {
    expect(inlineError(new Error('boom'))).toBeNull();
    expect(inlineError('boom')).toBeNull();
    expect(inlineError(undefined)).toBeNull();
    expect(inlineError(null)).toBeNull();
    expect(inlineError(new HttpErrorResponse({ status: 400 }))).toBeNull();
  });

  it('returns null for a 401, because the interceptor already logged out', () => {
    expect(inlineError(apiError(401))).toBeNull();
  });

  it('returns null for a 429, because the interceptor already toasted it', () => {
    expect(inlineError(apiError(429))).toBeNull();
  });

  it('returns every other ApiError unchanged', () => {
    for (const status of [0, 400, 403, 404, 409, 413, 415, 500, 503]) {
      const error = apiError(status);
      expect(inlineError(error)).withContext(`status ${status}`).toBe(error);
    }
  });

  it('on a login call returns a 401, which there means wrong credentials', () => {
    const error = apiError(401);

    expect(inlineError(error, { loginCall: true })).toBe(error);
  });

  it('on a login call still returns null for a 429', () => {
    expect(inlineError(apiError(429), { loginCall: true })).toBeNull();
  });

  it('on a login call returns other errors unchanged', () => {
    const error = apiError(403);

    expect(inlineError(error, { loginCall: true })).toBe(error);
  });
});

describe('ApiError.fromHttp', () => {
  it('reads message, details and retryAfterSeconds from the backend body', () => {
    const error = ApiError.fromHttp(
      new HttpErrorResponse({
        status: 429,
        error: { message: 'Too many attempts', details: ['slow down'], retryAfterSeconds: 30 },
      }),
    );

    expect(error.status).toBe(429);
    expect(error.message).toBe('Too many attempts');
    expect(error.details).toEqual(['slow down']);
    expect(error.retryAfterSeconds).toBe(30);
  });

  it('falls back to a readable message and empty details when there is no body', () => {
    const error = ApiError.fromHttp(new HttpErrorResponse({ status: 0, error: new ProgressEvent('error') }));

    expect(error.status).toBe(0);
    expect(error.message).toBe("Couldn't reach the server. Check your connection and try again.");
    expect(error.details).toEqual([]);
    expect(error.raw).toBeNull();
  });

  it('falls back to the Retry-After header when the body has no retryAfterSeconds', () => {
    const error = ApiError.fromHttp(
      new HttpErrorResponse({ status: 429, error: {}, headers: new HttpHeaders({ 'Retry-After': '12' }) }),
    );

    expect(error.retryAfterSeconds).toBe(12);
  });
});
