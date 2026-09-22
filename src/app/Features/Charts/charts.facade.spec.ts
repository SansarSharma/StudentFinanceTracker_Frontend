/**
 * Features/Charts/charts.facade.spec.ts
 *
 * Proves the charts view's error handling against fake Charts and Analytics
 * gateways: a failed load shows inline, while a 401 or 429 (already handled by
 * the error interceptor) sets nothing inline.
 */
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { AnalyticsGateway } from '../../Client/Analytics/analytics.gateway';
import { ChartsGateway } from '../../Client/Charts/charts.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { AnalyticsRespond } from '../../DataToObject/Analytics/analytics.respond';
import { ChartsFacade } from './charts.facade';

const TOTALS: AnalyticsRespond = {
  worksheetId: 12,
  groupBy: 'MONTH',
  totalGain: 0,
  totalExpense: 0,
  totalNetZero: 0,
  netBalance: 0,
  transactionCount: 0,
  breakdown: [],
};

function apiError(status: number, message: string): ApiError {
  return new ApiError(message, status, [], null, { message });
}

describe('ChartsFacade', () => {
  let facade: ChartsFacade;
  let charts: jasmine.SpyObj<ChartsGateway>;
  let analytics: jasmine.SpyObj<AnalyticsGateway>;

  beforeEach(() => {
    charts = jasmine.createSpyObj<ChartsGateway>('ChartsGateway', ['get']);
    analytics = jasmine.createSpyObj<AnalyticsGateway>('AnalyticsGateway', ['get']);
    analytics.get.and.returnValue(of(TOTALS));
    TestBed.configureTestingModule({
      providers: [
        { provide: ChartsGateway, useValue: charts },
        { provide: AnalyticsGateway, useValue: analytics },
      ],
    });
    facade = TestBed.inject(ChartsFacade);
  });

  it('a failed load shows the backend message inline', () => {
    charts.get.and.returnValue(throwError(() => apiError(404, 'Worksheet not found: 12')));

    facade.load(12);

    expect(facade.error()?.message).toBe('Worksheet not found: 12');
    expect(facade.charts()).toBeNull();
    expect(facade.loading()).toBeFalse();
  });

  it('a 429 sets nothing inline, because the interceptor already toasts', () => {
    charts.get.and.returnValue(throwError(() => apiError(429, 'Too many requests')));

    facade.load(12);

    expect(facade.error()).toBeNull();
    expect(facade.loading()).toBeFalse();
  });

  it('a 401 sets nothing inline, because the interceptor already logs out', () => {
    charts.get.and.returnValue(throwError(() => apiError(401, 'Authentication required')));

    facade.load(12);

    expect(facade.error()).toBeNull();
  });
});
