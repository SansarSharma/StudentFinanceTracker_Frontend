/**
 * Features/Admin/admin-monitoring.page.spec.ts
 *
 * Proves what monitoring shows after a failed load, rendered from a fake
 * AdminMonitoringGateway: the error with a Retry button, and neither section
 * claiming "No activity data." or "No events."; Retry loads both sections
 * again. Refreshing the section that loaded keeps the failure's message on
 * screen, so the alert is never left with only a Retry button. When both
 * load, there is no Retry.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';

import { AdminAuthGateway } from '../../Client/Admin/admin-auth.gateway';
import { AdminMonitoringGateway } from '../../Client/Admin/admin-monitoring.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { AdminActivityRespond } from '../../DataToObject/Admin/admin-activity.respond';
import { AdminEventRespond } from '../../DataToObject/Admin/admin-event.respond';
import { AdminMonitoringPage } from './admin-monitoring.page';

const ACTIVITY: AdminActivityRespond = { totalRequests: 3, byEndpoint: {}, byStatusClass: { '2xx': 3 }, recentErrors: [] };

describe('AdminMonitoringPage', () => {
  let fixture: ComponentFixture<AdminMonitoringPage>;
  let gateway: jasmine.SpyObj<AdminMonitoringGateway>;

  beforeEach(() => {
    gateway = jasmine.createSpyObj<AdminMonitoringGateway>('AdminMonitoringGateway', ['activity', 'events']);
    TestBed.configureTestingModule({
      imports: [AdminMonitoringPage],
      providers: [
        provideRouter([]),
        { provide: AdminMonitoringGateway, useValue: gateway },
        { provide: AdminAuthGateway, useValue: jasmine.createSpyObj<AdminAuthGateway>('AdminAuthGateway', ['login']) },
      ],
    });
  });

  function render(): HTMLElement {
    fixture = TestBed.createComponent(AdminMonitoringPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function retryButton(el: HTMLElement): HTMLButtonElement | undefined {
    return Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Retry');
  }

  it('a failed load shows Retry, and no section claims to have no data', () => {
    const activity = new Subject<AdminActivityRespond>();
    const events = new Subject<AdminEventRespond[]>();
    gateway.activity.and.returnValue(activity);
    gateway.events.and.returnValue(events);

    const el = render();
    activity.error(new ApiError('Forbidden', 403, [], null, {}));
    events.next([]);
    events.complete();
    fixture.detectChanges();

    expect(el.querySelector('.alert--error')?.textContent).toContain('Forbidden');
    expect(retryButton(el)).toBeDefined();
    expect(el.textContent).not.toContain('No activity data.');
    expect(el.textContent).not.toContain('No events.');
  });

  it('Retry loads both sections again', () => {
    gateway.activity.and.returnValue(throwError(() => new ApiError('Forbidden', 403, [], null, {})));
    gateway.events.and.returnValue(of([]));
    const el = render();

    gateway.activity.and.returnValue(of(ACTIVITY));
    retryButton(el)!.click();
    fixture.detectChanges();

    expect(gateway.activity).toHaveBeenCalledTimes(2);
    expect(gateway.events).toHaveBeenCalledTimes(2);
    expect(retryButton(el)).toBeUndefined();
    expect(el.textContent).toContain('No events.');
  });

  it('refreshing the section that loaded keeps the alert message with Retry', () => {
    gateway.activity.and.returnValue(throwError(() => new ApiError('Forbidden', 403, [], null, {})));
    gateway.events.and.returnValue(of([]));
    const el = render();
    const refreshButtons = Array.from(el.querySelectorAll('button')).filter((b) => b.textContent?.trim() === 'Refresh');

    refreshButtons[1].click();
    fixture.detectChanges();

    expect(gateway.events).toHaveBeenCalledTimes(2);
    expect(el.querySelector('.alert--error')?.textContent).toContain('Forbidden');
    expect(retryButton(el)).toBeDefined();
  });

  it('when both sections load there is no Retry', () => {
    gateway.activity.and.returnValue(of(ACTIVITY));
    gateway.events.and.returnValue(of([]));

    const el = render();

    expect(retryButton(el)).toBeUndefined();
    expect(el.querySelector('.alert--error')).toBeNull();
  });
});
