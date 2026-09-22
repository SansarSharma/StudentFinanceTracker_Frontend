/**
 * Features/Csv/csv.facade.ts
 *
 * Orchestrates the three CSV actions (facade-only — the buttons live in the
 * Worksheets list and the worksheet detail page). On import success it toasts a
 * confirmation and opens the new worksheet; on save it toasts and calls the
 * caller's onSuccess (the detail page uses it to re-read the worksheet); on
 * export it triggers the browser download. No calculation — the backend owns
 * all data.
 */
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { CsvGateway } from '../../Client/Csv/csv.gateway';
import { ApiError, inlineError } from '../../Core/Http/api-error';
import { NotificationStore } from '../../Core/State/notification.store';

@Injectable({ providedIn: 'root' })
export class CsvFacade {
  private readonly gateway = inject(CsvGateway);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationStore);

  private readonly _importing = signal(false);
  private readonly _exporting = signal(false);
  private readonly _saving = signal(false);
  private readonly _error = signal<ApiError | null>(null);

  readonly importing = this._importing.asReadonly();
  readonly exporting = this._exporting.asReadonly();
  readonly saving = this._saving.asReadonly();
  readonly error = this._error.asReadonly();

  clearError(): void {
    this._error.set(null);
  }

  /** Upload a CSV → new worksheet → open it. */
  import(file: File, name?: string): void {
    if (this._importing()) return;
    this._importing.set(true);
    this._error.set(null);

    this.gateway.import(file, name?.trim() || undefined).subscribe({
      next: (res) => {
        this._importing.set(false);
        this.notifications.push({ kind: 'success', message: `Imported ${res.transactionCount} transactions.` });
        this.router.navigate(['/worksheet', res.worksheetId]);
      },
      error: (err: unknown) => {
        this._importing.set(false);
        const shown = inlineError(err);
        if (shown) this._error.set(shown);
      },
    });
  }

  /** Download the worksheet as a CSV ("export without saving"). */
  export(worksheetId: number): void {
    if (this._exporting()) return;
    this._exporting.set(true);
    this._error.set(null);

    this.gateway.export(worksheetId).subscribe({
      next: ({ blob, filename }) => {
        this._exporting.set(false);
        this.triggerDownload(blob, filename);
      },
      error: (err: unknown) => {
        this._exporting.set(false);
        const shown = inlineError(err);
        if (shown) this._error.set(shown);
      },
    });
  }

  /** Snapshot the current session ("save"); calls onSuccess after the server confirms. */
  save(worksheetId: number, onSuccess?: () => void): void {
    if (this._saving()) return;
    this._saving.set(true);
    this._error.set(null);

    this.gateway.save(worksheetId).subscribe({
      next: (res) => {
        this._saving.set(false);
        this.notifications.push({ kind: 'success', message: `Saved snapshot "${res.filename}".` });
        onSuccess?.();
      },
      error: (err: unknown) => {
        this._saving.set(false);
        const shown = inlineError(err);
        if (shown) this._error.set(shown);
      },
    });
  }

  /** Browser download of a blob under the server-supplied filename. */
  private triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
}