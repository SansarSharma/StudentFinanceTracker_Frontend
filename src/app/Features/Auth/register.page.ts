/**
 * Features/Auth/register.page.ts
 *
 * Registration form. Username rule (the backend's): ^[a-z0-9_]{3,30}$ —
 * 3-30 chars, lowercase letters + digits + underscore only.
 *
 * The validator checks the TRIM+LOWERCASE-normalized value (the backend
 * normalizes before validating), so "Alice" / " alice " are ACCEPTED and shown
 * normalized to "alice" — mixed case / surrounding space is normalized, not
 * rejected. Internal spaces, dots, other symbols, non-ASCII, and bad lengths
 * are rejected. This is UX only: the backend is the authority, so a 400
 * (InvalidUsername) is still surfaced via the same inline error path as any
 * other 400. The login form intentionally does NOT apply this rule. A line
 * under the title says whether the server is ready; it never blocks the form.
 * Its layout comes from the shared auth classes in the global stylesheet.
 */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AuthFacade } from './auth.facade';
import { BrandComponent } from '../../Shared/Ui/brand';
import { ServerStatusLineComponent } from '../../Shared/Ui/server-status-line';

/** Registration username pattern (checked against the normalized value). */
const USERNAME_RE = /^[a-z0-9_]{3,30}$/;

/**
 * Mirror of the backend rule, applied to trim+lowercase so case/padding pass.
 * An empty value passes here; the `required` validator reports it.
 */
function usernameFormatValidator(control: AbstractControl): ValidationErrors | null {
  const raw = (control.value ?? '') as string;
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  return USERNAME_RE.test(normalized) ? null : { usernameFormat: true };
}

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, BrandComponent, ServerStatusLineComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="auth">
      <app-brand class="auth__brand" />
      <h1 class="auth__title">Create account</h1>
      <app-server-status-line class="auth__status" />

      <form class="auth__form" [formGroup]="form" (ngSubmit)="submit()">
        <label class="field">
          <span>Username</span>
          <input class="input" type="text" formControlName="username" autocomplete="username" autocapitalize="none" maxlength="30" />
          <small class="hint" [class.hint--error]="showError('username', 'usernameFormat')">
            3–30 chars: letters, numbers, underscore — no spaces.
          </small>
          @if (normalizedPreview(); as norm) {
            <small class="hint">Will register as: {{ norm }}</small>
          }
        </label>

        <label class="field">
          <span>Password</span>
          <input class="input" type="password" formControlName="password" autocomplete="new-password" />
          @if (showError('password', 'minlength')) { <small class="hint hint--error">At least 8 characters.</small> }
          @if (showError('password', 'maxlength')) { <small class="hint hint--error">At most 72 characters.</small> }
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
          {{ facade.submitting() ? 'Creating…' : 'Create account' }}
        </button>
      </form>

      <p class="auth__alt">Already have an account? <a routerLink="/login">Log in</a></p>
    </main>
  `,
})
export class RegisterPage {
  private readonly fb = inject(FormBuilder);
  readonly facade = inject(AuthFacade);

  readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required, usernameFormatValidator]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });

  constructor() {
    this.facade.clearError();
  }

  showError(control: 'username' | 'password', error: string): boolean {
    const c = this.form.controls[control];
    return c.touched && c.hasError(error);
  }

  /** The normalized form, shown only when it differs from what was typed. */
  normalizedPreview(): string | null {
    const raw = this.form.controls.username.value;
    if (!raw) return null;
    const norm = raw.trim().toLowerCase();
    return norm !== raw ? norm : null;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { username, password } = this.form.getRawValue();
    this.facade.register(username, password);
  }
}