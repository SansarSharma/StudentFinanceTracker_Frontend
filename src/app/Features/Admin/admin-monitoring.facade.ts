/**
 * Features/Admin/admin-monitoring.facade.ts
 *
 * Orchestrates the monitoring view: load the activity counters and the events
 * feed (each refreshable independently). Holds snapshots + per-section loading
 * and errors; `error` shows the activity section's failure, else the events
 * section's, so refreshing one section never hides the other's message. No
 * calculation — the backend owns the numbers and the feed.
 * `loadFailed` is true while either section's last load failed, so the page
 * offers Retry instead of reporting that there is no data.
 */
import { Injectable, computed, inject, signal } from '@angular/core';

import { AdminMonitoringGateway } from '../../Client/Admin/admin-monitoring.gateway';
import { AdminActivityRespond } from '../../DataToObject/Admin/admin-activity.respond';
import { AdminEventRespond } from '../../DataToObject/Admin/admin-event.respond';
import { ApiError, inlineError } from '../../Core/Http/api-error';

@Injectable({ providedIn: 'root' })
export class AdminMonitoringFacade {
  private readonly gateway = inject(AdminMonitoringGateway);

  private readonly _activity = signal<AdminActivityRespond | null>(null);
  private readonly _events = signal<AdminEventRespond[]>([]);
  private readonly _activityLoading = signal(false);
  private readonly _eventsLoading = signal(false);
  private readonly _activityError = signal<ApiError | null>(null);
  private readonly _eventsError = signal<ApiError | null>(null);
  private readonly _activityFailed = signal(false);
  private readonly _eventsFailed = signal(false);

  readonly activity = this._activity.asReadonly();
  readonly events = this._events.asReadonly();
  readonly activityLoading = this._activityLoading.asReadonly();
  readonly eventsLoading = this._eventsLoading.asReadonly();
  /** The failure to show inline, from whichever section's last load failed. */
  readonly error = computed(() => this._activityError() ?? this._eventsError());
  /** True while the activity or the events section's last load failed. */
  readonly loadFailed = computed(() => this._activityFailed() || this._eventsFailed());

  loadAll(): void {
    this.loadActivity();
    this.loadEvents();
  }

  loadActivity(): void {
    this._activityLoading.set(true);
    this._activityFailed.set(false);
    this._activityError.set(null);
    this.gateway.activity().subscribe({
      next: (data) => {
        this._activity.set(data);
        this._activityLoading.set(false);
      },
      error: (err: unknown) => {
        this._activityLoading.set(false);
        this._activityFailed.set(true);
        const shown = inlineError(err);
        if (shown) this._activityError.set(shown);
      },
    });
  }

  loadEvents(): void {
    this._eventsLoading.set(true);
    this._eventsFailed.set(false);
    this._eventsError.set(null);
    this.gateway.events().subscribe({
      next: (list) => {
        this._events.set(list);
        this._eventsLoading.set(false);
      },
      error: (err: unknown) => {
        this._eventsLoading.set(false);
        this._eventsFailed.set(true);
        const shown = inlineError(err);
        if (shown) this._eventsError.set(shown);
      },
    });
  }
}