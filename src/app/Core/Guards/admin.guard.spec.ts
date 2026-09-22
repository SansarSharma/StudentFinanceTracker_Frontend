/**
 * Core/Guards/admin.guard.spec.ts
 *
 * Proves adminGuard and adminGuestGuard gate on the admin session only: a
 * signed-in student does not get into the admin console, a signed-out admin is
 * sent to /admin/login, and a signed-in admin is sent from the admin login to
 * /admin.
 */
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, CanActivateFn, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';

import { AuthStore } from '../State/auth.store';
import { AdminAuthStore } from '../State/admin-auth.store';
import { adminGuard, adminGuestGuard } from './admin.guard';

describe('adminGuard and adminGuestGuard', () => {
  const adminSignedIn = signal(false);

  beforeEach(() => {
    adminSignedIn.set(false);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AdminAuthStore, useValue: { isAuthenticated: adminSignedIn.asReadonly() } },
        { provide: AuthStore, useValue: { isAuthenticated: signal(true).asReadonly() } },
      ],
    });
  });

  function run(guard: CanActivateFn): boolean | string {
    const result = TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    return result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : (result as boolean);
  }

  it('adminGuard sends a request with no admin session to /admin/login, even with a student signed in', () => {
    expect(run(adminGuard)).toBe('/admin/login');
  });

  it('adminGuard lets a signed-in admin through', () => {
    adminSignedIn.set(true);
    expect(run(adminGuard)).toBeTrue();
  });

  it('adminGuestGuard sends a signed-in admin to /admin', () => {
    adminSignedIn.set(true);
    expect(run(adminGuestGuard)).toBe('/admin');
  });

  it('adminGuestGuard lets a signed-out admin reach the admin login', () => {
    expect(run(adminGuestGuard)).toBeTrue();
  });
});
