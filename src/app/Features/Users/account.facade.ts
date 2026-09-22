/**
 * Features/Users/account.facade.ts
 *
 * Orchestrates deleting the signed-in student's own account, confirmed by their
 * current password. Holds only UI state (deleting / error).
 *
 *   - Success (204): the session is cleared, the toast queue is emptied, a
 *     success toast is pushed (after clearing, so it survives the navigation)
 *     and the user lands on /login.
 *   - 400 (e.g. "Password is incorrect"): the backend message and details show
 *     inline; the user stays signed in.
 *   - 0 / 5xx: the account is still active. A fixed inline message asks the user
 *     to try again; the backend text is not shown. The error interceptor lets
 *     this call through without leaving the page.
 *   - 429 is already a toast and 401 is already a logout (both handled by the
 *     error interceptor), so neither sets an inline error.
 *
 * A second submit while a deletion is in flight is ignored.
 */
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AccountGateway } from '../../Client/Account/account.gateway';
import { ApiError, inlineError } from '../../Core/Http/api-error';
import { AuthStore } from '../../Core/State/auth.store';
import { NotificationStore } from '../../Core/State/notification.store';

const DELETION_FAILED_MESSAGE = 'Account deletion could not be completed. Please try again.';
const DELETION_SUCCEEDED_MESSAGE = 'Your account has been deleted.';

@Injectable({ providedIn: 'root' })
export class AccountFacade {
  private readonly gateway = inject(AccountGateway);
  private readonly authStore = inject(AuthStore);
  private readonly notifications = inject(NotificationStore);
  private readonly router = inject(Router);

  private readonly _deleting = signal(false);
  private readonly _error = signal<ApiError | null>(null);

  readonly deleting = this._deleting.asReadonly();
  readonly error = this._error.asReadonly();

  clearError(): void {
    this._error.set(null);
  }

  deleteAccount(password: string): void {
    if (this._deleting()) return;
    this._deleting.set(true);
    this._error.set(null);

    this.gateway.deleteAccount({ password }).subscribe({
      next: () => {
        this._deleting.set(false);
        this.authStore.clear();
        this.notifications.clear();
        this.notifications.push({ kind: 'success', message: DELETION_SUCCEEDED_MESSAGE });
        this.router.navigate(['/login']);
      },
      error: (err: unknown) => {
        this._deleting.set(false);
        const shown = inlineError(err);
        if (!shown) return;
        if (shown.status === 0 || shown.status >= 500) {
          this._error.set(new ApiError(DELETION_FAILED_MESSAGE, shown.status, [], null, null));
          return;
        }
        this._error.set(shown);
      },
    });
  }
}
