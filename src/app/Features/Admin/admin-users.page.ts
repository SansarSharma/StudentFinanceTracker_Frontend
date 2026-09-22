/**
 * Features/Admin/admin-users.page.ts
 *
 * Admin user moderation (/admin/users): a table of accounts with per-row
 * Suspend / Ban / Restore actions, gated by current state. A DELETED account is
 * final and gets no actions. After an action the facade replaces that row with
 * the account the backend returns. Guarded by adminGuard. Accounts only — no
 * financial data is shown or fetched. Ban asks first in the confirmation
 * dialog and runs only on confirm. A row an action just updated gets a one-time
 * highlight when the backend's answer arrives; if the list fails to load, the
 * error shows with a Retry button in place of the table.
 */
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { AdminUsersFacade } from './admin-users.facade';
import { AdminUserRespond } from '../../DataToObject/Admin/admin-user.respond';
import { AdminShellComponent } from '../../Shared/Ui/admin-shell';
import { ConfirmDialogComponent } from '../../Shared/Ui/confirm-dialog';
import { EnumLabelPipe } from '../../Shared/Pipes/enum-label.pipe';
import { FlashDirective } from '../../Shared/Ui/flash';

@Component({
  selector: 'app-admin-users-page',
  standalone: true,
  imports: [DatePipe, EnumLabelPipe, AdminShellComponent, ConfirmDialogComponent, FlashDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-shell />
    <main class="page page--wide au">
      <header class="page-head">
        <h1 class="page-title">User accounts</h1>
      </header>

      @if (facade.error(); as err) {
        <div class="alert alert--error au__alert" [class.alert--action]="facade.loadFailed()" role="alert">
          <div class="alert__body">
            <p>{{ err.message }}</p>
            @if (err.details.length) {
              <ul>@for (d of err.details; track d) { <li>{{ d }}</li> }</ul>
            }
          </div>
          @if (facade.loadFailed()) {
            <button type="button" class="btn btn--secondary btn--sm" (click)="facade.load()">Retry</button>
          }
        </div>
      }

      @if (facade.loading()) {
        <p class="loading">Loading…</p>
      } @else if (!facade.loadFailed()) {
        @if (facade.users().length === 0) {
          <p class="empty">No accounts.</p>
        } @else {
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr><th class="num">ID</th><th>Username</th><th>State</th><th>Joined</th><th class="num">Actions</th></tr>
              </thead>
              <tbody>
                @for (u of facade.users(); track u.userId) {
                  <tr [appFlash]="changed(u)">
                    <td class="num">{{ u.userId }}</td>
                    <td class="au__user">{{ u.username }}</td>
                    <td><span class="badge badge--{{ u.accountState }}">{{ u.accountState | enumLabel }}</span></td>
                    <td class="au__date">{{ u.createdAt | date: 'mediumDate' }}</td>
                    <td class="au__actions">
                      @if (busy(u)) {
                        <span class="muted">…</span>
                      } @else if (isDeleted(u)) {
                        <span class="au__none muted" aria-label="No actions for a deleted account">-</span>
                      } @else {
                        @if (canSuspend(u)) {
                          <button type="button" class="btn btn--secondary btn--sm" (click)="facade.suspend(u.userId)">Suspend</button>
                        }
                        @if (canRestore(u)) {
                          <button type="button" class="btn btn--secondary btn--sm" (click)="facade.restore(u.userId)">Restore</button>
                        }
                        @if (canBan(u)) {
                          <button type="button" class="btn btn--danger-ghost btn--sm" (click)="confirmBan(u)">Ban</button>
                        }
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      }
    </main>

    <app-confirm-dialog
      [open]="pendingBan() !== null"
      [message]="pendingBan()?.message ?? ''"
      confirmLabel="Ban"
      [danger]="true"
      (confirmed)="runPendingBan()"
      (cancelled)="pendingBan.set(null)"
    />
  `,
  styles: [
    `
      .au__alert { margin-bottom: var(--sp-4); }
      .au__user { font-weight: var(--fw-semibold); white-space: nowrap; }
      .au__date { color: var(--c-text-2); white-space: nowrap; }
      .au__actions { text-align: right; white-space: nowrap; }
      .au__actions > * + * { margin-left: var(--sp-1); }
    `,
  ],
})
export class AdminUsersPage {
  readonly facade = inject(AdminUsersFacade);

  /** The ban waiting for the confirmation dialog, with its question. */
  readonly pendingBan = signal<{ userId: number; message: string } | null>(null);

  constructor() {
    this.facade.load();
  }

  /** The facade's latest change, when it is about this account; null otherwise. */
  changed(u: AdminUserRespond): { readonly id: number } | null {
    const change = this.facade.lastChanged();
    return change?.id === u.userId ? change : null;
  }

  busy(u: AdminUserRespond): boolean {
    return this.facade.actingId() === u.userId;
  }

  isDeleted(u: AdminUserRespond): boolean {
    return u.accountState === 'DELETED';
  }

  canSuspend(u: AdminUserRespond): boolean {
    return u.accountState === 'ACTIVE';
  }

  canRestore(u: AdminUserRespond): boolean {
    return u.accountState === 'SUSPENDED' || u.accountState === 'BANNED';
  }

  canBan(u: AdminUserRespond): boolean {
    return u.accountState === 'ACTIVE' || u.accountState === 'SUSPENDED';
  }

  confirmBan(u: AdminUserRespond): void {
    this.pendingBan.set({
      userId: u.userId,
      message: `Ban "${u.username}"? They won't be able to log in (data is retained).`,
    });
  }

  runPendingBan(): void {
    const pending = this.pendingBan();
    this.pendingBan.set(null);
    if (pending) this.facade.ban(pending.userId);
  }
}