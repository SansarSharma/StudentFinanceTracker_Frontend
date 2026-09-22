/**
 * Shared/Ui/entry-grid.ts
 *
 * Presentational list of a worksheet's transactions. Pure display: takes the
 * rows in, renders them (amount via MoneyPipe — formatting only, no math), and
 * emits edit and delete requests. The row whose id matches `editingId` is
 * replaced in place by an EntryEditor in edit mode, whose save / cancel are
 * passed up unchanged. The row named by `changed` (an entry the server just
 * updated) gets a one-time highlight. No fetching, no computation.
 */
import { Component, input, output } from '@angular/core';
import { MoneyPipe } from '../Pipes/money.pipe';
import { EnumLabelPipe } from '../Pipes/enum-label.pipe';
import { EntryEditor } from './entry-editor';
import { FlashDirective } from './flash';
import { TransactionRespond } from '../../DataToObject/Transactions/transaction.respond';
import { TransactionUpdateRequest } from '../../DataToObject/Transactions/transaction.request';

@Component({
  selector: 'app-entry-grid',
  standalone: true,
  imports: [MoneyPipe, EnumLabelPipe, EntryEditor, FlashDirective],
  template: `
    @if (entries().length === 0) {
      <p class="empty">No entries yet. Add one below.</p>
    } @else {
      <div class="table-wrap">
        <table class="table table--wide">
          <thead>
            <tr><th>Date</th><th>Category</th><th>Type</th><th class="num">Amount</th><th>Description</th><th></th></tr>
          </thead>
          <tbody>
            @for (e of entries(); track e.id) {
              @if (e.id === editingId()) {
                <tr>
                  <td colspan="6" class="eg__editing">
                    <app-entry-editor
                      [entry]="e"
                      [disabled]="saving()"
                      (save)="save.emit({ id: e.id, fields: $event })"
                      (cancel)="cancelEdit.emit()"
                    />
                  </td>
                </tr>
              } @else {
                <tr [appFlash]="changed()?.id === e.id ? changed() : null">
                  <td class="eg__date">{{ e.transactionDate }}</td>
                  <td><span class="eg__cat"><span class="swatch swatch--{{ e.category }}" aria-hidden="true"></span>{{ e.category | enumLabel }}</span></td>
                  <td class="eg__type tone--{{ e.type }}">{{ e.type | enumLabel }}</td>
                  <td class="num tone--{{ e.type }}">{{ e.amount | money }}</td>
                  <td class="eg__desc">{{ e.description }}</td>
                  <td>
                    <span class="row-actions">
                      <button type="button" class="btn btn--ghost btn--sm" [disabled]="editingId() !== null" (click)="edit.emit(e.id)">Edit</button>
                      <button type="button" class="btn btn--danger-ghost btn--sm" (click)="remove.emit(e.id)">Delete</button>
                    </span>
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: [
    `
      .eg__date { color: var(--c-text-2); font-family: var(--font-display); font-variant-numeric: tabular-nums; white-space: nowrap; }
      .eg__cat { display: inline-flex; align-items: center; white-space: nowrap; }
      .eg__type { white-space: nowrap; }
      .eg__desc { max-width: var(--cell-max); color: var(--c-text-2); overflow-wrap: anywhere; }
      .table .eg__editing { padding: var(--sp-3); background: var(--c-surface-2); }
    `,
  ],
})
export class EntryGrid {
  readonly entries = input.required<TransactionRespond[]>();
  /** Id of the row currently being edited, or null. */
  readonly editingId = input<number | null>(null);
  /** True while a save is in flight; disables the inline editor. */
  readonly saving = input(false);
  /** The entry the server just updated, by id; its row is highlighted once. */
  readonly changed = input<{ readonly id: number } | null>(null);

  readonly remove = output<number>();
  readonly edit = output<number>();
  readonly save = output<{ id: number; fields: TransactionUpdateRequest }>();
  readonly cancelEdit = output<void>();
}
