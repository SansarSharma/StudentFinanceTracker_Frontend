/**
 * Features/Welcome/welcome.page.spec.ts
 *
 * Proves the welcome page against a fake SystemGateway on a fake clock: Log in,
 * Create account and Admin stay disabled while the server is checking, waking,
 * missing its database or unreachable, and are enabled only once it is online;
 * the state is shown in a live region with the elapsed seconds outside it;
 * Retry appears only when the server is unreachable and starts a fresh check;
 * and Log in opens /login once the server is online.
 */
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { NEVER, Observable, Subject, of, throwError } from 'rxjs';

import { SystemGateway } from '../../Client/System/system.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { GIVE_UP_AFTER_MS, WAKING_AFTER_MS } from '../../Core/State/server-status.store';
import { HealthRespond } from '../../DataToObject/System/health.respond';
import { REQUEST_TIMEOUT_MS, RETRY_DELAY_MS, ServerStatusFacade } from './server-status.facade';
import { WelcomePage } from './welcome.page';

describe('WelcomePage', () => {
  let fixture: ComponentFixture<WelcomePage>;
  let gateway: jasmine.SpyObj<SystemGateway>;

  beforeEach(() => {
    gateway = jasmine.createSpyObj<SystemGateway>('SystemGateway', ['health']);
    TestBed.configureTestingModule({
      imports: [WelcomePage],
      providers: [provideRouter([]), { provide: SystemGateway, useValue: gateway }],
    });
  });

  function create(): void {
    fixture = TestBed.createComponent(WelcomePage);
    fixture.detectChanges();
  }

  function render(): HTMLElement {
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function button(label: string): HTMLButtonElement {
    const found = Array.from(render().querySelectorAll('button')).find((b) => b.textContent?.trim() === label);
    if (!found) throw new Error(`No button labelled ${label}`);
    return found;
  }

  function actionsDisabled(): boolean[] {
    return ['Log in', 'Create account', 'Admin'].map((label) => button(label).disabled);
  }

  function liveText(): string {
    return (render().querySelector('[role="status"]')?.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  function stopChecking(): void {
    TestBed.inject(ServerStatusFacade).ngOnDestroy();
  }

  it('keeps every action disabled while the first request is in flight', fakeAsync(() => {
    gateway.health.and.returnValue(NEVER);
    create();

    expect(liveText()).toContain('Checking');
    expect(actionsDisabled()).toEqual([true, true, true]);
    stopChecking();
  }));

  it('explains the wake-up and shows the elapsed seconds outside the live region', fakeAsync(() => {
    gateway.health.and.returnValue(NEVER);
    create();

    tick(WAKING_AFTER_MS + 9_000);
    const page = render();

    expect(liveText()).toContain('Waking up');
    expect(liveText()).toContain('Waking it up can take a minute or two.');
    expect(liveText()).not.toContain('12 s');
    expect(page.querySelector('.server__elapsed')?.textContent).toContain('12 s');
    expect(actionsDisabled()).toEqual([true, true, true]);
    stopChecking();
  }));

  it('keeps every action disabled while the database is unavailable', fakeAsync(() => {
    gateway.health.and.returnValue(throwError(() => new ApiError('down', 503, [], null, null)));
    create();

    expect(liveText()).toContain('Database unavailable');
    expect(actionsDisabled()).toEqual([true, true, true]);
    stopChecking();
  }));

  it('enables Log in, Create account and Admin once the server answers UP', fakeAsync(() => {
    const answer = new Subject<HealthRespond>();
    gateway.health.and.returnValue(answer);
    create();
    expect(actionsDisabled()).toEqual([true, true, true]);

    answer.next({ status: 'UP' });
    answer.complete();

    expect(liveText()).toContain('Online');
    expect(actionsDisabled()).toEqual([false, false, false]);
    expect(render().querySelector('.server__elapsed')).toBeNull();
  }));

  it('shows Retry only when unreachable, with the actions still disabled, and Retry checks again', fakeAsync(() => {
    gateway.health.and.returnValue(NEVER);
    create();
    expect(render().textContent).not.toContain('Retry');

    tick(GIVE_UP_AFTER_MS + REQUEST_TIMEOUT_MS + RETRY_DELAY_MS);
    expect(liveText()).toContain('Unreachable');
    expect(actionsDisabled()).toEqual([true, true, true]);

    gateway.health.and.returnValue(of({ status: 'UP' }) as Observable<HealthRespond>);
    button('Retry').click();

    expect(liveText()).toContain('Online');
    expect(actionsDisabled()).toEqual([false, false, false]);
    expect(render().textContent).not.toContain('Retry');
  }));

  it('Log in opens /login once the server is online', fakeAsync(() => {
    gateway.health.and.returnValue(of({ status: 'UP' }));
    create();
    const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);

    button('Log in').click();

    expect(navigate).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(Router).serializeUrl(navigate.calls.mostRecent().args[0] as never)).toBe('/login');
  }));
});
