/**
 * Features/Admin/admin-users.facade.ts
 *
 * Orchestrates admin user moderation: load the account list, and suspend / ban /
 * restore an account. Each action answers with the account in its new state,
 * and that response replaces the row. A 409 means the account was deleted
 * while the list was open: the backend message stays visible and the list is
 * reloaded so the row shows its DELETED state. Tracks which row is mid-action
 * so the UI can disable it. No calculation — the backend owns account state.
 *
 * `loadFailed` marks a failed list load (so the page offers Retry rather than
 * an empty list), and `lastChanged` names the account an action's response
 * just updated (so the page can highlight that row). Loading clears it.
 */
import { Injectable, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';

import { AdminUsersGateway } from '../../Client/Admin/admin-users.gateway';
import { AdminUserRespond } from '../../DataToObject/Admin/admin-user.respond';
import { ApiError, inlineError } from '../../Core/Http/api-error';

@Injectable({ providedIn: 'root' })
export class AdminUsersFacade {
  private readonly gateway = inject(AdminUsersGateway);

  private readonly _users = signal<AdminUserRespond[]>([]);
  private readonly _loading = signal(false);
  private readonly _error = signal<ApiError | null>(null);
  private readonly _actingId = signal<number | null>(null);

  readonly users = this._users.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly actingId = this._actingId.asReadonly();

  private readonly _loadFailed = signal(false);
  private readonly _lastChanged = signal<{ readonly id: number } | null>(null);

  /** True when the last load of the list failed (the rows on hand are not current). */
  readonly loadFailed = this._loadFailed.asReadonly();
  /** The account the latest action's response updated, by its userId; null until one succeeds. */
  readonly lastChanged = this._lastChanged.asReadonly();

  load(): void {
    this._error.set(null);
    this._lastChanged.set(null);
    this.fetchList();
  }

  private fetchList(): void {
    this._loading.set(true);
    this._loadFailed.set(false);
    this.gateway.list().subscribe({
      next: (list) => {
        this._users.set(list);
        this._loading.set(false);
      },
      error: (err: unknown) => {
        this._loading.set(false);
        this._loadFailed.set(true);
        const shown = inlineError(err);
        if (shown) this._error.set(shown);
      },
    });
  }

  suspend(userId: number): void {
    this.act(userId, () => this.gateway.suspend(userId));
  }

  ban(userId: number): void {
    this.act(userId, () => this.gateway.ban(userId));
  }

  restore(userId: number): void {
    this.act(userId, () => this.gateway.restore(userId));
  }

  /**
   * Run an action and replace the row with the account it returns. The action
   * is only created once the in-flight guard passes, so a second click while
   * one is running never reaches the gateway.
   */
  private act(userId: number, action: () => Observable<AdminUserRespond>): void {
    if (this._actingId() !== null) return;
    this._actingId.set(userId);
    this._error.set(null);

    action().subscribe({
      next: (user) => {
        this._users.update((list) => list.map((u) => (u.userId === user.userId ? user : u)));
        this._lastChanged.set({ id: user.userId });
        this._actingId.set(null);
      },
      error: (err: unknown) => {
        this._actingId.set(null);
        const shown = inlineError(err);
        if (!shown) return;
        this._error.set(shown);
        if (shown.status === 409) this.fetchList();
      },
    });
  }
}