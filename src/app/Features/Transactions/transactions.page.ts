/**
 * Features/Transactions/transactions.page.ts
 *
 * The worksheet detail screen (/worksheet/:id): header (name with Rename,
 * status badge, Analytics + Charts links, Export CSV + Save snapshot actions) +
 * its transactions (EntryGrid, with inline Edit) and an add form (EntryEditor).
 * Reads :id from the route, loads via the facade. A failed load (404 = missing
 * or not yours) shows a not-found view; add/edit/delete/rename/CSV errors show
 * inline while the worksheet stays up. After a snapshot is saved the worksheet
 * is re-read so the badge shows the server's status. Deleting an entry asks
 * first in the confirmation dialog and runs only on confirm. A load that fails
 * for any reason other than not-found shows the error with a Retry button. The
 * name after a rename, the badge after a snapshot and an entry after an edit
 * get a one-time highlight when the server's response arrives. Guarded by
 * authGuard. No math — individual rows only; totals live in Analytics.
 */
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { EntryEditor } from '../../Shared/Ui/entry-editor';
import { EntryGrid } from '../../Shared/Ui/entry-grid';
import { TransactionUpdateRequest } from '../../DataToObject/Transactions/transaction.request';
import { TransactionsFacade, WorksheetChange } from './transactions.facade';
import { CsvFacade } from '../Csv/csv.facade';
import { StudentShellComponent } from '../../Shared/Ui/student-shell';
import { EnumLabelPipe } from '../../Shared/Pipes/enum-label.pipe';
import { ConfirmDialogComponent } from '../../Shared/Ui/confirm-dialog';
import { FlashDirective } from '../../Shared/Ui/flash';

