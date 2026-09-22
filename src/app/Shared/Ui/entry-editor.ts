/**
 * Shared/Ui/entry-editor.ts
 *
 * Presentational transaction form, used two ways with the same fields and
 * client-side limits:
 *   - Add mode (no `entry`): emits `add` with the editable transaction fields
 *     (TransactionUpdateRequest); the facade adds the worksheetId. Category,
 *     type and date stay as they were for the next entry; amount and
 *     description clear.
 *   - Edit mode (`entry` set): pre-filled from that transaction, emits `save`
 *     with the full replacement fields, or `cancel`.
 * Category/type come from the Enums single source; amount is non-negative,
 * direction is `type`. Date is bounded to 2000-01-01..2100-12-31 and the
 * description to 255 characters, matching the backend's rules.
 */
import { Component, OnInit, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EnumLabelPipe } from '../Pipes/enum-label.pipe';
import { CATEGORIES, TRANSACTION_TYPES, Category, TransactionType } from '../../Enums/enums';
import { TransactionUpdateRequest } from '../../DataToObject/Transactions/transaction.request';
import { TransactionRespond } from '../../DataToObject/Transactions/transaction.respond';

@Component({
  selector: 'app-entry-editor',
  standalone: true,
  imports: [FormsModule, EnumLabelPipe],
  template: `
    <form class="card ee" [class.ee--edit]="entry()" (ngSubmit)="submit()">
      <h3 class="card__title">{{ entry() ? 'Edit entry' : 'Add an entry' }}</h3>
      <div class="ee__grid">
        <label class="field">Category
          <select class="select" name="cat" [(ngModel)]="category">
            @for (c of categories; track c) { <option [value]="c">{{ c | enumLabel }}</option> }
          </select>
        </label>
        <label class="field">Type
          <select class="select" name="type" [(ngModel)]="type">
            @for (t of types; track t) { <option [value]="t">{{ t | enumLabel }}</option> }
          </select>
        </label>
        <label class="field">Amount
          <input class="input" name="amt" type="number" min="0" step="0.01" [(ngModel)]="amount" required />
        </label>
        <label class="field">Date
          <input class="input" name="date" type="date" min="2000-01-01" max="2100-12-31" [(ngModel)]="transactionDate" required />
        </label>
        <label class="field ee__wide">Description
          <input class="input" name="desc" [(ngModel)]="description" maxlength="255" placeholder="Optional" />
        </label>
      </div>
      <div class="ee__actions">
        <button type="submit" class="btn btn--primary" [disabled]="amount === null || !transactionDate || disabled()">
          {{ entry() ? 'Save changes' : 'Add entry' }}
        </button>
        @if (entry()) {
          <button type="button" class="btn btn--ghost" [disabled]="disabled()" (click)="cancel.emit()">Cancel</button>
        }
      </div>
    </form>
  `,
  styles: [
    `
      .ee__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(var(--field-min-sm), 1fr)); gap: var(--sp-3); }
      .ee__wide { grid-column: 1 / -1; }
      .ee__actions { display: flex; flex-wrap: wrap; gap: var(--sp-2); margin-top: var(--sp-4); }
      .ee--edit { padding: var(--sp-4); border-color: var(--c-blue-line); background: var(--c-surface-1); box-shadow: none; }
    `,
  ],
})
export class EntryEditor implements OnInit {
  /** The transaction to edit; omit for add mode. */
  readonly entry = input<TransactionRespond | null>(null);
  /** Set by the parent while a save is in flight, to block double-submits. */
  readonly disabled = input(false);

  /** Add mode: new-entry fields (no worksheetId — the facade fills that). */
  readonly add = output<TransactionUpdateRequest>();
  /** Edit mode: the full replacement fields for the transaction being edited. */
  readonly save = output<TransactionUpdateRequest>();
  /** Edit mode: the user abandoned the edit. */
  readonly cancel = output<void>();

  readonly categories = CATEGORIES;
  readonly types = TRANSACTION_TYPES;

  category: Category = 'FOOD';
  type: TransactionType = 'EXPENSE';
  amount: number | null = null;
  transactionDate = '';
  description = '';

  ngOnInit(): void {
    const e = this.entry();
    if (e) {
      this.category = e.category;
      this.type = e.type;
      this.amount = e.amount;
      this.transactionDate = e.transactionDate;
      this.description = e.description ?? '';
    }
  }

  submit(): void {
    if (this.amount === null || !this.transactionDate || this.disabled()) return;
    const fields: TransactionUpdateRequest = {
      category: this.category,
      type: this.type,
      amount: this.amount,
      transactionDate: this.transactionDate,
      description: this.description.trim() || undefined,
    };
    if (this.entry()) {
      this.save.emit(fields);
      return;
    }
    this.add.emit(fields);
    this.amount = null;
    this.description = '';
  }
}
