/**
 * Core/State/notification.store.spec.ts
 *
 * Proves the toast queue's timing on a fake clock: a toast auto-dismisses after
 * its TTL, a sticky one stays, a toast with a retry window lives until that
 * window ends, pausing holds every timer with the time it had left, dismissing
 * marks a toast as leaving before removing it, and clear() empties the queue at
 * once.
 */
import { TestBed, fakeAsync, tick } from '@angular/core/testing';

import { NotificationStore, TOAST_LEAVE_MS } from './notification.store';

describe('NotificationStore', () => {
  let store: NotificationStore;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    store = TestBed.inject(NotificationStore);
  });

  function ids(): number[] {
    return store.toasts().map((t) => t.id);
  }

  it('a toast auto-dismisses after its TTL, leaving first and then removed', fakeAsync(() => {
    const id = store.push({ kind: 'info', message: 'Saved.' });

    tick(5999);
    expect(store.toasts()[0].leaving).toBeFalsy();

    tick(1);
    expect(store.toasts()[0].leaving).toBeTrue();

    tick(TOAST_LEAVE_MS);
    expect(ids()).not.toContain(id);
  }));

  it('a sticky toast (ttlMs 0) stays until dismissed', fakeAsync(() => {
    const id = store.push({ kind: 'success', message: 'Admin created.', ttlMs: 0 });

    tick(60_000);
    expect(ids()).toEqual([id]);

    store.dismiss(id);
    tick(TOAST_LEAVE_MS);
    expect(ids()).toEqual([]);
  }));

  it('a toast with a retry window longer than its TTL lives until the window ends', fakeAsync(() => {
    store.push({ kind: 'error', message: 'Too many requests', retryAfterSeconds: 60 });

    tick(59_999);
    expect(store.toasts()[0].leaving).toBeFalsy();

    tick(1);
    expect(store.toasts()[0].leaving).toBeTrue();
    tick(TOAST_LEAVE_MS);
  }));

  it('a toast with a retry window shorter than its TTL keeps the normal TTL', fakeAsync(() => {
    store.push({ kind: 'error', message: 'Too many requests', retryAfterSeconds: 2 });

    tick(5999);
    expect(store.toasts()[0].leaving).toBeFalsy();

    tick(1);
    expect(store.toasts()[0].leaving).toBeTrue();
    tick(TOAST_LEAVE_MS);
  }));

  it('pausing holds every timer, and resuming continues with the time each had left', fakeAsync(() => {
    store.push({ kind: 'info', message: 'First' });
    tick(4000);
    store.pause();

    tick(30_000);
    expect(store.toasts()[0].leaving).toBeFalsy();

    store.resume();
    tick(1999);
    expect(store.toasts()[0].leaving).toBeFalsy();

    tick(1);
    expect(store.toasts()[0].leaving).toBeTrue();
    tick(TOAST_LEAVE_MS);
  }));

  it('a toast pushed while paused waits for resume before its TTL starts', fakeAsync(() => {
    store.pause();
    store.push({ kind: 'info', message: 'Held' });

    tick(10_000);
    expect(store.toasts()[0].leaving).toBeFalsy();

    store.resume();
    tick(6000);
    expect(store.toasts()[0].leaving).toBeTrue();
    tick(TOAST_LEAVE_MS);
  }));

  it('pause and resume are safe to call twice', fakeAsync(() => {
    store.push({ kind: 'info', message: 'Once' });
    store.pause();
    store.pause();
    tick(10_000);
    store.resume();
    store.resume();

    tick(5999);
    expect(store.toasts()[0].leaving).toBeFalsy();
    tick(1);
    expect(store.toasts()[0].leaving).toBeTrue();
    tick(TOAST_LEAVE_MS);
  }));

  it('dismissing early marks the toast leaving, then removes it; a second dismiss changes nothing', fakeAsync(() => {
    const keep = store.push({ kind: 'info', message: 'Keep' });
    const gone = store.push({ kind: 'info', message: 'Gone' });

    store.dismiss(gone);
    store.dismiss(gone);
    expect(store.toasts().find((t) => t.id === gone)?.leaving).toBeTrue();
    expect(store.toasts().find((t) => t.id === keep)?.leaving).toBeFalsy();

    tick(TOAST_LEAVE_MS);
    expect(ids()).toEqual([keep]);

    store.dismiss(keep);
    tick(TOAST_LEAVE_MS);
  }));

  it('clear() empties the queue at once and cancels the pending timers', fakeAsync(() => {
    store.push({ kind: 'info', message: 'One' });
    store.push({ kind: 'error', message: 'Two', retryAfterSeconds: 30 });

    store.clear();
    expect(store.toasts()).toEqual([]);

    store.push({ kind: 'info', message: 'Three' });
    tick(5999);
    expect(store.toasts().length).toBe(1);
    expect(store.toasts()[0].leaving).toBeFalsy();
    tick(1 + TOAST_LEAVE_MS);
    expect(store.toasts()).toEqual([]);
  }));
});
