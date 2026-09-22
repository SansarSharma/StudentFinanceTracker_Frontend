/**
 * Features/Users/users.facade.ts
 *
 * Orchestrates loading the current user's profile. On success it writes the
 * profile into AuthStore (the single home for identity) rather than holding its
 * own copy — so any feature reads one source, and it's cleared on logout with
 * the rest of the session. The facade owns only UI state (loading / error).
 *
 * Identity here is DISPLAY data: the id in the profile is shown, never sent
 * back on the wire. No calculation — this is pure fetch + store.
 */
import { Injectable, inject, signal } from '@angular/core';

import { UsersGateway } from '../../Client/Users/users.gateway';
import { ApiError, inlineError } from '../../Core/Http/api-error';
import { AuthStore } from '../../Core/State/auth.store';

@Injectable({ providedIn: 'root' })
export class UsersFacade {
  private readonly gateway = inject(UsersGateway);
  private readonly authStore = inject(AuthStore);

  private readonly _loading = signal(false);
  private readonly _error = signal<ApiError | null>(null);

  /** Current profile (read-only), sourced from AuthStore. Null until loaded. */
  readonly identity = this.authStore.identity;
  /** True while GET /users/me is in flight. */
  readonly loading = this._loading.asReadonly();
  /** Last failure, for inline display. */
  readonly error = this._error.asReadonly();

  /**
   * Fetch /users/me and store it. Skips the call if the profile is already
   * loaded (unless `force`), so revisiting the page doesn't re-request.
   */
  load(force = false): void {
    if (!force && this.authStore.identity() !== null) return;

    this._loading.set(true);
    this._error.set(null);

    this.gateway.me().subscribe({
      next: (user) => {
        this.authStore.setIdentity(user);
        this._loading.set(false);
      },
      error: (err: unknown) => {
        this._loading.set(false);
        const shown = inlineError(err);
        if (shown) this._error.set(shown);
      },
    });
  }
}