/**
 * Core/State/admin-auth.store.spec.ts
 *
 * Proves the admin session: a persisted admin token is picked up on start,
 * setToken / clear change it, it is mirrored to localStorage under its own key
 * (independent of the user session), and a throwing localStorage is survived.
 */
import { TestBed } from '@angular/core/testing';

import { AdminAuthStore } from './admin-auth.store';

const KEY = 'sft.admin.token';
const USER_KEY = 'sft.auth.token';

describe('AdminAuthStore', () => {
  beforeEach(() => {
    localStorage.removeItem(KEY);
    localStorage.removeItem(USER_KEY);
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.removeItem(KEY);
    localStorage.removeItem(USER_KEY);
  });

  it('starts signed out when nothing is persisted', () => {
    const store = TestBed.inject(AdminAuthStore);

    expect(store.token()).toBeNull();
    expect(store.isAuthenticated()).toBeFalse();
  });

  it('picks up a persisted admin token on start, ignoring the user key', () => {
    localStorage.setItem(USER_KEY, 'user-token');
    localStorage.setItem(KEY, 'admin-token');

    const store = TestBed.inject(AdminAuthStore);

    expect(store.token()).toBe('admin-token');
  });

  it('setToken updates the session and persists it under its own key only', () => {
    const store = TestBed.inject(AdminAuthStore);

    store.setToken('admin-token');

    expect(store.token()).toBe('admin-token');
    expect(store.isAuthenticated()).toBeTrue();
    expect(localStorage.getItem(KEY)).toBe('admin-token');
    expect(localStorage.getItem(USER_KEY)).toBeNull();
  });

  it('clear drops the token and the persisted copy without touching the user session', () => {
    localStorage.setItem(USER_KEY, 'user-token');
    const store = TestBed.inject(AdminAuthStore);
    store.setToken('admin-token');

    store.clear();

    expect(store.token()).toBeNull();
    expect(store.isAuthenticated()).toBeFalse();
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(localStorage.getItem(USER_KEY)).toBe('user-token');
  });

  describe('when localStorage throws', () => {
    it('starts signed out instead of failing', () => {
      spyOn(Storage.prototype, 'getItem').and.throwError('storage disabled');

      expect(TestBed.inject(AdminAuthStore).token()).toBeNull();
    });

    it('still holds the token in memory when persisting fails', () => {
      spyOn(Storage.prototype, 'setItem').and.throwError('quota exceeded');
      const store = TestBed.inject(AdminAuthStore);

      expect(() => store.setToken('admin-token')).not.toThrow();
      expect(store.token()).toBe('admin-token');
    });

    it('still clears the session in memory when removing fails', () => {
      const store = TestBed.inject(AdminAuthStore);
      store.setToken('admin-token');
      const removeSpy = spyOn(Storage.prototype, 'removeItem').and.throwError('storage disabled');

      expect(() => store.clear()).not.toThrow();
      expect(store.token()).toBeNull();
      removeSpy.and.callThrough();
    });
  });
});
