/**
 * Features/Charts/charts.page.spec.ts
 *
 * Proves the "Group by" select shows the grouping the facade holds (MONTH by
 * default) as soon as the page first renders, rather than the first option in
 * the list. Rendered from fake ChartsGateway and AnalyticsGateway; the graphs
 * are empty, so no chart is drawn. A failed load shows the error with Retry,
 * which loads again; a 404 shows the not-found view with no Retry.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AnalyticsGateway } from '../../Client/Analytics/analytics.gateway';
import { ChartsGateway } from '../../Client/Charts/charts.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { AnalyticsRespond } from '../../DataToObject/Analytics/analytics.respond';
import { ChartGraph, ChartsRespond } from '../../DataToObject/Charts/charts.respond';
import { ChartsPage } from './charts.page';

const EMPTY: ChartGraph = { labels: [], datasets: [] };

const CHARTS: ChartsRespond = {
  worksheetId: 1,
  groupBy: 'MONTH',
  graphs: { pie: EMPTY, bar: EMPTY, line: EMPTY, groupedBar: EMPTY, stackedBar: EMPTY },
};

const ANALYTICS: AnalyticsRespond = {
  worksheetId: 1,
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

describe('ChartsPage', () => {
  let fixture: ComponentFixture<ChartsPage>;
  let charts: jasmine.SpyObj<ChartsGateway>;

  beforeEach(() => {
    charts = jasmine.createSpyObj<ChartsGateway>('ChartsGateway', ['get']);
    charts.get.and.returnValue(of(CHARTS));
    const analytics = jasmine.createSpyObj<AnalyticsGateway>('AnalyticsGateway', ['get']);
    analytics.get.and.returnValue(of(ANALYTICS));

    TestBed.configureTestingModule({
      imports: [ChartsPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } } },
        { provide: ChartsGateway, useValue: charts },
        { provide: AnalyticsGateway, useValue: analytics },
      ],
    });
    fixture = TestBed.createComponent(ChartsPage);
    fixture.detectChanges();
  });

  it('the Group by select shows the facade grouping (MONTH) on first render', () => {
    const select = fixture.nativeElement.querySelector('select') as HTMLSelectElement;

    expect(select.value).toBe('MONTH');
    expect(select.selectedOptions[0]?.textContent?.trim()).toBe('Month');
  });

  function failLoad(status: number, message: string): HTMLElement {
    charts.get.and.returnValue(throwError(() => apiError(status, message)));
    fixture.componentInstance.facade.load(1);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function retryButton(el: HTMLElement): HTMLButtonElement | undefined {
    return Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Retry');
  }

  it('a failed load shows the error with Retry, and Retry loads again', () => {
    const el = failLoad(400, 'Invalid groupBy');
    expect(el.querySelector('.alert--error')?.textContent).toContain('Invalid groupBy');

    charts.get.and.returnValue(of(CHARTS));
    retryButton(el)!.click();
    fixture.detectChanges();

    expect(charts.get).toHaveBeenCalledTimes(3);
    expect(el.querySelector('.summary')).not.toBeNull();
    expect(retryButton(el)).toBeUndefined();
  });

  it('a 404 shows the not-found view without Retry', () => {
    const el = failLoad(404, 'Worksheet not found: 1');

    expect(el.querySelector('.empty')?.textContent).toContain('Worksheet not found: 1');
    expect(retryButton(el)).toBeUndefined();
  });
});
