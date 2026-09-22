/**
 * Features/Auth/login.page.ts
 *
 * Login form. Thin page: binds a form to AuthFacade, shows the backend's
 * message/details inline on failure. Guarded by guestGuard (logged-in users
 * bounce to home). On entry it clears any error left over from the register
 * page, which shares AuthFacade. A line under the title says whether the
 * server is ready; it never blocks the form. Its layout comes from the shared
 * auth classes in the global stylesheet.
 */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AuthFacade } from './auth.facade';
import { BrandComponent } from '../../Shared/Ui/brand';
import { ServerStatusLineComponent } from '../../Shared/Ui/server-status-line';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, BrandComponent, ServerStatusLineComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="auth">
      <app-brand class="auth__brand" />
      <h1 class="auth__title">Log in</h1>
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
          {{ facade.submitting() ? 'Logging in…' : 'Log in' }}
        </button>
      </form>

      <p class="auth__alt">No account? <a routerLink="/register">Register</a></p>
    </main>
  `,
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  readonly facade = inject(AuthFacade);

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