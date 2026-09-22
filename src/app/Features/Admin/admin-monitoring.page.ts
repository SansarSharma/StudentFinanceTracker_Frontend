/**
 * Features/Admin/admin-monitoring.page.ts
 *
 * Admin monitoring (/admin/monitoring): live request counters + the audit feed.
 * Both are refreshable. Activity shows the total request count, a table of
 * counts per endpoint pattern, the counts per status class and a table of
 * recent errors, each in the order the backend sends them. Events render from
 * their structured fields; the preformatted `line` is intentionally not
 * rendered. Guarded by adminGuard. If either section fails to load, the error
 * shows with a Retry button that loads both again, and neither section claims
 * to have no data.
 *
 * The audit feed's `occurredAt` is a preformatted New York time string (e.g.
 * "2026-11-24 5:03 PM EST"), not ISO-8601 like the rest of the API, so it is
 * bound verbatim and never reparsed.
 */
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';

import { AdminMonitoringFacade } from './admin-monitoring.facade';
import { AdminEventRespond } from '../../DataToObject/Admin/admin-event.respond';
import { AdminShellComponent } from '../../Shared/Ui/admin-shell';

@Component({
  selector: 'app-admin-monitoring-page',
  standalone: true,
  imports: [DatePipe, AdminShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-admin-shell />
    <main class="page page--wide mon">
      <header class="page-head">
        <h1 class="page-title">Monitoring</h1>
      </header>

      @if (facade.error(); as err) {
        <div class="alert alert--error" [class.alert--action]="facade.loadFailed()" role="alert">
          <div class="alert__body"><p>{{ err.message }}</p></div>
          @if (facade.loadFailed()) {
            <button type="button" class="btn btn--secondary btn--sm" (click)="facade.loadAll()">Retry</button>
          }
        </div>
      }

      <section class="card">
        <header class="mon__head">
          <h2 class="card__title">Activity</h2>
          <button type="button" class="btn btn--secondary btn--sm" (click)="facade.loadActivity()" [disabled]="facade.activityLoading()">
            {{ facade.activityLoading() ? 'Refreshing…' : 'Refresh' }}
          </button>
        </header>
        @if (facade.activity(); as a) {
          <dl class="summary mon__counters">
            <div class="summary__item">
              <dt class="summary__label">Total requests</dt>
              <dd class="summary__value">{{ a.totalRequests }}</dd>
            </div>
            @for (entry of statusClassEntries(); track entry[0]) {
              <div class="summary__item">
                <dt class="summary__label">{{ entry[0] }}</dt>
                <dd class="summary__value">{{ entry[1] }}</dd>
              </div>
            }
          </dl>

          <h3>By endpoint</h3>
          @if (endpointEntries().length === 0) {
            <p class="muted">No requests recorded yet.</p>
          } @else {
            <div class="table-wrap">
              <table class="table">
                <thead>
                  <tr><th>Endpoint pattern</th><th class="num">Requests</th></tr>
                </thead>
                <tbody>
                  @for (entry of endpointEntries(); track entry[0]) {
                    <tr>
                      <td class="mon__path">{{ entry[0] }}</td>
                      <td class="num">{{ entry[1] }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }

          <h3>Recent errors</h3>
          @if (a.recentErrors.length === 0) {
            <p class="muted">No recent errors.</p>
          } @else {
            <div class="table-wrap">
              <table class="table">
                <thead>
                  <tr><th>When</th><th>Method</th><th>Path</th><th class="num">Status</th></tr>
                </thead>
                <tbody>
                  @for (r of a.recentErrors; track $index) {
                    <tr>
                      <td class="mon__when">{{ r.timestamp | date: 'medium' }}</td>
                      <td>{{ r.method }}</td>
                      <td class="mon__path">{{ r.path }}</td>
                      <td class="num">{{ r.status }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        } @else if (facade.activityLoading()) {
          <p class="muted">Loading…</p>
        } @else if (!facade.loadFailed()) {
          <p class="muted">No activity data.</p>
        }
      </section>

      <section class="card">
        <header class="mon__head">
          <h2 class="card__title">Events</h2>
          <button type="button" class="btn btn--secondary btn--sm" (click)="facade.loadEvents()" [disabled]="facade.eventsLoading()">
            {{ facade.eventsLoading() ? 'Refreshing…' : 'Refresh' }}
          </button>
        </header>
        @if (facade.events().length === 0) {
          @if (facade.eventsLoading()) {
            <p class="muted">Loading…</p>
          } @else if (!facade.loadFailed()) {
            <p class="muted">No events.</p>
          }
        } @else {
          <div class="table-wrap">
            <table class="table table--wide">
              <thead>
                <tr><th>When</th><th>Event</th><th>Actor</th><th>Message</th></tr>
              </thead>
              <tbody>
                @for (e of facade.events(); track $index) {
                  <tr>
                    <td class="mon__when">{{ e.occurredAt }}</td>
                    <td><span class="badge">{{ e.eventType }}</span></td>
                    <td>{{ actor(e) }}</td>
                    <td>{{ e.message }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </main>
  `,
  styles: [
    `
      .mon { display: flex; flex-direction: column; gap: var(--sp-5); }
      .mon .page-head { margin-bottom: 0; }
      .mon__head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--sp-2); margin-bottom: var(--sp-4); }
      .mon__head .card__title { margin: 0; }
      .mon .table-wrap { --wrap-bg: var(--c-base); box-shadow: none; }
      .mon__counters { box-shadow: none; }
      .mon__when { color: var(--c-text-2); white-space: nowrap; }
      .mon__path { font-family: var(--font-mono); font-size: var(--fs-xs); overflow-wrap: anywhere; }
    `,
  ],
})
export class AdminMonitoringPage {
  readonly facade = inject(AdminMonitoringFacade);

  readonly endpointEntries = computed(() => {
    const a = this.facade.activity();
    return a ? Object.entries(a.byEndpoint) : [];
  });

  readonly statusClassEntries = computed(() => {
    const a = this.facade.activity();
    return a ? Object.entries(a.byStatusClass) : [];
  });

  constructor() {
    this.facade.loadAll();
  }

  /** Human-readable actor from the structured fields (never the `line` string). */
  actor(e: AdminEventRespond): string {
    if (e.actorUsername) return `${e.actorUsername} (${e.actorType})`;
    if (e.actorUserId != null) return `#${e.actorUserId} (${e.actorType})`;
    return e.actorType;
  }
}