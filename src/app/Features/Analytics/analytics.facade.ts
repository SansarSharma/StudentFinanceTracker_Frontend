/**
 * Features/Analytics/analytics.facade.ts
 *
 * Orchestrates the analytics view: load the summary for a worksheet, and
 * re-request when the user switches groupBy (switching grouping = re-fetch).
 * Holds the server snapshot + UI state only. No calculation: every total and
 * breakdown figure comes straight from /analytics.
 */
import { Injectable, inject, signal } from '@angular/core';

import { AnalyticsGateway } from '../../Client/Analytics/analytics.gateway';
import { AnalyticsRespond } from '../../DataToObject/Analytics/analytics.respond';
import { DEFAULT_GROUP_BY, GroupBy } from '../../Enums/enums';
import { ApiError, inlineError } from '../../Core/Http/api-error';

@Injectable({ providedIn: 'root' })
export class AnalyticsFacade {
  private readonly gateway = inject(AnalyticsGateway);

  private readonly _analytics = signal<AnalyticsRespond | null>(null);
  private readonly _loading = signal(false);
  private readonly _error = signal<ApiError | null>(null);
  private readonly _groupBy = signal<GroupBy>(DEFAULT_GROUP_BY);

  readonly analytics = this._analytics.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly groupBy = this._groupBy.asReadonly();

  private currentId: number | null = null;

  /** Load analytics for a worksheet at the current (or given) grouping. */
  load(worksheetId: number, groupBy?: GroupBy): void {
    this.currentId = worksheetId;
    const g = groupBy ?? this._groupBy();
    this._groupBy.set(g);
    this._loading.set(true);
    this._error.set(null);

    this.gateway.get(worksheetId, g).subscribe({
      next: (data) => {
        this._analytics.set(data);
        this._loading.set(false);
      },
      error: (err: unknown) => {
        this._loading.set(false);
        this._analytics.set(null);
        const shown = inlineError(err);
        if (shown) this._error.set(shown);
      },
    });
  }

  /** Switch grouping and re-request (no-op if unchanged or nothing loaded). */
  changeGroupBy(groupBy: GroupBy): void {
    if (this.currentId === null || groupBy === this._groupBy()) return;
    this.load(this.currentId, groupBy);
  }
}