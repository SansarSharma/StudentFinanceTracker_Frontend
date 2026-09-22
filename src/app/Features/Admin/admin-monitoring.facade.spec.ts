/**
 * Features/Admin/admin-monitoring.facade.spec.ts
 *
 * Proves the monitoring view against a fake AdminMonitoringGateway: activity
 * is held exactly as received, a failed load shows inline, and a 401 or 429
 * (already handled by the error interceptor) sets nothing inline. `loadFailed`
 * stays true while either section's last load failed, and refreshing one
 * section never clears the other section's message.
 */
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { AdminMonitoringGateway } from '../../Client/Admin/admin-monitoring.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { AdminActivityRespond } from '../../DataToObject/Admin/admin-activity.respond';
import { AdminMonitoringFacade } from './admin-monitoring.facade';

const ACTIVITY: AdminActivityRespond = {
  totalRequests: 7,
  byEndpoint: { '/worksheets': 5, '/worksheets/{id}': 2 },
  byStatusClass: { '2xx': 6, '4xx': 1 },
  recentErrors: [{ timestamp: '2026-11-24T22:03:12Z', method: 'GET', path: '/worksheets/9', status: 404 }],
};

function apiError(status: number, message: string): ApiError {
  return new ApiError(message, status, [], null, { message });
}

describe('AdminMonitoringFacade', () => {
  let facade: AdminMonitoringFacade;
  let gateway: jasmine.SpyObj<AdminMonitoringGateway>;

  beforeEach(() => {
    gateway = jasmine.createSpyObj<AdminMonitoringGateway>('AdminMonitoringGateway', ['activity', 'events']);
    TestBed.configureTestingModule({ providers: [{ provide: AdminMonitoringGateway, useValue: gateway }] });
    facade = TestBed.inject(AdminMonitoringFacade);
  });

  it('holds the activity counters exactly as received', () => {
    gateway.activity.and.returnValue(of(ACTIVITY));

    facade.loadActivity();

    expect(facade.activity()).toEqual(ACTIVITY);
    expect(facade.activityLoading()).toBeFalse();
  });

  it('a failed load shows the backend message inline', () => {
    gateway.events.and.returnValue(throwError(() => apiError(403, 'Forbidden')));

    facade.loadEvents();

    expect(facade.error()?.message).toBe('Forbidden');
    expect(facade.eventsLoading()).toBeFalse();
  });

  it('a 429 sets nothing inline, because the interceptor already toasts', () => {
    gateway.activity.and.returnValue(throwError(() => apiError(429, 'Too many requests')));
    gateway.events.and.returnValue(throwError(() => apiError(429, 'Too many requests')));

    facade.loadAll();

    expect(facade.error()).toBeNull();
  });

  it('a 401 sets nothing inline, because the interceptor already logs out', () => {
    gateway.activity.and.returnValue(throwError(() => apiError(401, 'Authentication required')));

    facade.loadActivity();

    expect(facade.error()).toBeNull();
  });

  it('loadFailed is set while either section failed, and cleared once both load', () => {
    gateway.activity.and.returnValue(throwError(() => apiError(403, 'Forbidden')));
    gateway.events.and.returnValue(of([]));
    facade.loadAll();
    expect(facade.loadFailed()).toBeTrue();

    facade.loadEvents();
    expect(facade.loadFailed()).toBeTrue();

    gateway.activity.and.returnValue(of(ACTIVITY));
    facade.loadActivity();
    expect(facade.loadFailed()).toBeFalse();
  });

  it('refreshing the events section keeps the activity failure and its message', () => {
    gateway.activity.and.returnValue(throwError(() => apiError(403, 'Activity unavailable')));
    gateway.events.and.returnValue(of([]));
    facade.loadAll();

    facade.loadEvents();

    expect(facade.error()?.message).toBe('Activity unavailable');
    expect(facade.loadFailed()).toBeTrue();

    gateway.activity.and.returnValue(of(ACTIVITY));
    facade.loadActivity();

    expect(facade.error()).toBeNull();
    expect(facade.loadFailed()).toBeFalse();
  });

  it('shows the activity failure first when both sections fail, then the events one once activity loads', () => {
    gateway.activity.and.returnValue(throwError(() => apiError(403, 'Activity unavailable')));
    gateway.events.and.returnValue(throwError(() => apiError(403, 'Events unavailable')));
    facade.loadAll();
    expect(facade.error()?.message).toBe('Activity unavailable');

    gateway.activity.and.returnValue(of(ACTIVITY));
    facade.loadActivity();

    expect(facade.error()?.message).toBe('Events unavailable');
    expect(facade.loadFailed()).toBeTrue();
  });

  it('loadFailed is false after both sections load', () => {
    gateway.activity.and.returnValue(of(ACTIVITY));
    gateway.events.and.returnValue(of([]));

    facade.loadAll();

    expect(facade.loadFailed()).toBeFalse();
  });
});
