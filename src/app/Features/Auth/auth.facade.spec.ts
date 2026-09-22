/**
 * Features/Auth/auth.facade.spec.ts
 *
 * Proves login / register orchestration against a fake AuthGateway: a second
 * submit while one is in flight never calls the gateway, success stores the
 * token and goes to the landing route, a wrong-credentials 401 shows inline,
 * and a 429 sets nothing inline because the interceptor already toasts.
 */
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';

import { AuthGateway } from '../../Client/Auth/auth.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { AuthStore } from '../../Core/State/auth.store';
import { AuthRespond } from '../../DataToObject/Auth/auth.respond';
import { AuthFacade } from './auth.facade';

function apiError(status: number, message: string): ApiError {
  return new ApiError(message, status, [], null, { message });
}

describe('AuthFacade', () => {
  let facade: AuthFacade;
  let gateway: jasmine.SpyObj<AuthGateway>;
  let authStore: jasmine.SpyObj<AuthStore>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    gateway = jasmine.createSpyObj<AuthGateway>('AuthGateway', ['login', 'register']);
    authStore = jasmine.createSpyObj<AuthStore>('AuthStore', ['setToken']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthGateway, useValue: gateway },
        { provide: AuthStore, useValue: authStore },
        { provide: Router, useValue: router },
      ],
    });
    facade = TestBed.inject(AuthFacade);
  });

  it('a second login while one is in flight never calls the gateway', () => {
    gateway.login.and.returnValue(new Subject<AuthRespond>());

    facade.login('alice', 'password1');
    facade.login('alice', 'password1');

    expect(gateway.login).toHaveBeenCalledTimes(1);
    expect(facade.submitting()).toBeTrue();
  });

  it('a register while a login is in flight never calls the gateway', () => {
    gateway.login.and.returnValue(new Subject<AuthRespond>());

    facade.login('alice', 'password1');
    facade.register('bob', 'password1');

    expect(gateway.login).toHaveBeenCalledTimes(1);
    expect(gateway.register).not.toHaveBeenCalled();
  });

  it('success stores the token, sends the normalized username and goes to the landing route', () => {
    gateway.login.and.returnValue(of({ token: 'jwt', tokenType: 'Bearer' }));

    facade.login('  Alice ', 'password1');

    expect(gateway.login).toHaveBeenCalledOnceWith({ username: 'alice', password: 'password1' });
    expect(authStore.setToken).toHaveBeenCalledOnceWith('jwt');
    expect(router.navigate).toHaveBeenCalledOnceWith(['']);
    expect(facade.submitting()).toBeFalse();
  });

  it('a submit is accepted again once the previous one has finished', () => {
    gateway.login.and.returnValue(throwError(() => apiError(401, 'Invalid username or password')));
    facade.login('alice', 'wrong');
    gateway.login.and.returnValue(of({ token: 'jwt', tokenType: 'Bearer' }));

    facade.login('alice', 'password1');

    expect(gateway.login).toHaveBeenCalledTimes(2);
    expect(authStore.setToken).toHaveBeenCalledOnceWith('jwt');
  });

  it('wrong credentials (401 on login) show inline', () => {
    gateway.login.and.returnValue(throwError(() => apiError(401, 'Invalid username or password')));

    facade.login('alice', 'wrong');

    expect(facade.error()?.message).toBe('Invalid username or password');
    expect(facade.submitting()).toBeFalse();
  });

  it('a blocked account (403 on login) shows its message inline', () => {
    gateway.login.and.returnValue(throwError(() => apiError(403, 'Account is suspended')));

    facade.login('alice', 'password1');

    expect(facade.error()?.message).toBe('Account is suspended');
  });

  it('a 429 sets nothing inline, because the interceptor already toasts', () => {
    gateway.login.and.returnValue(throwError(() => apiError(429, 'Too many attempts')));

    facade.login('alice', 'password1');

    expect(facade.error()).toBeNull();
    expect(facade.submitting()).toBeFalse();
  });
});
