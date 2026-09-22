/**
 * Features/Users/users.facade.spec.ts
 *
 * Proves the profile load against a fake UsersGateway: the profile goes into
 * AuthStore, a failed load shows inline, and a 401 or 429 (already handled by
 * the error interceptor) sets nothing inline.
 */
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { UsersGateway } from '../../Client/Users/users.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { AuthStore } from '../../Core/State/auth.store';
import { UserRespond } from '../../DataToObject/Users/user.respond';
import { UsersFacade } from './users.facade';

const USER: UserRespond = { id: 3, username: 'alice', accountState: 'ACTIVE', createdAt: '2026-09-01T10:00:00' };

function apiError(status: number, message: string): ApiError {
  return new ApiError(message, status, [], null, { message });
}

describe('UsersFacade', () => {
  let facade: UsersFacade;
  let gateway: jasmine.SpyObj<UsersGateway>;
  let setIdentity: jasmine.Spy;

  beforeEach(() => {
    gateway = jasmine.createSpyObj<UsersGateway>('UsersGateway', ['me']);
    setIdentity = jasmine.createSpy('setIdentity');
    TestBed.configureTestingModule({
      providers: [
        { provide: UsersGateway, useValue: gateway },
        { provide: AuthStore, useValue: { identity: signal<UserRespond | null>(null).asReadonly(), setIdentity } },
      ],
    });
    facade = TestBed.inject(UsersFacade);
  });

  it('stores the loaded profile in AuthStore', () => {
    gateway.me.and.returnValue(of(USER));

    facade.load();

    expect(setIdentity).toHaveBeenCalledOnceWith(USER);
    expect(facade.loading()).toBeFalse();
  });

  it('a failed load shows the backend message inline', () => {
    gateway.me.and.returnValue(throwError(() => apiError(500, 'Unexpected error')));

    facade.load();

    expect(facade.error()?.message).toBe('Unexpected error');
  });

  it('a 429 sets nothing inline, because the interceptor already toasts', () => {
    gateway.me.and.returnValue(throwError(() => apiError(429, 'Too many requests')));

    facade.load();

    expect(facade.error()).toBeNull();
    expect(facade.loading()).toBeFalse();
  });

  it('a 401 sets nothing inline, because the interceptor already logs out', () => {
    gateway.me.and.returnValue(throwError(() => apiError(401, 'Authentication required')));

    facade.load();

    expect(facade.error()).toBeNull();
  });
});