@Component({
  selector: 'app-transactions-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, EntryEditor, EntryGrid, StudentShellComponent, EnumLabelPipe, ConfirmDialogComponent, FlashDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-student-shell />
    <main class="page page--wide det">
      <a routerLink="" class="backlink">← Worksheets</a>

      @if (facade.loading()) {
        <p class="loading">Loading…</p>
      } @else {
        @if (facade.worksheet(); as ws) {
          <header class="det__head">
            <div class="det__titlerow">
              @if (renameOpen()) {
                <form class="det__rename" [formGroup]="renameForm" (ngSubmit)="saveRename()">
                  <input
                    type="text"
                    class="input"
                    formControlName="name"
                    maxlength="100"
                    aria-label="Worksheet name"
                  />
                  <button type="submit" class="btn btn--primary btn--sm" [disabled]="facade.renaming() || renameForm.invalid">
                    {{ facade.renaming() ? 'Saving…' : 'Save' }}
                  </button>
                  <button type="button" class="btn btn--ghost btn--sm" [disabled]="facade.renaming()" (click)="cancelRename()">Cancel</button>
                </form>
              } @else {
                <h1 class="page-title det__name" [appFlash]="changed('name')">{{ ws.name }}</h1>
                <button type="button" class="btn btn--ghost btn--sm" (click)="openRename(ws.name)">Rename</button>
              }
            </div>

            <div class="det__bar">
              <span class="badge badge--{{ ws.status }}" [appFlash]="changed('status')">{{ ws.status | enumLabel }}</span>
              <span class="det__links">
                <a class="btn btn--secondary btn--sm" [routerLink]="['/worksheet', ws.id, 'analytics']">Analytics</a>
                <a class="btn btn--secondary btn--sm" [routerLink]="['/worksheet', ws.id, 'charts']">Charts</a>
              </span>
              <span class="det__actions">
                <button type="button" class="btn btn--ghost btn--sm" (click)="csv.export(ws.id)" [disabled]="csv.exporting()">
                  {{ csv.exporting() ? 'Exporting…' : 'Export CSV' }}
                </button>
                <button type="button" class="btn btn--ghost btn--sm" (click)="saveSnapshot(ws.id)" [disabled]="csv.saving()">
                  {{ csv.saving() ? 'Saving…' : 'Save snapshot' }}
                </button>
              </span>
            </div>
          </header>

          @if (facade.error(); as err) {
            <div class="alert alert--error" role="alert">
              <p>{{ err.message }}</p>
              @if (err.details.length) {
                <ul>@for (d of err.details; track d) { <li>{{ d }}</li> }</ul>
              }
            </div>
          }

          @if (csv.error(); as cerr) {
            <div class="alert alert--error" role="alert">
              <p>{{ cerr.message }}</p>
              @if (cerr.details.length) {
                <ul>@for (d of cerr.details; track d) { <li>{{ d }}</li> }</ul>
              }
            </div>
          }

          <app-entry-grid
            [entries]="facade.entries()"
            [editingId]="facade.editingId()"
            [saving]="facade.saving()"
            [changed]="changed('entry')"
            (remove)="onRemove($event)"
            (edit)="facade.startEdit($event)"
            (save)="facade.updateEntry($event.id, $event.fields)"
            (cancelEdit)="facade.cancelEdit()"
          />
          <app-entry-editor [disabled]="facade.saving()" (add)="onAdd($event)" />
        } @else {
          @if (facade.error(); as err) {
            @if (err.status === 404) {
              <div class="empty">
                <p>{{ err.message }}</p>
                <a routerLink="">Back to your worksheets</a>
              </div>
            } @else {
              <div class="alert alert--error alert--action" role="alert">
                <div class="alert__body">
                  <p>{{ err.message }}</p>
                  @if (err.details.length) {
                    <ul>@for (d of err.details; track d) { <li>{{ d }}</li> }</ul>
                  }
                </div>
                <button type="button" class="btn btn--secondary btn--sm" (click)="facade.load(worksheetId)">Retry</button>
              </div>
            }
          } @else {
            <div class="empty">
              <p>Worksheet not found.</p>
              <a routerLink="">Back to your worksheets</a>
            </div>
          }
        }
      }
    </main>

    <app-confirm-dialog
      [open]="pendingRemove() !== null"
      message="Delete this entry?"
      confirmLabel="Delete"
      [danger]="true"
      (confirmed)="runPendingRemove()"
      (cancelled)="pendingRemove.set(null)"
    />
  `,
  styles: [
    `
      .det { display: flex; flex-direction: column; gap: var(--sp-5); }
      .det .backlink { margin-bottom: calc(var(--sp-1) * -1); align-self: flex-start; }
      .det__head { display: flex; flex-direction: column; gap: var(--sp-3); }
      .det__titlerow { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-2) var(--sp-3); }
      .det__name { overflow-wrap: anywhere; }
      .det__rename { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-2); width: 100%; }
      .det__rename .input { flex: 1 1 var(--field-min); font-size: var(--fs-lg); }
      .det__bar { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-2) var(--sp-3); }
      .det__links, .det__actions { display: flex; flex-wrap: wrap; gap: var(--sp-2); }
      .det__actions { margin-left: auto; }
    `,
  ],
})
export class TransactionsPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly facade = inject(TransactionsFacade);
  readonly csv = inject(CsvFacade);
  private readonly fb = inject(FormBuilder);

  readonly renameOpen = signal(false);

  /** Captured from the route for loading (and loading again on Retry). */
  worksheetId = 0;

  /** The id of the entry waiting for the confirmation dialog. */
  readonly pendingRemove = signal<number | null>(null);

  readonly renameForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(100)]],
  });

  ngOnInit(): void {
    const raw = this.route.snapshot.paramMap.get('id');
    const id = Number(raw);
    if (!raw || !Number.isInteger(id) || id <= 0) {
      this.router.navigate(['']);
      return;
    }
    this.worksheetId = id;
    this.csv.clearError();
    this.facade.load(id);
  }

  /** The facade's latest change, when it is about this target; null otherwise. */
  changed(target: WorksheetChange['target']): WorksheetChange | null {
    const change = this.facade.lastChanged();
    return change?.target === target ? change : null;
  }

  onAdd(fields: TransactionUpdateRequest): void {
    this.facade.addEntry(fields);
  }

  onRemove(id: number): void {
    this.pendingRemove.set(id);
  }

  runPendingRemove(): void {
    const id = this.pendingRemove();
    this.pendingRemove.set(null);
    if (id !== null) this.facade.removeEntry(id);
  }

  openRename(currentName: string): void {
    this.renameForm.reset({ name: currentName });
    this.renameOpen.set(true);
  }

  cancelRename(): void {
    this.renameOpen.set(false);
  }

  saveRename(): void {
    if (this.renameForm.invalid || this.facade.renaming()) return;
    this.facade.renameWorksheet(this.renameForm.getRawValue().name, () => this.renameOpen.set(false));
  }

  saveSnapshot(worksheetId: number): void {
    this.csv.save(worksheetId, () => this.facade.refreshWorksheet());
  }
}