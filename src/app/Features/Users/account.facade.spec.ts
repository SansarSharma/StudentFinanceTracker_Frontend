/**
 * Features/Users/account.facade.spec.ts
 *
 * Proves the account-deletion flow against a fake AccountGateway: a 204 clears
 * the session and the toasts, then toasts success and goes to /login; a 400
 * keeps the user signed in with the backend message inline; 0 / 5xx show the
 * fixed retry text instead of the backend message; 429 and 401 set nothing
 * inline; and a second submit while one is in flight is ignored.
 */
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';

import { AccountGateway } from '../../Client/Account/account.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { AuthStore } from '../../Core/State/auth.store';
import { NotificationStore } from '../../Core/State/notification.store';
import { AccountFacade } from './account.facade';

const FIXED_FAILURE = 'Account deletion could not be completed. Please try again.';

function apiError(status: number, message: string, details: string[] = []): ApiError {
  return new ApiError(message, status, details, null, { message, details });
}

describe('AccountFacade', () => {
  let facade: AccountFacade;
  let gateway: jasmine.SpyObj<AccountGateway>;
  let authStore: jasmine.SpyObj<AuthStore>;
  let notifications: jasmine.SpyObj<NotificationStore>;
  let router: jasmine.SpyObj<Router>;
  let calls: string[];

  beforeEach(() => {
    calls = [];
    gateway = jasmine.createSpyObj<AccountGateway>('AccountGateway', ['deleteAccount']);
    authStore = jasmine.createSpyObj<AuthStore>('AuthStore', ['clear']);
    notifications = jasmine.createSpyObj<NotificationStore>('NotificationStore', ['clear', 'push']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    authStore.clear.and.callFake(() => calls.push('session cleared'));
    notifications.clear.and.callFake(() => calls.push('toasts cleared'));
    notifications.push.and.callFake(() => {
      calls.push('toast pushed');
      return 1;
    });
    router.navigate.and.callFake(() => {
      calls.push('navigated');
      return Promise.resolve(true);
    });

    TestBed.configureTestingModule({
      providers: [
        { provide: AccountGateway, useValue: gateway },
        { provide: AuthStore, useValue: authStore },
        { provide: NotificationStore, useValue: notifications },
        { provide: Router, useValue: router },
      ],
    });
    facade = TestBed.inject(AccountFacade);
  });

  it('sends only the password', () => {
    gateway.deleteAccount.and.returnValue(of(undefined));

    facade.deleteAccount('correct horse');

    expect(gateway.deleteAccount).toHaveBeenCalledOnceWith({ password: 'correct horse' });
  });

  it('204 clears the session and the toasts, then toasts success and goes to /login', () => {
    gateway.deleteAccount.and.returnValue(of(undefined));

    facade.deleteAccount('correct horse');

    expect(calls).toEqual(['session cleared', 'toasts cleared', 'toast pushed', 'navigated']);
    expect(notifications.push).toHaveBeenCalledOnceWith({ kind: 'success', message: 'Your account has been deleted.' });
    expect(router.navigate).toHaveBeenCalledOnceWith(['/login']);
  });

  it('204 leaves the facade clean for the next user on this browser', () => {
    gateway.deleteAccount.and.returnValue(throwError(() => apiError(400, 'Password is incorrect')));
    facade.deleteAccount('typo');
    gateway.deleteAccount.and.returnValue(of(undefined));

    facade.deleteAccount('correct horse');

    expect(facade.deleting()).toBeFalse();
    expect(facade.error()).toBeNull();
  });

  it('400 keeps the user signed in and shows the backend message inline', () => {
    gateway.deleteAccount.and.returnValue(throwError(() => apiError(400, 'Password is incorrect')));

    facade.deleteAccount('typo');

    expect(facade.error()?.message).toBe('Password is incorrect');
    expect(facade.deleting()).toBeFalse();
    expect(authStore.clear).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('400 validation shows its details inline', () => {
    gateway.deleteAccount.and.returnValue(
      throwError(() => apiError(400, 'Validation failed', ['password: must not be blank'])),
    );

    facade.deleteAccount(' ');

    expect(facade.error()?.message).toBe('Validation failed');
    expect(facade.error()?.details).toEqual(['password: must not be blank']);
  });

  it('503 shows the fixed inline text, not the backend message, and keeps the user signed in', () => {
    gateway.deleteAccount.and.returnValue(
      throwError(() => apiError(503, 'A credential service is currently unavailable', ['internal detail'])),
    );

    facade.deleteAccount('correct horse');

    expect(facade.error()?.message).toBe(FIXED_FAILURE);
    expect(facade.error()?.details).toEqual([]);
    expect(authStore.clear).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('a network failure (status 0) shows the fixed inline text', () => {
    gateway.deleteAccount.and.returnValue(throwError(() => apiError(0, "Couldn't reach the server.")));

    facade.deleteAccount('correct horse');

    expect(facade.error()?.message).toBe(FIXED_FAILURE);
  });

  it('429 sets no inline error, because the interceptor already toasts', () => {
    gateway.deleteAccount.and.returnValue(throwError(() => apiError(429, 'Too many attempts')));

    facade.deleteAccount('typo');

    expect(facade.error()).toBeNull();
    expect(facade.deleting()).toBeFalse();
    expect(authStore.clear).not.toHaveBeenCalled();
  });

  it('401 sets no inline error, because the interceptor already logs out', () => {
    gateway.deleteAccount.and.returnValue(throwError(() => apiError(401, 'Your account is no longer active')));

    facade.deleteAccount('correct horse');

    expect(facade.error()).toBeNull();
    expect(facade.deleting()).toBeFalse();
  });

  it('ignores a second submit while a deletion is in flight', () => {
    const pending = new Subject<void>();
    gateway.deleteAccount.and.returnValue(pending);

    facade.deleteAccount('correct horse');
    facade.deleteAccount('correct horse');

    expect(gateway.deleteAccount).toHaveBeenCalledTimes(1);
    expect(facade.deleting()).toBeTrue();
  });

  it('a new submit clears the previous inline error', () => {
    gateway.deleteAccount.and.returnValue(throwError(() => apiError(400, 'Password is incorrect')));
    facade.deleteAccount('typo');
    const pending = new Subject<void>();
    gateway.deleteAccount.and.returnValue(pending);

    facade.deleteAccount('correct horse');

    expect(facade.error()).toBeNull();
  });

  it('clearError removes the inline error', () => {
    gateway.deleteAccount.and.returnValue(throwError(() => apiError(400, 'Password is incorrect')));
    facade.deleteAccount('typo');

    facade.clearError();

    expect(facade.error()).toBeNull();
  });
});
