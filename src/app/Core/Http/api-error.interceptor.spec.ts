/**
 * Core/Http/api-error.interceptor.spec.ts
 *
 * Proves every structural error rule and the two exceptions: 401 logs out the
 * matching session (but not on /auth/**), 429 toasts with retryAfterSeconds,
 * 0 / 5xx go to /error except POST /account/delete (matched on method plus
 * exact path), 403 and other 4xx are only rethrown, the server-status check
 * (GET /actuator/health, matched the same way) is only ever rethrown, and a
 * JSON error body that arrives as a Blob yields the backend's message.
 */
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';

import { AuthStore } from '../State/auth.store';
import { AdminAuthStore } from '../State/admin-auth.store';
import { NotificationStore } from '../State/notification.store';
import { API_BASE_URL } from './api-base-url.token';
import { ApiError } from './api-error';
import { apiErrorInterceptor } from './api-error.interceptor';

const BASE = 'http://api.test';

function captureError(source: Observable<unknown>): Promise<unknown> {
  return new Promise((resolve) => {
    source.subscribe({ next: () => resolve('no error'), error: (err: unknown) => resolve(err) });
  });
}

describe('apiErrorInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let router: jasmine.SpyObj<Router>;
  let authStore: jasmine.SpyObj<AuthStore>;
  let adminStore: jasmine.SpyObj<AdminAuthStore>;
  let notifications: jasmine.SpyObj<NotificationStore>;

  beforeEach(() => {
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    authStore = jasmine.createSpyObj<AuthStore>('AuthStore', ['clear']);
    adminStore = jasmine.createSpyObj<AdminAuthStore>('AdminAuthStore', ['clear']);
    notifications = jasmine.createSpyObj<NotificationStore>('NotificationStore', ['push', 'clear']);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: BASE },
        { provide: Router, useValue: router },
        { provide: AuthStore, useValue: authStore },
        { provide: AdminAuthStore, useValue: adminStore },
        { provide: NotificationStore, useValue: notifications },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  function failGet(path: string, status: number, body: object = { message: `failure ${status}` }): Promise<unknown> {
    const result = captureError(http.get(`${BASE}${path}`));
    httpTesting.expectOne(`${BASE}${path}`).flush(body, { status, statusText: 'Error' });
    return result;
  }

  function failPost(path: string, status: number, body: object = { message: `failure ${status}` }): Promise<unknown> {
    const result = captureError(http.post(`${BASE}${path}`, {}));
    httpTesting.expectOne({ method: 'POST', url: `${BASE}${path}` }).flush(body, { status, statusText: 'Error' });
    return result;
  }

  describe('401', () => {
    it('on a user path clears the user session and the toasts and goes to /login', async () => {
      const err = await failGet('/worksheets', 401, { message: 'Authentication required' });

      expect(authStore.clear).toHaveBeenCalledTimes(1);
      expect(notifications.clear).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
      expect(adminStore.clear).not.toHaveBeenCalled();
      expect(err).toEqual(jasmine.any(ApiError));
      expect((err as ApiError).status).toBe(401);
    });

    it('on /account/delete logs the user out like any other user path', async () => {
      await failPost('/account/delete', 401, { message: 'Your account is no longer active' });

      expect(authStore.clear).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
    });

    it('on /admin/** clears the admin session and goes to /admin/login', async () => {
      await failGet('/admin/users', 401);

      expect(adminStore.clear).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(['/admin/login']);
      expect(authStore.clear).not.toHaveBeenCalled();
    });

    it('on /auth/** is rethrown with the message and logs nobody out', async () => {
      const err = (await failPost('/auth/login', 401, { message: 'Invalid username or password' })) as ApiError;

      expect(err.status).toBe(401);
      expect(err.message).toBe('Invalid username or password');
      expect(authStore.clear).not.toHaveBeenCalled();
      expect(adminStore.clear).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('on admin login is rethrown with no logout', async () => {
      await failPost('/auth/admin/login', 401);

      expect(adminStore.clear).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
    });
  });

  describe('429', () => {
    it('pushes an error toast with the message and retryAfterSeconds and does not navigate', async () => {
      const err = (await failPost('/auth/login', 429, {
        message: 'Too many attempts',
        retryAfterSeconds: 42,
      })) as ApiError;

      expect(notifications.push).toHaveBeenCalledOnceWith({
        kind: 'error',
        message: 'Too many attempts',
        details: undefined,
        retryAfterSeconds: 42,
      });
      expect(err.status).toBe(429);
      expect(router.navigate).not.toHaveBeenCalled();
      expect(authStore.clear).not.toHaveBeenCalled();
    });

    it('on /account/delete toasts and keeps the user signed in', async () => {
      await failPost('/account/delete', 429, { message: 'Too many attempts', retryAfterSeconds: 60 });

      expect(notifications.push).toHaveBeenCalledTimes(1);
      expect(authStore.clear).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
    });
  });

  describe('0 / 5xx', () => {
    it('a 500 navigates to /error with the status, message and details in router state', async () => {
      const err = (await failGet('/worksheets', 500, { message: 'Unexpected error', details: ['ref 1'] })) as ApiError;

      expect(router.navigate).toHaveBeenCalledOnceWith(['/error'], {
        state: { error: { status: 500, message: 'Unexpected error', details: ['ref 1'] } },
      });
      expect(err.status).toBe(500);
    });

    it('a network failure (status 0) navigates to /error', async () => {
      const result = captureError(http.get(`${BASE}/worksheets`));
      httpTesting.expectOne(`${BASE}/worksheets`).error(new ProgressEvent('error'));
      const err = (await result) as ApiError;

      expect(err.status).toBe(0);
      expect(router.navigate).toHaveBeenCalledWith(['/error'], jasmine.anything());
    });

    it('a 503 on POST /account/delete is rethrown with no navigation', async () => {
      const err = (await failPost('/account/delete', 503, {
        message: 'A credential service is currently unavailable',
      })) as ApiError;

      expect(err.status).toBe(503);
      expect(router.navigate).not.toHaveBeenCalled();
      expect(authStore.clear).not.toHaveBeenCalled();
    });

    it('a network failure on POST /account/delete is rethrown with no navigation', async () => {
      const result = captureError(http.post(`${BASE}/account/delete`, {}));
      httpTesting.expectOne(`${BASE}/account/delete`).error(new ProgressEvent('error'));
      const err = (await result) as ApiError;

      expect(err.status).toBe(0);
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('keeps the exception narrow: a 503 on GET /account/delete still goes to /error', async () => {
      await failGet('/account/delete', 503);

      expect(router.navigate).toHaveBeenCalledWith(['/error'], jasmine.anything());
    });

    it('keeps the exception narrow: a 503 on another POST path still goes to /error', async () => {
      await failPost('/account/delete-later', 503);

      expect(router.navigate).toHaveBeenCalledWith(['/error'], jasmine.anything());
    });
  });

  describe('the server-status check (GET /actuator/health)', () => {
    function expectNoSideEffects(): void {
      expect(router.navigate).not.toHaveBeenCalled();
      expect(authStore.clear).not.toHaveBeenCalled();
      expect(adminStore.clear).not.toHaveBeenCalled();
      expect(notifications.push).not.toHaveBeenCalled();
      expect(notifications.clear).not.toHaveBeenCalled();
    }

    it('a 503 (database down) is rethrown as an ApiError with no navigation', async () => {
      const err = (await failGet('/actuator/health', 503, { status: 'DOWN' })) as ApiError;

      expect(err).toEqual(jasmine.any(ApiError));
      expect(err.status).toBe(503);
      expectNoSideEffects();
    });

    it('a network failure (status 0) is rethrown with no navigation', async () => {
      const result = captureError(http.get(`${BASE}/actuator/health`));
      httpTesting.expectOne(`${BASE}/actuator/health`).error(new ProgressEvent('error'));
      const err = (await result) as ApiError;

      expect(err.status).toBe(0);
      expectNoSideEffects();
    });

    it('a 401 or a 429 neither logs anyone out nor toasts', async () => {
      await failGet('/actuator/health', 401);
      await failGet('/actuator/health', 429, { message: 'Too many requests', retryAfterSeconds: 5 });

      expectNoSideEffects();
    });

    it('keeps the exception narrow: a 503 on POST /actuator/health still goes to /error', async () => {
      await failPost('/actuator/health', 503);

      expect(router.navigate).toHaveBeenCalledWith(['/error'], jasmine.anything());
    });

    it('keeps the exception narrow: a 503 on another actuator path still goes to /error', async () => {
      await failGet('/actuator/health/readiness', 503);

      expect(router.navigate).toHaveBeenCalledWith(['/error'], jasmine.anything());
    });
  });

  describe('other statuses', () => {
    it('a 403 is rethrown and is never a logout', async () => {
      const err = (await failPost('/auth/login', 403, { message: 'Account is suspended' })) as ApiError;

      expect(err.status).toBe(403);
      expect(err.message).toBe('Account is suspended');
      expect(authStore.clear).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
    });

    it('a 400 is rethrown with its details and nothing else happens', async () => {
      const err = (await failPost('/account/delete', 400, {
        message: 'Validation failed',
        details: ['password: must not be blank'],
      })) as ApiError;

      expect(err.status).toBe(400);
      expect(err.details).toEqual(['password: must not be blank']);
      expect(authStore.clear).not.toHaveBeenCalled();
      expect(notifications.push).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
    });
  });

  describe('Blob error bodies', () => {
    function failBlobGet(blob: Blob, status: number): Promise<unknown> {
      const url = `${BASE}/csv/export?worksheetId=12`;
      const result = captureError(http.get(url, { responseType: 'blob' }));
      httpTesting.expectOne(url).flush(blob, { status, statusText: 'Error' });
      return result;
    }

    it('a JSON Blob body yields the backend message and details', async () => {
      const blob = new Blob([JSON.stringify({ message: 'Worksheet not found: 12', details: ['id: 12'] })], {
        type: 'application/json',
      });

      const err = (await failBlobGet(blob, 404)) as ApiError;

      expect(err).toEqual(jasmine.any(ApiError));
      expect(err.status).toBe(404);
      expect(err.message).toBe('Worksheet not found: 12');
      expect(err.details).toEqual(['id: 12']);
    });

    it('a JSON Blob body still goes through the normal dispatch (401 logs out)', async () => {
      const blob = new Blob([JSON.stringify({ message: 'Authentication required' })], { type: 'application/json' });

      await failBlobGet(blob, 401);

      expect(authStore.clear).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
    });

    it('falls back to the generic message when a JSON Blob cannot be parsed', async () => {
      const blob = new Blob(['not json'], { type: 'application/json' });

      const err = (await failBlobGet(blob, 404)) as ApiError;

      expect(err.status).toBe(404);
      expect(err.message).toBe('The request failed.');
    });

    it('leaves a non-JSON Blob body alone', async () => {
      const blob = new Blob(['{"message":"ignored"}'], { type: 'text/csv' });

      const err = (await failBlobGet(blob, 404)) as ApiError;

      expect(err.message).toBe('The request failed.');
    });
  });
});
