/**
 * Shared/Ui/brand.ts
 *
 * The product's mark and name, used by both shells and the sign-in pages. The
 * mark is two ledger bars on a baseline: money in (blue) and money out
 * (orange). With `admin` set, an "Admin" stamp follows the name so an
 * administrator can always tell which session they are in.
 */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-brand',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="brand">
      <svg class="brand__mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <rect class="brand__in" x="3" y="3" width="7" height="16" rx="1.5" />
        <rect class="brand__out" x="14" y="9" width="7" height="10" rx="1.5" />
        <rect class="brand__base" x="1" y="20.5" width="22" height="1.5" rx="0.75" />
      </svg>
      <span>StudentFinanceTracker</span>
      @if (admin()) {
        <span class="badge">Admin</span>
      }
    </span>
  `,
})
export class BrandComponent {
  /** Adds the "Admin" stamp after the name. */
  readonly admin = input(false);
}
