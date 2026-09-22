/**
 * Features/Analytics/analytics.facade.spec.ts
 *
 * Proves the analytics view's error handling against a fake AnalyticsGateway:
 * a failed load shows inline, while a 401 or 429 (already handled by the error
 * interceptor) sets nothing inline.
 */
import { TestBed } from '@angular/core/testing';
import { throwError } from 'rxjs';

import { AnalyticsGateway } from '../../Client/Analytics/analytics.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { AnalyticsFacade } from './analytics.facade';

function apiError(status: number, message: string): ApiError {
  return new ApiError(message, status, [], null, { message });
}

describe('AnalyticsFacade', () => {
  let facade: AnalyticsFacade;
  let gateway: jasmine.SpyObj<AnalyticsGateway>;

  beforeEach(() => {
    gateway = jasmine.createSpyObj<AnalyticsGateway>('AnalyticsGateway', ['get']);
    TestBed.configureTestingModule({ providers: [{ provide: AnalyticsGateway, useValue: gateway }] });
    facade = TestBed.inject(AnalyticsFacade);
  });

  it('a failed load shows the backend message inline', () => {
    gateway.get.and.returnValue(throwError(() => apiError(404, 'Worksheet not found: 12')));

    facade.load(12);

    expect(facade.error()?.message).toBe('Worksheet not found: 12');
    expect(facade.loading()).toBeFalse();
  });

  it('a 429 sets nothing inline, because the interceptor already toasts', () => {
    gateway.get.and.returnValue(throwError(() => apiError(429, 'Too many requests')));

    facade.load(12);

    expect(facade.error()).toBeNull();
    expect(facade.loading()).toBeFalse();
  });

  it('a 401 sets nothing inline, because the interceptor already logs out', () => {
    gateway.get.and.returnValue(throwError(() => apiError(401, 'Authentication required')));

    facade.load(12);

    expect(facade.error()).toBeNull();
  });
});
