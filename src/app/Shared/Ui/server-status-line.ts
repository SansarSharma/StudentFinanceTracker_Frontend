/**
 * Shared/Ui/server-status-line.ts
 *
 * One line saying whether the backend server is ready, for the login, register
 * and admin sign-in pages. It reads the same status as the welcome page, so it
 * never checks again once the server is online, and starts a check when a page
 * is opened directly. It is information only: the forms stay usable whatever
 * it says. Changes are announced to screen readers as they happen.
 */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { ServerStatusFacade } from '../../Features/Welcome/server-status.facade';

@Component({
  selector: 'app-server-status-line',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="status-line" role="status">
      <span class="status-dot status-dot--{{ facade.status() }}" aria-hidden="true"></span>
      @switch (facade.status()) {
        @case ('online') { <span>Server online.</span> }
        @case ('waking') { <span>Waking the server up. This can take a minute or two.</span> }
        @case ('database') { <span>The server is up, but its database isn't answering yet.</span> }
        @case ('unreachable') { <span>The server isn't answering right now.</span> }
        @default { <span>Checking the server…</span> }
      }
    </p>
  `,
})
export class ServerStatusLineComponent {
  readonly facade = inject(ServerStatusFacade);

  constructor() {
    this.facade.start();
  }
}
