/**
 * Features/Transactions/transactions.facade.ts
 *
 * Orchestrates the worksheet DETAIL screen (/worksheet/:id). "Load a worksheet"
 * = fetch the worksheet + its transactions in parallel. After adding or
 * editing an entry the transaction list is re-fetched and shown exactly as the
 * server orders it (by date, then id), so the frontend never inserts, moves or
 * sorts rows; deleting removes the row in place. Renaming replaces the
 * worksheet with the server's response, and refreshWorksheet() re-reads it
 * (e.g. after a snapshot is saved, so the status badge shows what the server
 * now says). No math, no client-side status.
 *
 * Load errors leave `worksheet` null (the page shows a not-found view); action
 * errors (add/edit/delete/rename/refresh) set `error` while the worksheet stays
 * visible. A failed edit keeps the row open in the editor.
 *
 * `lastChanged` names what a successful response just updated (an edited
 * entry once the re-fetched list is in, the renamed worksheet's name, or its
 * status after a refresh), so the page can highlight it. Loading clears it.
 */
import { Injectable, inject, signal } from '@angular/core';
import { Observable, forkJoin } from 'rxjs';

import { WorksheetsGateway } from '../../Client/Worksheets/worksheets.gateway';
import { TransactionsGateway } from '../../Client/Transactions/transactions.gateway';
import { WorksheetRespond } from '../../DataToObject/Worksheets/worksheet.respond';
import { TransactionRespond } from '../../DataToObject/Transactions/transaction.respond';
import { TransactionUpdateRequest } from '../../DataToObject/Transactions/transaction.request';
import { ApiError, inlineError } from '../../Core/Http/api-error';

/** What a successful response just updated: an entry (by id), or the worksheet's name or status. */
export interface WorksheetChange {
  readonly target: 'entry' | 'name' | 'status';
  readonly id: number;
}

const LIST_REFRESH_FAILED_MESSAGE =
  'Saved, but the list could not be refreshed. Reload the page to see the latest entries.';

@Injectable({ providedIn: 'root' })
export class TransactionsFacade {
  private readonly worksheets = inject(WorksheetsGateway);
  private readonly transactions = inject(TransactionsGateway);

  private readonly _worksheet = signal<WorksheetRespond | null>(null);
  private readonly _entries = signal<TransactionRespond[]>([]);
  private readonly _loading = signal(false);
  private readonly _saving = signal(false);
  private readonly _editingId = signal<number | null>(null);
  private readonly _renaming = signal(false);
  private readonly _error = signal<ApiError | null>(null);
  private readonly _lastChanged = signal<WorksheetChange | null>(null);

  readonly worksheet = this._worksheet.asReadonly();
  readonly entries = this._entries.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly saving = this._saving.asReadonly();
  readonly editingId = this._editingId.asReadonly();
  readonly renaming = this._renaming.asReadonly();
  readonly error = this._error.asReadonly();
  /** What the latest successful response updated; null until one does. */
  readonly lastChanged = this._lastChanged.asReadonly();

  private currentId: number | null = null;

  /** Fetch the worksheet + its transactions in parallel. */
  load(worksheetId: number): void {
    this.currentId = worksheetId;
    this._loading.set(true);
    this._error.set(null);
    this._worksheet.set(null);
    this._entries.set([]);
    this._editingId.set(null);
    this._lastChanged.set(null);

    forkJoin({
      worksheet: this.worksheets.get(worksheetId),
      entries: this.transactions.listByWorksheet(worksheetId),
    }).subscribe({
      next: ({ worksheet, entries }) => {
        this._worksheet.set(worksheet);
        this._entries.set(entries);
        this._loading.set(false);
      },
      error: (err: unknown) => {
        this._loading.set(false);
        const shown = inlineError(err);
        if (shown) this._error.set(shown);
      },
    });
  }

