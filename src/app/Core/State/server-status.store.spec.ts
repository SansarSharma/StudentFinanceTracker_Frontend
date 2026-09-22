/**
 * Core/State/server-status.store.spec.ts
 *
 * Proves the server-status transitions on a fake clock: an UP answer is online,
 * a DOWN answer (or a 503) is database unavailable, no answer is waking until
 * the give-up limit and unreachable from then on, a first attempt still out
 * after a few seconds turns checking into waking, and a fresh check starts the
 * clock again.
 */
import { TestBed, fakeAsync, tick } from '@angular/core/testing';

import { GIVE_UP_AFTER_MS, ServerStatusStore, WAKING_AFTER_MS } from './server-status.store';

describe('ServerStatusStore', () => {
  let store: ServerStatusStore;

  function begin(): void {
    store = TestBed.inject(ServerStatusStore);
    store.begin();
  }

  it('a fresh check is checking, at zero seconds, with more attempts due', fakeAsync(() => {
    begin();

    expect(store.status()).toBe('checking');
    expect(store.elapsedSeconds()).toBe(0);
    expect(store.polling()).toBeTrue();
    expect(store.online()).toBeFalse();
  }));

  it('an UP answer is online, and no more attempts are due', fakeAsync(() => {
    begin();

    store.record('up');

    expect(store.status()).toBe('online');
    expect(store.online()).toBeTrue();
    expect(store.polling()).toBeFalse();
  }));

  it('a DOWN answer or a 503 is database unavailable, and attempts go on', fakeAsync(() => {
    begin();

    store.record('down');

    expect(store.status()).toBe('database');
    expect(store.polling()).toBeTrue();
  }));

  it('no answer before the limit is waking, and attempts go on', fakeAsync(() => {
    begin();
    tick(GIVE_UP_AFTER_MS - 1);

    store.record('no-answer');

    expect(store.status()).toBe('waking');
    expect(store.polling()).toBeTrue();
  }));

  it('no answer once the limit has passed is unreachable, and attempts stop', fakeAsync(() => {
    begin();
    tick(GIVE_UP_AFTER_MS);

    store.record('no-answer');

    expect(store.status()).toBe('unreachable');
    expect(store.polling()).toBeFalse();
  }));

  it('a database outage past the limit stays database unavailable, since the server is answering', fakeAsync(() => {
    begin();
    tick(GIVE_UP_AFTER_MS + 60_000);

    store.record('down');

    expect(store.status()).toBe('database');
    expect(store.polling()).toBeTrue();
  }));

  it('the server answering again after a database outage goes back to waking or online', fakeAsync(() => {
    begin();
    store.record('down');

    store.record('no-answer');
    expect(store.status()).toBe('waking');

    store.record('up');
    expect(store.status()).toBe('online');
  }));

  it('the clock turns checking into waking once the first attempt has waited a few seconds', fakeAsync(() => {
    begin();

    tick(WAKING_AFTER_MS - 1);
    store.tick();
    expect(store.status()).toBe('checking');

    tick(1);
    store.tick();
    expect(store.status()).toBe('waking');
  }));

  it('the clock never changes a status other than checking', fakeAsync(() => {
    begin();
    store.record('down');

    tick(WAKING_AFTER_MS);
    store.tick();

    expect(store.status()).toBe('database');
  }));

  it('counts the elapsed time in whole seconds', fakeAsync(() => {
    begin();

    tick(34_900);
    store.tick();

    expect(store.elapsedSeconds()).toBe(34);
  }));

  it('a fresh check after giving up starts over at checking with the clock at zero', fakeAsync(() => {
    begin();
    tick(GIVE_UP_AFTER_MS);
    store.record('no-answer');

    store.begin();

    expect(store.status()).toBe('checking');
    expect(store.elapsedSeconds()).toBe(0);
    expect(store.polling()).toBeTrue();
  }));
});
