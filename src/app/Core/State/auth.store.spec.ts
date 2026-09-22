/**
 * Core/State/auth.store.spec.ts
 *
 * Proves the user session: a persisted token is picked up on start, setToken /
 * setIdentity / clear change it only through the store, the token is mirrored
 * to localStorage under its own key, and a throwing localStorage is survived
 * (the in-memory session still works).
 */
import { TestBed } from '@angular/core/testing';

import { UserRespond } from '../../DataToObject/Users/user.respond';
import { AuthStore } from './auth.store';

const KEY = 'sft.auth.token';
const ADMIN_KEY = 'sft.admin.token';

const USER: UserRespond = { id: 3, username: 'alice', accountState: 'ACTIVE', createdAt: '2026-09-01T10:00:00' };

describe('AuthStore', () => {
  beforeEach(() => {
    localStorage.removeItem(KEY);
    localStorage.removeItem(ADMIN_KEY);
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.removeItem(KEY);
    localStorage.removeItem(ADMIN_KEY);
  });

  it('starts signed out when nothing is persisted', () => {
    const store = TestBed.inject(AuthStore);

    expect(store.token()).toBeNull();
    expect(store.identity()).toBeNull();
    expect(store.isAuthenticated()).toBeFalse();
  });

  it('picks up a persisted token on start', () => {
    localStorage.setItem(KEY, 'persisted');

    const store = TestBed.inject(AuthStore);

    expect(store.token()).toBe('persisted');
    expect(store.isAuthenticated()).toBeTrue();
  });

  it('setToken updates the session and persists it under its own key only', () => {
    const store = TestBed.inject(AuthStore);

    store.setToken('fresh');

    expect(store.token()).toBe('fresh');
    expect(store.isAuthenticated()).toBeTrue();
    expect(localStorage.getItem(KEY)).toBe('fresh');
    expect(localStorage.getItem(ADMIN_KEY)).toBeNull();
  });

  it('setIdentity stores the profile for display', () => {
    const store = TestBed.inject(AuthStore);

    store.setIdentity(USER);

    expect(store.identity()).toEqual(USER);
  });

  it('clear drops the token, the profile and the persisted copy', () => {
    const store = TestBed.inject(AuthStore);
    store.setToken('fresh');
    store.setIdentity(USER);

    store.clear();

    expect(store.token()).toBeNull();
    expect(store.identity()).toBeNull();
    expect(store.isAuthenticated()).toBeFalse();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  describe('when localStorage throws', () => {
    it('starts signed out instead of failing', () => {
      spyOn(Storage.prototype, 'getItem').and.throwError('storage disabled');

      const store = TestBed.inject(AuthStore);

      expect(store.token()).toBeNull();
    });

    it('still holds the token in memory when persisting fails', () => {
      spyOn(Storage.prototype, 'setItem').and.throwError('quota exceeded');
      const store = TestBed.inject(AuthStore);

      expect(() => store.setToken('fresh')).not.toThrow();
      expect(store.token()).toBe('fresh');
      expect(store.isAuthenticated()).toBeTrue();
    });

    it('still clears the session in memory when removing fails', () => {
      const store = TestBed.inject(AuthStore);
      store.setToken('fresh');
      const removeSpy = spyOn(Storage.prototype, 'removeItem').and.throwError('storage disabled');

      expect(() => store.clear()).not.toThrow();
      expect(store.token()).toBeNull();
      expect(store.isAuthenticated()).toBeFalse();
      removeSpy.and.callThrough();
    });
  });
});
