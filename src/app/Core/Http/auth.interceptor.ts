/**
 * Core/Http/auth.interceptor.ts
 *
 * Attaches the right Bearer token per destination:
 *   - /auth/**   → tokenless (login / register / admin-login are public, and a
 *     stale token there would make the backend answer 401 before the login
 *     runs).
 *   - the calls in TOKENLESS_CALLS (matched on method plus exact URL) →
 *     tokenless. GET /actuator/health is one: the server-status check is
 *     public and runs before anyone signs in.
 *   - /admin/**  → the ADMIN token (from AdminAuthStore).
 *   - everything else → the USER token (from AuthStore).
 * The one place a token touches a request. Identity is the token; no userId.
 */
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { AuthStore } from '../State/auth.store';
import { AdminAuthStore } from '../State/admin-auth.store';
import { API_BASE_URL } from './api-base-url.token';

const TOKENLESS_CALLS: ReadonlyArray<{ readonly method: string; readonly path: string }> = [
  { method: 'GET', path: '/actuator/health' },
];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authStore = inject(AuthStore);
  const adminStore = inject(AdminAuthStore);
  const baseUrl = inject(API_BASE_URL);

  const isTokenlessCall = TOKENLESS_CALLS.some(
    (call) => call.method === req.method && req.url === `${baseUrl}${call.path}`,
  );

  if (req.url.startsWith(`${baseUrl}/auth/`) || isTokenlessCall) {
    return next(req);
  }

  const isAdminApi = req.url.startsWith(`${baseUrl}/admin/`);
  const token = isAdminApi ? adminStore.token() : authStore.token();

  if (token === null) {
    return next(req);
  }

  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};