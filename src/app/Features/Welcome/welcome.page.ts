/**
 * Features/Welcome/welcome.page.ts
 *
 * Where a signed-out visitor lands. The backend sleeps when nobody has used it
 * for a while, so this page checks it first and says in plain words what is
 * happening: checking, waking up (with how long the wait has lasted so far),
 * online, database unavailable, or unreachable with a Retry button. Log in,
 * Create account and Admin stay disabled until the server is online. Guarded by
 * guestGuard.
 *
 * The state and its explanation sit in a polite live region, so a screen reader
 * hears each change of state. The elapsed seconds sit outside it, so they are
 * not read out every second.
 */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ServerStatus } from '../../Core/State/server-status.store';
import { BrandComponent } from '../../Shared/Ui/brand';
import { ServerStatusFacade } from './server-status.facade';

/** The heading and explanation shown for each status. */
const STATUS_COPY: Readonly<Record<ServerStatus, { readonly title: string; readonly note: string }>> = {
  checking: {
    title: 'Checking',
    note: 'Asking the server whether it is ready.',
  },
  waking: {
    title: 'Waking up',
    note: 'The server sleeps when nobody has used it for a while. Waking it up can take a minute or two.',
  },
  online: {
    title: 'Online',
    note: 'The server is ready. Log in or create an account.',
  },
  database: {
    title: 'Database unavailable',
    note: "The server is up, but its database isn't answering. Still trying.",
  },
  unreachable: {
    title: 'Unreachable',
    note: "The server still hasn't answered after about 3 minutes. It may be down for now; try again in a little while.",
  },
};

@Component({
  selector: 'app-welcome-page',
  standalone: true,
  imports: [RouterLink, BrandComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="auth">
      <app-brand class="auth__brand" />
      <h1 class="auth__title">Welcome</h1>
      <p class="auth__sub">A personal finance tracker for students: worksheets, analytics and charts.</p>

      <section class="server server--{{ facade.status() }}" aria-labelledby="server-heading">
        <h2 id="server-heading" class="server__label">Server status</h2>
        <div role="status" aria-atomic="true">
          <p class="server__state">
            <span class="status-dot status-dot--{{ facade.status() }}" aria-hidden="true"></span>
            {{ copy().title }}
          </p>
          <p class="server__note">{{ copy().note }}</p>
        </div>
        @if (waiting()) {
          <p class="server__elapsed">Waiting for {{ facade.elapsedSeconds() }} s so far.</p>
        }
        @if (facade.status() === 'unreachable') {
          <button type="button" class="btn btn--secondary server__retry" (click)="facade.start()">Retry</button>
        }
      </section>

      <div class="welcome__actions">
        <button type="button" class="btn btn--primary btn--block" routerLink="/login" [disabled]="!facade.online()">
          Log in
        </button>
        <button type="button" class="btn btn--secondary btn--block" routerLink="/register" [disabled]="!facade.online()">
          Create account
        </button>
      </div>
      @if (!facade.online()) {
        <p class="hint welcome__wait">These open as soon as the server is online.</p>
      }

      <p class="welcome__admin">
        <button type="button" class="btn btn--ghost btn--sm" routerLink="/admin/login" [disabled]="!facade.online()">
          Admin
        </button>
      </p>
    </main>
  `,
  styles: [
    `
      .server {
        margin-top: var(--sp-6);
        padding: var(--sp-4) var(--sp-5);
        background: var(--c-surface-1);
        border: var(--hairline) solid var(--c-border);
        border-left: var(--edge) solid var(--c-neutral);
        border-radius: var(--radius-panel);
        box-shadow: var(--shadow-panel);
        transition: border-color var(--dur-base) var(--ease-out);
      }
      .server--waking, .server--database { border-left-color: var(--c-orange); }
      .server--online { border-left-color: var(--c-blue); }
      .server--unreachable { border-left-color: var(--c-danger); }
      .server__label {
        margin: 0 0 var(--sp-2);
        color: var(--c-text-3);
        font-family: var(--font-body);
        font-size: var(--fs-xs);
        font-weight: var(--fw-semibold);
        letter-spacing: var(--tracking-stamp);
      }
      .server__state {
        display: flex;
        align-items: center;
        gap: var(--sp-2);
        margin: 0;
        font-family: var(--font-display);
        font-size: var(--fs-lg);
        font-weight: var(--fw-semibold);
        line-height: var(--lh-tight);
      }
      .server__note { margin: var(--sp-2) 0 0; color: var(--c-text-2); font-size: var(--fs-sm); }
      .server__elapsed {
        margin: var(--sp-3) 0 0;
        color: var(--c-text-3);
        font-size: var(--fs-sm);
        font-variant-numeric: tabular-nums lining-nums;
      }
      .server__retry { margin-top: var(--sp-4); }
      .welcome__actions { display: flex; flex-direction: column; gap: var(--sp-3); margin-top: var(--sp-6); }
      .welcome__wait { margin: var(--sp-2) 0 0; }
      .welcome__admin { margin: var(--sp-5) 0 0; }
    `,
  ],
})
export class WelcomePage {
  readonly facade = inject(ServerStatusFacade);

  readonly copy = computed(() => STATUS_COPY[this.facade.status()]);

  /** True while the page is still trying and the wait so far is worth showing. */
  readonly waiting = computed(() => {
    const status = this.facade.status();
    return status === 'waking' || status === 'database';
  });

  constructor() {
    this.facade.start();
  }
}
