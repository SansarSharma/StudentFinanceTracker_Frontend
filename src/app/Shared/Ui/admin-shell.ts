/**
 * Shared/Ui/admin-shell.ts
 *
 * The header bar every signed-in admin page starts with: the brand marked
 * "Admin", then Dashboard, Users, Manage, Monitoring and Log out. Each admin
 * page places it at the top of its own template, so the routes stay exactly as
 * they are.
 *
 * Log out goes through AdminAuthFacade: it clears the admin session (never the
 * user session) and goes to /admin/login.
 */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { AdminAuthFacade } from '../../Features/Admin/admin.facade';
import { BrandComponent } from './brand';

@Component({
  selector: 'app-admin-shell',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, BrandComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="shell">
      <div class="shell__inner">
        <a routerLink="/admin" class="shell__brand"><app-brand [admin]="true" /></a>

        <nav class="shell__nav" aria-label="Main">
          <a
            routerLink="/admin"
            class="shell__link"
            routerLinkActive="is-active"
            [routerLinkActiveOptions]="{ exact: true }"
            ariaCurrentWhenActive="page"
          >Dashboard</a>
          <a routerLink="/admin/users" class="shell__link" routerLinkActive="is-active" ariaCurrentWhenActive="page">Users</a>
          <a routerLink="/admin/manage" class="shell__link" routerLinkActive="is-active" ariaCurrentWhenActive="page">Manage</a>
          <a routerLink="/admin/monitoring" class="shell__link" routerLinkActive="is-active" ariaCurrentWhenActive="page">Monitoring</a>
          <span class="shell__sep" aria-hidden="true"></span>
          <button type="button" class="shell__link" (click)="facade.logout()">Log out</button>
        </nav>
      </div>
    </header>
  `,
})
export class AdminShellComponent {
  readonly facade = inject(AdminAuthFacade);
}
