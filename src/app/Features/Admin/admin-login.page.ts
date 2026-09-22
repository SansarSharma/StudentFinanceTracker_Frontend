/**
 * Features/Admin/admin-login.page.ts
 *
 * Administrator sign-in. Separate from the user login — hits POST
 * /auth/admin/login via AdminAuthFacade and, on success, lands on /admin. A 401
 * (wrong credentials) shows inline; it does NOT log out the user session, which
 * is independent. Guarded by adminGuestGuard. A line under the title says
 * whether the server is ready; it never blocks the form. Its layout comes from
 * the shared auth classes in the global stylesheet.
 */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { AdminAuthFacade } from './admin.facade';
import { BrandComponent } from '../../Shared/Ui/brand';
import { ServerStatusLineComponent } from '../../Shared/Ui/server-status-line';

@Component({
  selector: 'app-admin-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, BrandComponent, ServerStatusLineComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="auth">
      <app-brand class="auth__brand" [admin]="true" />
      <h1 class="auth__title">Admin sign-in</h1>
      <p class="auth__sub">Administrator access only.</p>
      <app-server-status-line class="auth__status" />

      <form class="auth__form" [formGroup]="form" (ngSubmit)="submit()">
        <label class="field">
          <span>Username</span>
          <input class="input" type="text" formControlName="username" autocomplete="username" autocapitalize="none" />
        </label>

        <label class="field">
          <span>Password</span>
          <input class="input" type="password" formControlName="password" autocomplete="current-password" />
        </label>

        @if (facade.error(); as err) {
          <div class="alert alert--error" role="alert">
            <p>{{ err.message }}</p>
            @if (err.details.length) {
              <ul>@for (d of err.details; track d) { <li>{{ d }}</li> }</ul>
            }
          </div>
        }

        <button type="submit" class="btn btn--primary btn--block" [disabled]="facade.submitting()">
          {{ facade.submitting() ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>
    </main>
  `,
})
export class AdminLoginPage {
  private readonly fb = inject(FormBuilder);
  readonly facade = inject(AdminAuthFacade);

  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required]],
    password: ['', [Validators.required]],
  });

  constructor() {
    this.facade.clearError();
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { username, password } = this.form.getRawValue();
    this.facade.login(username, password);
  }
}