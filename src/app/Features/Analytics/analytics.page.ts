/**
 * Features/Analytics/analytics.page.ts
 *
 * The analytics view (/worksheet/:id/analytics): a groupBy selector, the
 * backend's totals (gain / expense / net-zero / net balance / count), and the
 * period+category breakdown table. Reads :id from the route, loads via the
 * facade, re-requests on groupBy change. Guarded by authGuard.
 *
 * ZERO calculation here — every figure is rendered straight from /analytics;
 * MoneyPipe only formats a returned number for display. A 404 (missing / not
 * yours) shows a not-found view; any other failed load shows the error with a
 * Retry button that loads again.
 */
import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { MoneyPipe } from '../../Shared/Pipes/money.pipe';
import { GROUP_BY_OPTIONS, GroupBy } from '../../Enums/enums';
import { AnalyticsFacade } from './analytics.facade';
import { StudentShellComponent } from '../../Shared/Ui/student-shell';
import { EnumLabelPipe } from '../../Shared/Pipes/enum-label.pipe';

@Component({
  selector: 'app-analytics-page',
  standalone: true,
  imports: [RouterLink, MoneyPipe, EnumLabelPipe, StudentShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-student-shell />
    <main class="page page--wide an">
      <a [routerLink]="['/worksheet', worksheetId]" class="backlink">← Back to worksheet</a>

      <header class="page-head">
        <h1 class="page-title">Analytics</h1>
        <label class="field field--inline">
          Group by
          <select class="select select--sm" (change)="onGroupBy($event)">
            @for (g of groupings; track g) { <option [value]="g" [selected]="g === facade.groupBy()">{{ g | enumLabel }}</option> }
          </select>
        </label>
      </header>

      @if (facade.loading()) {
        <p class="loading">Loading…</p>
      } @else {
        @if (facade.analytics(); as a) {
          <section class="summary">
            <div class="summary__item">
              <span class="summary__label">Total gain</span>
              <span class="summary__value tone--pos">{{ a.totalGain | money }}</span>
            </div>
            <div class="summary__item">
              <span class="summary__label">Total expense</span>
              <span class="summary__value tone--neg">{{ a.totalExpense | money }}</span>
            </div>
            <div class="summary__item summary__item--lead">
              <span class="summary__label">Net balance</span>
              <span
                class="summary__value"
                [class.tone--pos]="a.netBalance > 0"
                [class.tone--neg]="a.netBalance < 0"
                [class.tone--zero]="a.netBalance === 0"
              >
                {{ a.netBalance | money }}
              </span>
            </div>
            <div class="summary__item">
              <span class="summary__label">Total net-zero</span>
              <span class="summary__value tone--zero">{{ a.totalNetZero | money }}</span>
            </div>
            <div class="summary__item">
              <span class="summary__label">Transactions</span>
              <span class="summary__value">{{ a.transactionCount }}</span>
            </div>
          </section>

          <h2>Breakdown</h2>
          @if (a.breakdown.length === 0) {
            <p class="empty">No transactions in this worksheet yet.</p>
          } @else {
            <div class="table-wrap">
              <table class="table">
                <thead>
                  <tr>
                    <th>Period</th>
                    <th>Category</th>
                    <th class="num">Gain</th>
                    <th class="num">Expense</th>
                    <th class="num">Net</th>
                    <th class="num">Count</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of a.breakdown; track row.period + '-' + row.category) {
                    <tr>
                      <td class="an__period">{{ row.period }}</td>
                      <td><span class="an__cat"><span class="swatch swatch--{{ row.category }}" aria-hidden="true"></span>{{ row.category | enumLabel }}</span></td>
                      <td class="num" [class.tone--pos]="row.totalGain !== 0" [class.muted]="row.totalGain === 0">{{ row.totalGain | money }}</td>
                      <td class="num" [class.tone--neg]="row.totalExpense !== 0" [class.muted]="row.totalExpense === 0">{{ row.totalExpense | money }}</td>
                      <td class="num" [class.tone--pos]="row.net > 0" [class.tone--neg]="row.net < 0" [class.tone--zero]="row.net === 0">
                        {{ row.net | money }}
                      </td>
                      <td class="num">{{ row.count }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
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
  `,
  styles: [
    `
      .an .page-head { align-items: center; }
      .an h2 { margin-top: var(--sp-7); }
      .an__period { color: var(--c-text-2); font-family: var(--font-display); font-variant-numeric: tabular-nums; white-space: nowrap; }
      .an__cat { display: inline-flex; align-items: center; white-space: nowrap; }
    `,
  ],
})
export class AnalyticsPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly facade = inject(AnalyticsFacade);

  readonly groupings = GROUP_BY_OPTIONS;

  /** Captured for the back link and the facade load. */
  worksheetId = 0;

  ngOnInit(): void {
    const raw = this.route.snapshot.paramMap.get('id');
    const id = Number(raw);
    if (!raw || !Number.isInteger(id) || id <= 0) {
      this.router.navigate(['']);
      return;
    }
    this.worksheetId = id;
    this.facade.load(id);
  }

  onGroupBy(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as GroupBy;
    this.facade.changeGroupBy(value);
  }
}