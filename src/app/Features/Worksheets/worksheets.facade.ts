/**
 * Features/Worksheets/worksheets.facade.ts
 *
 * Orchestrates the worksheets LIST: load your worksheets, create a new one
 * (then navigate into it), delete one. Holds a snapshot of the list plus UI
 * state (loading / creating / error). No calculation — just fetch + hold.
 * `loadFailed` tells a failed load apart from a failed create or delete, so the
 * page can offer Retry instead of an empty list.
 *
 * The open-a-single-worksheet flow lives in the worksheet detail feature
 * (Features/Transactions); here "create" and "open" both end in navigating to
 * /worksheet/:id.
 */
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { WorksheetsGateway } from '../../Client/Worksheets/worksheets.gateway';
import { WorksheetRespond } from '../../DataToObject/Worksheets/worksheet.respond';
import { ApiError, inlineError } from '../../Core/Http/api-error';

@Injectable({ providedIn: 'root' })
export class WorksheetsFacade {
  private readonly gateway = inject(WorksheetsGateway);
  private readonly router = inject(Router);

  private readonly _worksheets = signal<WorksheetRespond[]>([]);
  private readonly _loading = signal(false);
  private readonly _creating = signal(false);
  private readonly _error = signal<ApiError | null>(null);
  private readonly _loadFailed = signal(false);

  /** Snapshot of your worksheets (read-only). */
  readonly worksheets = this._worksheets.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly creating = this._creating.asReadonly();
  readonly error = this._error.asReadonly();
  /** True when the last load of the list failed (the list on hand is not current). */
  readonly loadFailed = this._loadFailed.asReadonly();

  /** Load (or reload) the list. */
  load(): void {
    this._loading.set(true);
    this._loadFailed.set(false);
    this._error.set(null);

    this.gateway.list().subscribe({
      next: (list) => {
        this._worksheets.set(list);
        this._loading.set(false);
      },
      error: (err: unknown) => {
        this._loading.set(false);
        this._loadFailed.set(true);
        const shown = inlineError(err);
        if (shown) this._error.set(shown);
      },
    });
  }

  /** Create a worksheet, then open it. */
  create(name: string): void {
    const trimmed = name.trim();
    if (!trimmed || this._creating()) return;

    this._creating.set(true);
    this._error.set(null);

    this.gateway.create({ name: trimmed }).subscribe({
      next: (ws) => {
        this._creating.set(false);
        this.router.navigate(['/worksheet', ws.id]);
      },
      error: (err: unknown) => {
        this._creating.set(false);
        const shown = inlineError(err);
        if (shown) this._error.set(shown);
      },
    });
  }

  /** Open an existing worksheet. */
  open(id: number): void {
    this.router.navigate(['/worksheet', id]);
  }

  /** Delete a worksheet, then refresh the list. */
  remove(id: number): void {
    this.gateway.remove(id).subscribe({
      next: () => this.load(),
      error: (err: unknown) => {
        const shown = inlineError(err);
        if (shown) this._error.set(shown);
      },
    });
  }
}