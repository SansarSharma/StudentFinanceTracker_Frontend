/**
 * Features/Welcome/server-status.facade.spec.ts
 *
 * Proves the polling against a fake SystemGateway on a fake clock: an UP answer
 * stops everything after one request; a 503 or a DOWN answer keeps retrying; a
 * request with no answer times out and is retried; checking gives up after the
 * limit and stops; Retry starts a fresh check; and start() never doubles a
 * running check or checks again once online. A fakeAsync test fails if a timer
 * is left running, so every test that ends online also proves the clock and the
 * retries stopped.
 */
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { NEVER, Observable, of, throwError } from 'rxjs';

import { SystemGateway } from '../../Client/System/system.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { GIVE_UP_AFTER_MS, ServerStatusStore, WAKING_AFTER_MS } from '../../Core/State/server-status.store';
import { HealthRespond } from '../../DataToObject/System/health.respond';
import { REQUEST_TIMEOUT_MS, RETRY_DELAY_MS, ServerStatusFacade } from './server-status.facade';

const UP: Observable<HealthRespond> = of({ status: 'UP', groups: ['liveness', 'readiness'] });

function failure(status: number): Observable<HealthRespond> {
  return throwError(() => new ApiError('failed', status, [], null, null));
}

describe('ServerStatusFacade', () => {
  let gateway: jasmine.SpyObj<SystemGateway>;
  let facade: ServerStatusFacade;
  let store: ServerStatusStore;

  beforeEach(() => {
    gateway = jasmine.createSpyObj<SystemGateway>('SystemGateway', ['health']);
    TestBed.configureTestingModule({ providers: [{ provide: SystemGateway, useValue: gateway }] });
  });

  function create(): void {
    facade = TestBed.inject(ServerStatusFacade);
    store = TestBed.inject(ServerStatusStore);
  }

  function stopChecking(): void {
    facade.ngOnDestroy();
  }

  it('goes online on a 200 UP after one request, then stops asking', fakeAsync(() => {
    gateway.health.and.returnValue(UP);
    create();

    facade.start();
    expect(facade.status()).toBe('online');
    expect(facade.online()).toBeTrue();

    tick(10 * 60_000);
    expect(gateway.health).toHaveBeenCalledTimes(1);
  }));

  it('a 503 means the database is unavailable, and it retries until the server is UP', fakeAsync(() => {
    gateway.health.and.returnValues(failure(503), UP);
    create();

    facade.start();
    expect(facade.status()).toBe('database');

    tick(RETRY_DELAY_MS - 1);
    expect(gateway.health).toHaveBeenCalledTimes(1);

    tick(1);
    expect(gateway.health).toHaveBeenCalledTimes(2);
    expect(facade.status()).toBe('online');
  }));

  it('a 200 whose status is DOWN also means the database is unavailable', fakeAsync(() => {
    gateway.health.and.returnValues(of({ status: 'DOWN' }), UP);
    create();

    facade.start();
    expect(facade.status()).toBe('database');

    tick(RETRY_DELAY_MS);
    expect(facade.status()).toBe('online');
  }));

  it('keeps retrying through a long database outage instead of giving up', fakeAsync(() => {
    gateway.health.and.returnValue(failure(503));
    create();

    facade.start();
    tick(GIVE_UP_AFTER_MS + 60_000);

    expect(facade.status()).toBe('database');
    expect(gateway.health.calls.count()).toBeGreaterThan(30);
    stopChecking();
  }));

  it('with no answer, shows checking, then waking, then times the request out and retries', fakeAsync(() => {
    gateway.health.and.returnValues(NEVER, UP);
    create();

    facade.start();
    expect(facade.status()).toBe('checking');

    tick(WAKING_AFTER_MS);
    expect(facade.status()).toBe('waking');
    expect(facade.elapsedSeconds()).toBe(WAKING_AFTER_MS / 1000);

    tick(REQUEST_TIMEOUT_MS - WAKING_AFTER_MS);
    expect(facade.status()).toBe('waking');
    expect(gateway.health).toHaveBeenCalledTimes(1);

    tick(RETRY_DELAY_MS);
    expect(gateway.health).toHaveBeenCalledTimes(2);
    expect(facade.status()).toBe('online');
  }));

  it('a network failure counts as no answer and is retried', fakeAsync(() => {
    gateway.health.and.returnValues(failure(0), UP);
    create();

    facade.start();
    expect(facade.status()).toBe('waking');

    tick(RETRY_DELAY_MS);
    expect(facade.status()).toBe('online');
  }));

  it('gives up after about three minutes without an answer, and then stops asking', fakeAsync(() => {
    gateway.health.and.returnValue(NEVER);
    create();

    facade.start();
    tick(GIVE_UP_AFTER_MS);
    expect(facade.status()).toBe('waking');

    tick(REQUEST_TIMEOUT_MS + RETRY_DELAY_MS);
    expect(facade.status()).toBe('unreachable');
    expect(store.polling()).toBeFalse();

    const asked = gateway.health.calls.count();
    tick(10 * 60_000);
    expect(gateway.health.calls.count()).toBe(asked);
  }));

  it('Retry after giving up starts a fresh check from checking', fakeAsync(() => {
    gateway.health.and.returnValue(NEVER);
    create();
    facade.start();
    tick(GIVE_UP_AFTER_MS + REQUEST_TIMEOUT_MS + RETRY_DELAY_MS);
    expect(facade.status()).toBe('unreachable');
    const asked = gateway.health.calls.count();

    gateway.health.and.returnValue(NEVER);
    facade.start();

    expect(facade.status()).toBe('checking');
    expect(facade.elapsedSeconds()).toBe(0);
    expect(gateway.health.calls.count()).toBe(asked + 1);
    stopChecking();
  }));

  it('start() does nothing while a check is already running', fakeAsync(() => {
    gateway.health.and.returnValue(NEVER);
    create();

    facade.start();
    tick(WAKING_AFTER_MS);
    facade.start();

    expect(gateway.health).toHaveBeenCalledTimes(1);
    expect(facade.status()).toBe('waking');
    stopChecking();
  }));

  it('start() never checks again once the server is online', fakeAsync(() => {
    gateway.health.and.returnValue(UP);
    create();

    facade.start();
    facade.start();
    facade.start();

    expect(gateway.health).toHaveBeenCalledTimes(1);
    expect(facade.status()).toBe('online');
  }));
});
