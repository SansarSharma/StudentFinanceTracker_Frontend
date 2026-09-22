/**
 * Core/Http/api-error.interceptor.ts
 *
 * The single error-dispatch. A request made with responseType 'blob' (CSV
 * export) receives its error body as a Blob too; when that Blob has a JSON
 * content type its text is read and parsed first, so the backend's message
 * survives. If reading or parsing fails, the original error is used unchanged.
 * Normalizes to ApiError, then:
 *   - the calls in QUIET_CALLS (matched on method plus exact URL) → rethrown
 *     with no logout, toast or navigation, whatever the status. GET
 *     /actuator/health is one: the server-status check asks it repeatedly in
 *     the background while the server wakes up, and decides for itself what a
 *     failure means.
 *   - 401 on /admin/** → clear the ADMIN session → /admin/login.
 *   - 401 on another authenticated call → clear the USER session → /login.
 *   - 401 on /auth/** → NOT a logout (wrong credentials) → rethrow for inline.
 *   - 429 → toast + retryAfterSeconds.
 *   - 0 / 5xx → full-page error, except for the calls in
 *     INLINE_SERVER_ERROR_CALLS (matched on method plus exact URL), which are
 *     rethrown so the page can show the failure and let the user retry.
 *     POST /account/delete is one: the account is still active after a failed
 *     deletion.
 *   - everything else (incl. /admin/password's 400 on wrong current password,
 *     which the backend deliberately sends as 400, not 401, so a typo never
 *     signs the admin out) → rethrow for the feature.
 */
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, from, map, of, switchMap, throwError } from 'rxjs';

import { AuthStore } from '../State/auth.store';
import { AdminAuthStore } from '../State/admin-auth.store';
import { NotificationStore } from '../State/notification.store';
import { API_BASE_URL } from './api-base-url.token';
import { ApiError } from './api-error';

const QUIET_CALLS: ReadonlyArray<{ readonly method: string; readonly path: string }> = [
  { method: 'GET', path: '/actuator/health' },
];

const INLINE_SERVER_ERROR_CALLS: ReadonlyArray<{ readonly method: string; readonly path: string }> = [
  { method: 'POST', path: '/account/delete' },
];

function withJsonBlobBodyParsed(err: HttpErrorResponse): Observable<HttpErrorResponse> {
  const body: unknown = err.error;
  if (!(body instanceof Blob) || !/json/i.test(body.type)) return of(err);
  return from(body.text()).pipe(
    map(
      (text) =>
        new HttpErrorResponse({
          error: JSON.parse(text),
          headers: err.headers,
          status: err.status,
          statusText: err.statusText,
          url: err.url ?? undefined,
        }),
    ),
    catchError(() => of(err)),
  );
}

export const apiErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const authStore = inject(AuthStore);
  const adminStore = inject(AdminAuthStore);
  const notifications = inject(NotificationStore);
  const baseUrl = inject(API_BASE_URL);

  const isAuthEndpoint = req.url.startsWith(`${baseUrl}/auth/`);
  const isAdminApi = req.url.startsWith(`${baseUrl}/admin/`);
  const isQuietCall = QUIET_CALLS.some(
    (call) => call.method === req.method && req.url === `${baseUrl}${call.path}`,
  );
  const isInlineOnServerError = INLINE_SERVER_ERROR_CALLS.some(
    (call) => call.method === req.method && req.url === `${baseUrl}${call.path}`,
  );

  const dispatch = (apiError: ApiError): Observable<never> => {
    if (isQuietCall) {
      return throwError(() => apiError);
    }

    if (apiError.status === 401 && !isAuthEndpoint) {
      if (isAdminApi) {
        adminStore.clear();
        router.navigate(['/admin/login']);
      } else {
        authStore.clear();
        notifications.clear();
        router.navigate(['/login']);
      }
      return throwError(() => apiError);
    }

    if (apiError.status === 429) {
      notifications.push({
        kind: 'error',
        message: apiError.message,
        details: apiError.details.length ? apiError.details : undefined,
        retryAfterSeconds: apiError.retryAfterSeconds ?? undefined,
      });
      return throwError(() => apiError);
    }

    if (apiError.status === 0 || apiError.status >= 500) {
      if (isInlineOnServerError) {
        return throwError(() => apiError);
      }
      router.navigate(['/error'], {
        state: {
          error: { status: apiError.status, message: apiError.message, details: apiError.details },
        },
      });
      return throwError(() => apiError);
    }

    return throwError(() => apiError);
  };

  return next(req).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse)) return throwError(() => err);
      return withJsonBlobBodyParsed(err).pipe(switchMap((parsed) => dispatch(ApiError.fromHttp(parsed))));
    }),
  );
};