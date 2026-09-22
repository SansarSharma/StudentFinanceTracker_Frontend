/**
 * Features/Admin/admin-dashboard.page.ts
 *
 * The admin console landing page (/admin): links to every admin section. The
 * admin shell above it holds the section nav and Log out. Guarded by
 * adminGuard.
 */
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AdminShellComponent } from '../../Shared/Ui/admin-shell';

@Component({
  selector: 'app-admin-dashboard-page',
  standalone: true,
  imports: [RouterLink, AdminShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-shell />
    <main class="page adm">
      <header class="page-head adm__head">
        <h1 class="page-title">Admin console</h1>
      </header>

      <p class="adm__intro">You're signed in as an administrator.</p>

      <nav class="panel adm__nav" aria-label="Admin sections">
        <a routerLink="/admin/users" class="adm__link">User moderation</a>
        <a routerLink="/admin/manage" class="adm__link">Admin management</a>
        <a routerLink="/admin/monitoring" class="adm__link">Activity &amp; events</a>
      </nav>
    </main>
  `,
  styles: [
    `
      .adm__head { margin-bottom: var(--sp-2); }
      .adm__intro { margin-bottom: var(--sp-5); color: var(--c-text-2); }
      .adm__nav { display: flex; flex-direction: column; overflow: hidden; }
      .adm__link {
        padding: var(--sp-4) var(--sp-5); border-top: var(--hairline) solid var(--c-border);
        color: var(--c-text); font-size: var(--fs-md); font-weight: var(--fw-semibold); text-decoration: none;
        transition: background-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out);
      }
      .adm__link:first-child { border-top: 0; }
      @media (hover: hover) {
        .adm__link:hover { background: var(--c-surface-2); color: var(--c-blue-ink); }
      }
      .adm__link:focus-visible { outline-offset: calc(var(--focus-width) * -1); }
    `,
  ],
})
export class AdminDashboardPage {}