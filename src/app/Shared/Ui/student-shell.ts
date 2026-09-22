/**
 * Shared/Ui/student-shell.ts
 *
 * The header bar every signed-in student page starts with: the brand (a link
 * home), Worksheets, Profile and Log out. Each student page places it at the
 * top of its own template, so the routes stay exactly as they are.
 *
 * Log out is client-side only (stateless tokens, no server endpoint): clear the
 * user session and go to /login. It uses the existing store and router only.
 */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { AuthStore } from '../../Core/State/auth.store';
import { BrandComponent } from './brand';

@Component({
  selector: 'app-student-shell',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, BrandComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="shell">
      <div class="shell__inner">
        <a routerLink="/" class="shell__brand"><app-brand /></a>

        <nav class="shell__nav" aria-label="Main">
          <a
            routerLink="/"
            class="shell__link"
            routerLinkActive="is-active"
            [routerLinkActiveOptions]="{ exact: true }"
            ariaCurrentWhenActive="page"
          >Worksheets</a>
          <a routerLink="/profile" class="shell__link" routerLinkActive="is-active" ariaCurrentWhenActive="page">Profile</a>
          <span class="shell__sep" aria-hidden="true"></span>
          <button type="button" class="shell__link" (click)="logout()">Log out</button>
        </nav>
      </div>
    </header>
  `,
})
export class StudentShellComponent {
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  logout(): void {
    this.authStore.clear();
    this.router.navigate(['/login']);
  }
}
