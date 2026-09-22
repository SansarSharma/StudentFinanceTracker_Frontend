/**
 * Features/Admin/admin.facade.ts
 *
 * Admin auth orchestration: login (store admin token → dashboard) and logout
 * (drop admin token → admin login). Mirrors the user AuthFacade: a 401 here is
 * "wrong credentials" shown inline (admin login is an /auth/** endpoint, so the
 * interceptor rethrows rather than logging out); 429 shows as a toast.
 */
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AdminAuthGateway } from '../../Client/Admin/admin-auth.gateway';
import { AdminAuthStore } from '../../Core/State/admin-auth.store';
import { ApiError, inlineError } from '../../Core/Http/api-error';

@Injectable({ providedIn: 'root' })
export class AdminAuthFacade {
  private readonly gateway = inject(AdminAuthGateway);
  private readonly store = inject(AdminAuthStore);
  private readonly router = inject(Router);

  private readonly _submitting = signal(false);
  private readonly _error = signal<ApiError | null>(null);

  readonly submitting = this._submitting.asReadonly();
  readonly error = this._error.asReadonly();
  readonly isAuthenticated = this.store.isAuthenticated;

  clearError(): void {
    this._error.set(null);
  }

  login(username: string, password: string): void {
    if (this._submitting()) return;
    this._submitting.set(true);
    this._error.set(null);

    this.gateway.login({ username: username.trim().toLowerCase(), password }).subscribe({
      next: (resp) => {
        this.store.setToken(resp.token);
        this._submitting.set(false);
        this.router.navigate(['/admin']);
      },
      error: (err: unknown) => {
        this._submitting.set(false);
        const shown = inlineError(err, { loginCall: true });
        if (shown) this._error.set(shown);
      },
    });
  }

  logout(): void {
    this.store.clear();
    this.router.navigate(['/admin/login']);
  }
}