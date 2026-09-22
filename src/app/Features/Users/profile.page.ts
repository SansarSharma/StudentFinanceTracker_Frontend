/**
 * Features/Users/profile.page.ts
 *
 * The current user's profile. Thin page: triggers the load on entry (a no-op
 * when the profile is already loaded, e.g. navigating back) and renders
 * what AuthStore holds (username, account state, join date). createdAt is an ISO
 * string from the backend, formatted for display by DatePipe — formatting only,
 * no derived data. Guarded by authGuard (the token is required for /users/me).
 *
 * A separate "Delete account" section sits at the bottom. A first button only
 * reveals the confirmation area: a plain warning, the current-password field
 * (which is the confirmation; there is no browser confirm dialog), a destructive
 * "Delete account permanently" button and Cancel. AccountFacade runs the
 * deletion; Cancel hides the area and clears the field and any error.
 *
 * Control flow is nested rather than chained because an `@if ... as` alias is
 * only legal on a PRIMARY @if, not on @else if — so the error/identity aliases
 * each get their own primary @if inside the @else.
 */
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { UsersFacade } from './users.facade';
import { AccountFacade } from './account.facade';
import { StudentShellComponent } from '../../Shared/Ui/student-shell';
import { EnumLabelPipe } from '../../Shared/Pipes/enum-label.pipe';

@Component({
  selector: 'app-profile-page',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, StudentShellComponent, EnumLabelPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-student-shell />
    <main class="page profile">
      <header class="page-head">
        <h1 class="page-title">Your profile</h1>
      </header>

      @if (facade.loading()) {
        <p class="loading">Loading…</p>
      } @else {
        @if (facade.error(); as err) {
          <div class="alert alert--error profile__error" role="alert">
            <p>{{ err.message }}</p>
            <button type="button" class="btn btn--secondary btn--sm" (click)="facade.load(true)">Retry</button>
          </div>
        } @else {
          @if (facade.identity(); as user) {
            <dl class="card profile__grid">
              <dt>Username</dt>
              <dd class="profile__name">{{ user.username }}</dd>

              <dt>Account</dt>
              <dd>
                <span class="badge badge--{{ user.accountState }}">
                  {{ user.accountState | enumLabel }}
                </span>
              </dd>

              <dt>Joined</dt>
              <dd>{{ user.createdAt | date: 'mediumDate' }}</dd>
            </dl>
          }
        }
      }

      <section class="card card--danger danger" aria-labelledby="delete-account-title">
        <h2 id="delete-account-title" class="card__title">Delete account</h2>

        @if (!confirmingDelete()) {
          <p class="danger__intro">Permanently delete your account and everything in it.</p>
          <button type="button" class="btn btn--danger-ghost" (click)="openDelete()">Delete my account…</button>
        } @else {
          <form class="danger__form" [formGroup]="deleteForm" (ngSubmit)="confirmDelete()">
            <div class="alert alert--error">
              <p><strong>This cannot be undone.</strong></p>
              <p>
                All of your worksheets, transactions and saved snapshots will be deleted immediately and
                permanently, and you will be signed out everywhere.
              </p>
            </div>

            <label class="field">
              <span>Enter your password to confirm</span>
              <input
                class="input"
                type="password"
                formControlName="password"
                required
                maxlength="72"
                autocomplete="current-password"
              />
            </label>

            @if (account.error(); as err) {
              <div class="alert alert--error" role="alert">
                <p>{{ err.message }}</p>
                @if (err.details.length) {
                  <ul>@for (d of err.details; track d) { <li>{{ d }}</li> }</ul>
                }
              </div>
            }

            <div class="danger__actions">
              <button type="submit" class="btn btn--danger" [disabled]="account.deleting() || deleteForm.invalid">
                {{ account.deleting() ? 'Deleting…' : 'Delete account permanently' }}
              </button>
              <button type="button" class="btn btn--ghost" (click)="cancelDelete()" [disabled]="account.deleting()">
                Cancel
              </button>
            </div>
          </form>
        }
      </section>
    </main>
  `,
  styles: [
    `
      .profile { max-width: var(--page-read); }
      .profile__error { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--sp-3); }
      .profile__grid { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: var(--sp-3) var(--sp-5); margin: 0; }
      .profile__grid dt { color: var(--c-text-3); font-size: var(--fs-sm); }
      .profile__grid dd { margin: 0; }
      .profile__name { font-family: var(--font-display); font-size: var(--fs-lg); font-weight: var(--fw-semibold); overflow-wrap: anywhere; }
      .danger { margin-top: var(--sp-7); }
      .danger__intro { color: var(--c-text-2); }
      .danger__form { display: flex; flex-direction: column; gap: var(--sp-4); }
      .danger__actions { display: flex; flex-wrap: wrap; gap: var(--sp-2); }
    `,
  ],
})
export class ProfilePage {
  private readonly fb = inject(FormBuilder);
  readonly facade = inject(UsersFacade);
  readonly account = inject(AccountFacade);

  readonly confirmingDelete = signal(false);

  readonly deleteForm = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(72)]],
  });

  constructor() {
    this.facade.load();
    this.account.clearError();
  }

  openDelete(): void {
    this.confirmingDelete.set(true);
  }

  cancelDelete(): void {
    this.confirmingDelete.set(false);
    this.deleteForm.reset({ password: '' });
    this.account.clearError();
  }

  confirmDelete(): void {
    if (this.deleteForm.invalid || this.account.deleting()) return;
    this.account.deleteAccount(this.deleteForm.getRawValue().password);
  }
}