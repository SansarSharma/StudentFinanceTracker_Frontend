/**
 * Core/Guards/admin.guard.ts
 *
 * adminGuard      — /admin/** routes need an admin token; else → /admin/login.
 * adminGuestGuard — /admin/login is for logged-out admins; a logged-in admin
 *                   hitting it goes to the dashboard.
 * Gates on the ADMIN session, independent of the user session.
 */
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AdminAuthStore } from '../State/admin-auth.store';

export const adminGuard: CanActivateFn = () => {
  const store = inject(AdminAuthStore);
  const router = inject(Router);
  return store.isAuthenticated() ? true : router.createUrlTree(['/admin/login']);
};

export const adminGuestGuard: CanActivateFn = () => {
  const store = inject(AdminAuthStore);
  const router = inject(Router);
  return store.isAuthenticated() ? router.createUrlTree(['/admin']) : true;
};