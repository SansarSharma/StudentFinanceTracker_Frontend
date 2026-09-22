/**
 * Features/Admin/admin.facade.spec.ts
 *
 * Proves admin sign-in against a fake AdminAuthGateway: success stores the
 * admin token and opens the console, wrong credentials (a 401 on the login
 * call) show inline, a 429 sets nothing inline because the interceptor already
 * toasts, and a second submit while one is in flight never calls the gateway.
 */
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';

import { AdminAuthGateway } from '../../Client/Admin/admin-auth.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { AdminAuthStore } from '../../Core/State/admin-auth.store';
import { AuthRespond } from '../../DataToObject/Auth/auth.respond';
import { AdminAuthFacade } from './admin.facade';

function apiError(status: number, message: string): ApiError {
  return new ApiError(message, status, [], null, { message });
}

describe('AdminAuthFacade', () => {
  let facade: AdminAuthFacade;
  let gateway: jasmine.SpyObj<AdminAuthGateway>;
  let store: jasmine.SpyObj<AdminAuthStore>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    gateway = jasmine.createSpyObj<AdminAuthGateway>('AdminAuthGateway', ['login']);
    store = jasmine.createSpyObj<AdminAuthStore>('AdminAuthStore', ['setToken', 'clear']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    TestBed.configureTestingModule({
      providers: [
        { provide: AdminAuthGateway, useValue: gateway },
        { provide: AdminAuthStore, useValue: store },
        { provide: Router, useValue: router },
      ],
    });
    facade = TestBed.inject(AdminAuthFacade);
  });

  it('success stores the admin token and opens the console', () => {
    gateway.login.and.returnValue(of({ token: 'admin-jwt', tokenType: 'Bearer' }));

    facade.login(' Root ', 'password1');

    expect(gateway.login).toHaveBeenCalledOnceWith({ username: 'root', password: 'password1' });
    expect(store.setToken).toHaveBeenCalledOnceWith('admin-jwt');
    expect(router.navigate).toHaveBeenCalledOnceWith(['/admin']);
  });

  it('wrong credentials (401 on admin login) show inline', () => {
    gateway.login.and.returnValue(throwError(() => apiError(401, 'Invalid username or password')));

    facade.login('root', 'wrong');

    expect(facade.error()?.message).toBe('Invalid username or password');
    expect(facade.submitting()).toBeFalse();
  });

  it('a 429 sets nothing inline, because the interceptor already toasts', () => {
    gateway.login.and.returnValue(throwError(() => apiError(429, 'Too many attempts')));

    facade.login('root', 'password1');

    expect(facade.error()).toBeNull();
    expect(facade.submitting()).toBeFalse();
  });

  it('a second submit while one is in flight never calls the gateway', () => {
    gateway.login.and.returnValue(new Subject<AuthRespond>());

    facade.login('root', 'password1');
    facade.login('root', 'password1');

    expect(gateway.login).toHaveBeenCalledTimes(1);
  });
});
