/**
 * Features/Auth/auth.facade.ts
 *
 * Orchestrates login/register: call the gateway -> on success store the token
 * and navigate home -> on error expose it for the page to show inline. Holds
 * only UI state (submitting / error); it computes nothing.
 *
 * Username handling: usernames are case-insensitive and trimmed server-side
 * (`Alice`, ` alice ` and `ALICE` are one account), so we trim + lowercase the
 * username here (one place, both flows). Passwords are sent verbatim, never
 * trimmed.
 *
 * 429 is surfaced by the interceptor's toast, so we DON'T also set it inline
 * (no double-report). A 401 here means wrong credentials, not an expired
 * session, so it is shown inline like every other error. On success the user
 * lands on the guarded worksheets list ('').
 */
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';

import { AuthGateway } from '../../Client/Auth/auth.gateway';
import { AuthRespond } from '../../DataToObject/Auth/auth.respond';
import { ApiError, inlineError } from '../../Core/Http/api-error';
import { AuthStore } from '../../Core/State/auth.store';

@Injectable({ providedIn: 'root' })
export class AuthFacade {
  private readonly gateway = inject(AuthGateway);
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  private readonly _submitting = signal(false);
  private readonly _error = signal<ApiError | null>(null);

  /** True while a login/register request is in flight (disables the submit). */
  readonly submitting = this._submitting.asReadonly();
  /** Last failure to show inline (null when none / cleared / a 429). */
  readonly error = this._error.asReadonly();

  login(username: string, password: string): void {
    this.submit(() => this.gateway.login({ username: this.normalize(username), password }));
  }

  register(username: string, password: string): void {
    this.submit(() => this.gateway.register({ username: this.normalize(username), password }));
  }

  /** Clear the inline error (pages call this on entry so stale errors don't linger). */
  clearError(): void {
    this._error.set(null);
  }

  private normalize(username: string): string {
    return username.trim().toLowerCase();
  }

  /** Runs the call only once the in-flight guard passes, so a blocked submit never reaches the gateway. */
  private submit(call: () => Observable<AuthRespond>): void {
    if (this._submitting()) return;
    this._submitting.set(true);
    this._error.set(null);

    call().subscribe({
      next: (resp) => {
        this.authStore.setToken(resp.token);
        this._submitting.set(false);
        this.router.navigate(['']);
      },
      error: (err: unknown) => {
        this._submitting.set(false);
        const shown = inlineError(err, { loginCall: true });
        if (shown) this._error.set(shown);
      },
    });
  }
}