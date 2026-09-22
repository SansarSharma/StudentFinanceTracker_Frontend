/**
 * Features/Admin/admin-management.facade.ts
 *
 * Orchestrates the three admin-management actions, each with its own busy/error
 * state so one form's error doesn't bleed into another. Success toasts (the
 * create toast carries the new admin's id and stays until dismissed); errors
 * surface inline (incl. password 400 wrong-current, delete 400 self / 404
 * unknown / 409 last admin — all rethrown by the interceptor, shown here).
 */
import { Injectable, inject, signal } from '@angular/core';

import { AdminManagementGateway } from '../../Client/Admin/admin-management.gateway';
import { AdminCreateRequest, AdminPasswordChangeRequest } from '../../DataToObject/Admin/admin.request';
import { ApiError, inlineError } from '../../Core/Http/api-error';
import { NotificationStore } from '../../Core/State/notification.store';

@Injectable({ providedIn: 'root' })
export class AdminManagementFacade {
  private readonly gateway = inject(AdminManagementGateway);
  private readonly notifications = inject(NotificationStore);

  private readonly _creatingBusy = signal(false);
  private readonly _creatingError = signal<ApiError | null>(null);
  private readonly _passwordBusy = signal(false);
  private readonly _passwordError = signal<ApiError | null>(null);
  private readonly _deleteBusy = signal(false);
  private readonly _deleteError = signal<ApiError | null>(null);

  readonly creatingBusy = this._creatingBusy.asReadonly();
  readonly creatingError = this._creatingError.asReadonly();
  readonly passwordBusy = this._passwordBusy.asReadonly();
  readonly passwordError = this._passwordError.asReadonly();
  readonly deleteBusy = this._deleteBusy.asReadonly();
  readonly deleteError = this._deleteError.asReadonly();

  clearErrors(): void {
    this._creatingError.set(null);
    this._passwordError.set(null);
    this._deleteError.set(null);
  }

  createAdmin(body: AdminCreateRequest, onSuccess: () => void): void {
    if (this._creatingBusy()) return;
    this._creatingBusy.set(true);
    this._creatingError.set(null);
    this.gateway.createAdmin({ username: body.username.trim().toLowerCase(), password: body.password }).subscribe({
      next: (admin) => {
        this._creatingBusy.set(false);
        this.notifications.push({
          kind: 'success',
          message: `Admin "${admin.username}" created with id ${admin.adminId}. Keep this id: it is needed to delete this admin later.`,
          ttlMs: 0,
        });
        onSuccess();
      },
      error: (err: unknown) => {
        this._creatingBusy.set(false);
        const shown = inlineError(err);
        if (shown) this._creatingError.set(shown);
      },
    });
  }

  changePassword(body: AdminPasswordChangeRequest, onSuccess: () => void): void {
    if (this._passwordBusy()) return;
    this._passwordBusy.set(true);
    this._passwordError.set(null);
    this.gateway.changePassword(body).subscribe({
      next: () => {
        this._passwordBusy.set(false);
        this.notifications.push({ kind: 'success', message: 'Password changed.' });
        onSuccess();
      },
      error: (err: unknown) => {
        this._passwordBusy.set(false);
        const shown = inlineError(err);
        if (shown) this._passwordError.set(shown);
      },
    });
  }

  deleteAdmin(id: number, onSuccess: () => void): void {
    if (this._deleteBusy()) return;
    this._deleteBusy.set(true);
    this._deleteError.set(null);
    this.gateway.deleteAdmin(id).subscribe({
      next: (admin) => {
        this._deleteBusy.set(false);
        this.notifications.push({ kind: 'success', message: `Admin "${admin.username}" (#${admin.adminId}) deleted.` });
        onSuccess();
      },
      error: (err: unknown) => {
        this._deleteBusy.set(false);
        const shown = inlineError(err);
        if (shown) this._deleteError.set(shown);
      },
    });
  }
}