  /** Add an entry, then re-fetch the list so it shows in the server's order. */
  addEntry(fields: TransactionUpdateRequest): void {
    if (this.currentId === null || this._saving()) return;
    this.writeThenRefresh(this.currentId, this.transactions.create({ worksheetId: this.currentId, ...fields }), () => {});
  }

  /** Open one row for editing (one at a time). */
  startEdit(id: number): void {
    if (this._saving()) return;
    this._error.set(null);
    this._editingId.set(id);
  }

  /** Close the editor without saving. */
  cancelEdit(): void {
    if (this._saving()) return;
    this._editingId.set(null);
  }

  /** Replace an entry (PUT, no worksheetId), then re-fetch the list; the editor closes once saved. */
  updateEntry(id: number, fields: TransactionUpdateRequest): void {
    if (this.currentId === null || this._saving()) return;
    this.writeThenRefresh(
      this.currentId,
      this.transactions.update(id, fields),
      () => this._editingId.set(null),
      (written) => this._lastChanged.set({ target: 'entry', id: written.id }),
    );
  }

  /**
   * Run a write; once it succeeds, re-fetch the worksheet's transactions and
   * show them exactly as received. `saving` stays true until the re-fetch has
   * finished. A failed write leaves the list (and an open editor) untouched; a
   * failed re-fetch still runs onWritten, because the write itself succeeded,
   * and says so in the error. onRefreshed receives the write's response, and
   * runs only when the re-fetched list has arrived.
   */
  private writeThenRefresh<T>(
    worksheetId: number,
    write$: Observable<T>,
    onWritten: () => void,
    onRefreshed: (written: T) => void = () => {},
  ): void {
    this._saving.set(true);
    this._error.set(null);

    write$.subscribe({
      next: (written) => {
        this.transactions.listByWorksheet(worksheetId).subscribe({
          next: (entries) => {
            this._entries.set(entries);
            onWritten();
            onRefreshed(written);
            this._saving.set(false);
          },
          error: (err: unknown) => {
            onWritten();
            this._saving.set(false);
            const shown = inlineError(err);
            if (shown) {
              this._error.set(new ApiError(LIST_REFRESH_FAILED_MESSAGE, shown.status, shown.details, null, shown.raw));
            }
          },
        });
      },
      error: (err: unknown) => {
        this._saving.set(false);
        const shown = inlineError(err);
        if (shown) this._error.set(shown);
      },
    });
  }

  /** Rename the worksheet; show the server's response. Calls onSuccess when done. */
  renameWorksheet(name: string, onSuccess: () => void): void {
    const trimmed = name.trim();
    if (this.currentId === null || !trimmed || this._renaming()) return;
    this._renaming.set(true);
    this._error.set(null);

    this.worksheets.rename(this.currentId, { name: trimmed }).subscribe({
      next: (ws) => {
        this._worksheet.set(ws);
        this._lastChanged.set({ target: 'name', id: ws.id });
        this._renaming.set(false);
        onSuccess();
      },
      error: (err: unknown) => {
        this._renaming.set(false);
        const shown = inlineError(err);
        if (shown) this._error.set(shown);
      },
    });
  }

  /** Re-read the worksheet from the server without reloading its entries. */
  refreshWorksheet(): void {
    if (this.currentId === null) return;
    this.worksheets.get(this.currentId).subscribe({
      next: (ws) => {
        this._worksheet.set(ws);
        this._lastChanged.set({ target: 'status', id: ws.id });
      },
      error: (err: unknown) => {
        const shown = inlineError(err);
        if (shown) this._error.set(shown);
      },
    });
  }

  /** Delete an entry; drop it from the snapshot on success. */
  removeEntry(id: number): void {
    this._error.set(null);
    this.transactions.remove(id).subscribe({
      next: () => this._entries.update((list) => list.filter((t) => t.id !== id)),
      error: (err: unknown) => {
        const shown = inlineError(err);
        if (shown) this._error.set(shown);
      },
    });
  }
}