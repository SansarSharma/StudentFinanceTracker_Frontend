/**
 * Core/Http/auth.interceptor.spec.ts
 *
 * Proves the token routing: no token on /auth/** (including admin login) or on
 * the server-status check (GET /actuator/health, matched on method plus exact
 * path), the admin token on /admin/**, the user token everywhere else
 * (including /account/delete), and no Authorization header when the matching
 * session has no token. The two sessions are never mixed.
 */
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { AuthStore } from '../State/auth.store';
import { AdminAuthStore } from '../State/admin-auth.store';
import { API_BASE_URL } from './api-base-url.token';
import { authInterceptor } from './auth.interceptor';

const BASE = 'http://api.test';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  const userToken = signal<string | null>('user-token');
  const adminToken = signal<string | null>('admin-token');

  beforeEach(() => {
    userToken.set('user-token');
    adminToken.set('admin-token');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: BASE },
        { provide: AuthStore, useValue: { token: userToken.asReadonly() } },
        { provide: AdminAuthStore, useValue: { token: adminToken.asReadonly() } },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  function authHeaderOf(method: 'GET' | 'POST', path: string): string | null {
    const url = `${BASE}${path}`;
    if (method === 'GET') {
      http.get(url).subscribe();
    } else {
      http.post(url, {}).subscribe();
    }
    const req = httpTesting.expectOne({ method, url });
    const header = req.request.headers.get('Authorization');
    req.flush({});
    return header;
  }

  it('sends user login with no token even when both sessions have one', () => {
    expect(authHeaderOf('POST', '/auth/login')).toBeNull();
  });

  it('sends register with no token', () => {
    expect(authHeaderOf('POST', '/auth/register')).toBeNull();
  });

  it('sends admin login with no token', () => {
    expect(authHeaderOf('POST', '/auth/admin/login')).toBeNull();
  });

  it('sends the server-status check with no token even when both sessions have one', () => {
    expect(authHeaderOf('GET', '/actuator/health')).toBeNull();
  });

  it('keeps the tokenless exception narrow: another method or path still gets the user token', () => {
    expect(authHeaderOf('POST', '/actuator/health')).toBe('Bearer user-token');
    expect(authHeaderOf('GET', '/actuator/health/readiness')).toBe('Bearer user-token');
  });

  it('attaches the admin token to /admin/** calls', () => {
    expect(authHeaderOf('GET', '/admin/users')).toBe('Bearer admin-token');
    expect(authHeaderOf('POST', '/admin/users/7/ban')).toBe('Bearer admin-token');
  });

  it('attaches the user token to student calls', () => {
    expect(authHeaderOf('GET', '/worksheets')).toBe('Bearer user-token');
    expect(authHeaderOf('GET', '/users/me')).toBe('Bearer user-token');
  });

  it('attaches the user token to /account/delete, which is not under /auth', () => {
    expect(authHeaderOf('POST', '/account/delete')).toBe('Bearer user-token');
  });

  it('sends no header on a student call when there is no user token', () => {
    userToken.set(null);
    expect(authHeaderOf('GET', '/worksheets')).toBeNull();
  });

  it('sends no header on an admin call when there is no admin token, never falling back to the user token', () => {
    adminToken.set(null);
    expect(authHeaderOf('GET', '/admin/users')).toBeNull();
  });

  it('never sends the admin token on a student call', () => {
    userToken.set(null);
    expect(authHeaderOf('POST', '/account/delete')).toBeNull();
  });
});
