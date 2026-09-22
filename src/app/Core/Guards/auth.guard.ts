/**
 * Core/Guards/auth.guard.ts
 *
 * authGuard  — app routes require a token; otherwise redirect to /welcome,
 *              which checks that the server is awake before offering to log in.
 * guestGuard — /welcome, /login and /register are for logged-OUT users; a
 *              logged-in user hitting them is sent home.
 *
 * Identity is the token: guards gate on AuthStore.isAuthenticated(), never an id.
 */
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthStore } from '../State/auth.store';

export const authGuard: CanActivateFn = () => {
  const authStore = inject(AuthStore);
  const router = inject(Router);
  return authStore.isAuthenticated() ? true : router.createUrlTree(['/welcome']);
};

export const guestGuard: CanActivateFn = () => {
  const authStore = inject(AuthStore);
  const router = inject(Router);
  return authStore.isAuthenticated() ? router.createUrlTree(['']) : true;
};