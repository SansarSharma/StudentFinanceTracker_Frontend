/**
 * Shared/Ui/error-page.ts
 *
 * The full-page error view. Two entry paths, one component:
 *   - /error  — the interceptor navigated here for a non-actionable failure
 *               (network/0, 500, 503), passing a PLAIN { status, message,
 *               details } via router state (an ApiError instance wouldn't
 *               survive history's structured clone, so we pass fields).
 *   - **      — an unknown URL: no state, rendered as a 404 "page not found".
 *
 * It only displays what it's handed — the backend's own message/details — and
 * offers a link back to /login. When a request failed and the app navigated
 * here from another of its pages, "Try again" goes back one step, so that page
 * loads again. A fresh visit (a reload, a pasted link) has no such page, so the
 * button is not shown.
 */
import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

/** The plain error payload the interceptor stashes in router state. */
interface ErrorState {
  status: number;
  message: string;
  details: string[];
}

@Component({
  selector: 'app-error-page',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="error">
      @if (state(); as e) {
        <p class="error__status">{{ e.status }}</p>
        <h1 class="error__title">Something went wrong</h1>
        <p class="error__message">{{ e.message }}</p>
        @if (e.details.length) {
          <div class="alert error__details">
            <ul>
              @for (d of e.details; track d) { <li>{{ d }}</li> }
            </ul>
          </div>
        }
      } @else {
        <p class="error__status">404</p>
        <h1 class="error__title">Page not found</h1>
        <p class="error__message">That page doesn't exist.</p>
      }

      <div class="error__actions">
        @if (state() && canGoBack) {
          <button type="button" class="btn btn--primary" (click)="goBack()">Try again</button>
        }
        <a routerLink="/login" class="btn btn--secondary">Back to login</a>
      </div>
    </main>
  `,
  styles: [
    `
      .error {
        max-width: var(--page-read);
        margin: 0 auto;
        padding: var(--sp-8) var(--sp-5);
      }
      .error__status {
        margin: 0 0 var(--sp-5);
        padding-bottom: var(--sp-3);
        border-bottom: var(--hairline) solid var(--c-border-strong);
        color: var(--c-text-3);
        font-family: var(--font-display);
        font-size: var(--fs-display);
        font-stretch: 87.5%;
        font-variant-numeric: tabular-nums lining-nums;
        font-weight: var(--fw-semibold);
        letter-spacing: var(--tracking-display);
        line-height: 1;
      }
      .error__title { margin: 0 0 var(--sp-3); font-size: var(--fs-xl); }
      .error__message { margin: 0 0 var(--sp-5); color: var(--c-text-2); font-size: var(--fs-md); overflow-wrap: anywhere; }
      .error__details { margin: 0 0 var(--sp-5); }
      .error__details ul { margin: 0; }
      .error__actions { display: flex; flex-wrap: wrap; gap: var(--sp-2); }
    `,
  ],
})
export class ErrorPage {
  private readonly location = inject(Location);

  /** Error payload read once from history state; null → render the 404 variant. */
  readonly state = signal<ErrorState | null>(this.readState());

  /** True when the app navigated here from one of its own pages, so there is a step to go back to. */
  readonly canGoBack = !!inject(Router).getCurrentNavigation()?.previousNavigation;

  /** Go back to the page whose request failed, which loads it again. */
  goBack(): void {
    this.location.back();
  }

  /** Pull the interceptor's plain payload out of history state, guarded. */
  private readState(): ErrorState | null {
    const raw = typeof history !== 'undefined' ? (history.state as { error?: ErrorState }) : null;
    const e = raw?.error;
    if (!e || typeof e.status !== 'number') return null;
    return { status: e.status, message: e.message ?? 'The request failed.', details: e.details ?? [] };
  }
}