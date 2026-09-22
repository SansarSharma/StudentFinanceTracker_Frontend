/**
 * Features/Charts/charts.facade.ts
 *
 * Orchestrates the charts view. Loads /charts (the graph payloads) AND
 * /analytics (the correct totals) together, so the page can show the gain/
 * net-zero figures the charts themselves under-report (a known backend
 * limitation). Switching
 * groupBy re-requests both. No calculation — both come from the backend.
 */
import { Injectable, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';

import { ChartsGateway } from '../../Client/Charts/charts.gateway';
import { AnalyticsGateway } from '../../Client/Analytics/analytics.gateway';
import { ChartsRespond } from '../../DataToObject/Charts/charts.respond';
import { AnalyticsRespond } from '../../DataToObject/Analytics/analytics.respond';
import { DEFAULT_GROUP_BY, GroupBy } from '../../Enums/enums';
import { ApiError, inlineError } from '../../Core/Http/api-error';

@Injectable({ providedIn: 'root' })
export class ChartsFacade {
  private readonly chartsGateway = inject(ChartsGateway);
  private readonly analyticsGateway = inject(AnalyticsGateway);

  private readonly _charts = signal<ChartsRespond | null>(null);
  private readonly _totals = signal<AnalyticsRespond | null>(null);
  private readonly _loading = signal(false);
  private readonly _error = signal<ApiError | null>(null);
  private readonly _groupBy = signal<GroupBy>(DEFAULT_GROUP_BY);

  readonly charts = this._charts.asReadonly();
  readonly totals = this._totals.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly groupBy = this._groupBy.asReadonly();

  private currentId: number | null = null;

  load(worksheetId: number, groupBy?: GroupBy): void {
    this.currentId = worksheetId;
    const g = groupBy ?? this._groupBy();
    this._groupBy.set(g);
    this._loading.set(true);
    this._error.set(null);

    forkJoin({
      charts: this.chartsGateway.get(worksheetId, g),
      totals: this.analyticsGateway.get(worksheetId, g),
    }).subscribe({
      next: ({ charts, totals }) => {
        this._charts.set(charts);
        this._totals.set(totals);
        this._loading.set(false);
      },
      error: (err: unknown) => {
        this._loading.set(false);
        this._charts.set(null);
        this._totals.set(null);
        const shown = inlineError(err);
        if (shown) this._error.set(shown);
      },
    });
  }

  changeGroupBy(groupBy: GroupBy): void {
    if (this.currentId === null || groupBy === this._groupBy()) return;
    this.load(this.currentId, groupBy);
  }
}