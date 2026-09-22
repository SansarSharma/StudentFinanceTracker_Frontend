/**
 * Core/Guards/auth.guard.spec.ts
 *
 * Proves authGuard and guestGuard gate on the user session only: a signed-out
 * user is sent to /welcome, a signed-in user is sent away from the welcome and
 * login pages to the landing route.
 */
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';

import { AuthStore } from '../State/auth.store';
import { authGuard, guestGuard } from './auth.guard';

describe('authGuard and guestGuard', () => {
  const signedIn = signal(false);

  beforeEach(() => {
    signedIn.set(false);
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthStore, useValue: { isAuthenticated: signedIn.asReadonly() } }],
    });
  });

  function run(guard: CanActivateFn): boolean | string {
    const result = TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    return result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : (result as boolean);
  }

  it('authGuard sends a signed-out user to /welcome', () => {
    expect(run(authGuard)).toBe('/welcome');
  });

  it('authGuard lets a signed-in user through', () => {
    signedIn.set(true);
    expect(run(authGuard)).toBeTrue();
  });

  it('guestGuard sends a signed-in user to the landing route', () => {
    signedIn.set(true);
    expect(run(guestGuard)).toBe('/');
  });

  it('guestGuard lets a signed-out user reach the login pages', () => {
    expect(run(guestGuard)).toBeTrue();
  });
});
