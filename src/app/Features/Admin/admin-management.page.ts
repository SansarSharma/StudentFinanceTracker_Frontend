/**
 * Features/Admin/admin-management.page.ts
 *
 * Admin management (/admin/manage): create a new admin, change your own
 * password, and delete an admin by id. The backend has no GET /admin/admins,
 * so delete takes a typed id (no pick-list). Each form shows the
 * backend's own message/details inline (e.g. password 400 wrong-current, delete
 * 400 self / 404 unknown / 409 last admin). Guarded by adminGuard. Deleting an
 * admin asks first in the confirmation dialog and runs only on confirm.
 */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { AdminManagementFacade } from './admin-management.facade';
import { AdminShellComponent } from '../../Shared/Ui/admin-shell';
import { ConfirmDialogComponent } from '../../Shared/Ui/confirm-dialog';

@Component({
  selector: 'app-admin-management-page',
  standalone: true,
  imports: [ReactiveFormsModule, AdminShellComponent, ConfirmDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-shell />
    <main class="page am">
      <header class="page-head">
        <h1 class="page-title">Admin management</h1>
      </header>

      <section class="card">
        <h2 class="card__title">Create admin</h2>
        <form class="am__form" [formGroup]="createForm" (ngSubmit)="create()">
          <label class="field">Username
            <input class="input" type="text" formControlName="username" autocapitalize="none" maxlength="50" />
          </label>
          <label class="field">Password
            <input class="input" type="password" formControlName="password" autocomplete="new-password" />
            @if (show(createForm, 'password', 'minlength')) { <small class="hint hint--error">At least 8 characters.</small> }
            @if (show(createForm, 'password', 'maxlength')) { <small class="hint hint--error">At most 72 characters.</small> }
          </label>
          @if (facade.creatingError(); as err) { <div class="alert alert--error" role="alert"><p>{{ err.message }}</p></div> }
          <button type="submit" class="btn btn--primary" [disabled]="facade.creatingBusy()">
            {{ facade.creatingBusy() ? 'Creating…' : 'Create admin' }}
          </button>
        </form>
      </section>

      <section class="card">
        <h2 class="card__title">Change my password</h2>
        <form class="am__form" [formGroup]="passwordForm" (ngSubmit)="changePassword()">
          <label class="field">Current password
            <input class="input" type="password" formControlName="currentPassword" autocomplete="current-password" />
          </label>
          <label class="field">New password
            <input class="input" type="password" formControlName="newPassword" autocomplete="new-password" />
            @if (show(passwordForm, 'newPassword', 'minlength')) { <small class="hint hint--error">At least 8 characters.</small> }
            @if (show(passwordForm, 'newPassword', 'maxlength')) { <small class="hint hint--error">At most 72 characters.</small> }
          </label>
          @if (facade.passwordError(); as err) { <div class="alert alert--error" role="alert"><p>{{ err.message }}</p></div> }
          <button type="submit" class="btn btn--primary" [disabled]="facade.passwordBusy()">
            {{ facade.passwordBusy() ? 'Saving…' : 'Change password' }}
          </button>
        </form>
      </section>

      <section class="card card--danger">
        <h2 class="card__title">Delete admin</h2>
        <p class="am__note">There's no admin list endpoint, so enter the admin's id directly.</p>
        <form class="am__form" [formGroup]="deleteForm" (ngSubmit)="deleteAdmin()">
          <label class="field">Admin id
            <input class="input" type="number" min="1" formControlName="id" />
          </label>
          @if (facade.deleteError(); as err) { <div class="alert alert--error" role="alert"><p>{{ err.message }}</p></div> }
          <button type="submit" class="btn btn--danger" [disabled]="facade.deleteBusy()">
            {{ facade.deleteBusy() ? 'Deleting…' : 'Delete admin' }}
          </button>
        </form>
      </section>
    </main>

    <app-confirm-dialog
      [open]="pendingDelete() !== null"
      [message]="pendingDelete()?.message ?? ''"
      confirmLabel="Delete"
      [danger]="true"
      (confirmed)="runPendingDelete()"
      (cancelled)="pendingDelete.set(null)"
    />
  `,
  styles: [
    `
      .am { display: flex; flex-direction: column; gap: var(--sp-5); max-width: var(--page-read); }
      .am .page-head { margin-bottom: 0; }
      .am__form { display: flex; flex-direction: column; gap: var(--sp-4); }
      .am__form .btn { align-self: flex-start; }
      .am__note { margin: calc(var(--sp-2) * -1) 0 var(--sp-4); color: var(--c-text-2); font-size: var(--fs-sm); }
    `,
  ],
})
export class AdminManagementPage {
  private readonly fb = inject(FormBuilder);
  readonly facade = inject(AdminManagementFacade);

  readonly createForm = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.maxLength(50)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });

  readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });

  readonly deleteForm = this.fb.nonNullable.group({
    id: [null as number | null, [Validators.required, Validators.min(1)]],
  });

  /** The admin deletion waiting for the confirmation dialog, with its question. */
  readonly pendingDelete = signal<{ id: number; message: string } | null>(null);

  constructor() {
    this.facade.clearErrors();
  }

    show(form: FormGroup, control: string, error: string): boolean {
    const c = form.get(control);
    return !!c && c.touched && c.hasError(error);
  }

  create(): void {
    if (this.createForm.invalid) {
      this.createForm.markAllAsTouched();
      return;
    }
    this.facade.createAdmin(this.createForm.getRawValue(), () => this.createForm.reset({ username: '', password: '' }));
  }

  changePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.facade.changePassword(this.passwordForm.getRawValue(), () =>
      this.passwordForm.reset({ currentPassword: '', newPassword: '' }),
    );
  }

  deleteAdmin(): void {
    if (this.deleteForm.invalid) {
      this.deleteForm.markAllAsTouched();
      return;
    }
    const id = this.deleteForm.getRawValue().id as number;
    this.pendingDelete.set({ id, message: `Delete admin #${id}? This can't be undone.` });
  }

  runPendingDelete(): void {
    const pending = this.pendingDelete();
    this.pendingDelete.set(null);
    if (pending) this.facade.deleteAdmin(pending.id, () => this.deleteForm.reset({ id: null }));
  }
}