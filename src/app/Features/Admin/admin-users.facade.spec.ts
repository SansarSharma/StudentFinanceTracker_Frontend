/**
 * Features/Admin/admin-users.facade.spec.ts
 *
 * Proves admin moderation against a fake AdminUsersGateway: actions replace the
 * row with the account the backend returns (no follow-up fetch), a 409 shows
 * the backend message and reloads the list, other errors show inline without a
 * reload, a 401 sets nothing inline, and a second action is ignored while one
 * is in flight. `loadFailed` follows list loads only, and `lastChanged` names
 * the account an action's response updated.
 */
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';

import { AdminUsersGateway } from '../../Client/Admin/admin-users.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { AdminUserRespond } from '../../DataToObject/Admin/admin-user.respond';
import { AdminUsersFacade } from './admin-users.facade';

const ALICE: AdminUserRespond = { userId: 1, username: 'alice', accountState: 'ACTIVE', createdAt: '2026-09-01T10:00:00' };
const BOB: AdminUserRespond = { userId: 2, username: 'bob', accountState: 'ACTIVE', createdAt: '2026-09-02T10:00:00' };

function apiError(status: number, message: string): ApiError {
  return new ApiError(message, status, [], null, { message });
}

describe('AdminUsersFacade', () => {
  let facade: AdminUsersFacade;
  let gateway: jasmine.SpyObj<AdminUsersGateway>;

  beforeEach(() => {
    gateway = jasmine.createSpyObj<AdminUsersGateway>('AdminUsersGateway', ['list', 'get', 'suspend', 'ban', 'restore']);
    gateway.list.and.returnValue(of([ALICE, BOB]));
    TestBed.configureTestingModule({ providers: [{ provide: AdminUsersGateway, useValue: gateway }] });
    facade = TestBed.inject(AdminUsersFacade);
    facade.load();
  });

  it('loads the accounts in the order received', () => {
    expect(facade.users()).toEqual([ALICE, BOB]);
    expect(facade.loading()).toBeFalse();
  });

  it('suspend replaces the row with the returned account and fetches nothing else', () => {
    gateway.suspend.and.returnValue(of({ ...ALICE, accountState: 'SUSPENDED' }));

    facade.suspend(1);

    expect(gateway.suspend).toHaveBeenCalledOnceWith(1);
    expect(facade.users()).toEqual([{ ...ALICE, accountState: 'SUSPENDED' }, BOB]);
    expect(gateway.get).not.toHaveBeenCalled();
    expect(gateway.list).toHaveBeenCalledTimes(1);
    expect(facade.actingId()).toBeNull();
  });

  it('ban and restore replace the row with the returned account', () => {
    gateway.ban.and.returnValue(of({ ...BOB, accountState: 'BANNED' }));
    facade.ban(2);
    expect(facade.users()[1].accountState).toBe('BANNED');

    gateway.restore.and.returnValue(of({ ...BOB, accountState: 'ACTIVE' }));
    facade.restore(2);
    expect(facade.users()[1].accountState).toBe('ACTIVE');
  });

  it('a 409 shows the backend message and reloads the list', () => {
    gateway.suspend.and.returnValue(throwError(() => apiError(409, 'Account is deleted: 1')));
    gateway.list.and.returnValue(of([{ ...ALICE, accountState: 'DELETED' }, BOB]));

    facade.suspend(1);

    expect(facade.error()?.message).toBe('Account is deleted: 1');
    expect(gateway.list).toHaveBeenCalledTimes(2);
    expect(facade.users()[0].accountState).toBe('DELETED');
    expect(facade.actingId()).toBeNull();
  });

  it('another error shows inline without reloading the list', () => {
    gateway.ban.and.returnValue(throwError(() => apiError(404, 'User not found: 2')));

    facade.ban(2);

    expect(facade.error()?.message).toBe('User not found: 2');
    expect(gateway.list).toHaveBeenCalledTimes(1);
    expect(facade.users()).toEqual([ALICE, BOB]);
  });

  it('a 401 sets nothing inline, because the interceptor already logs out', () => {
    gateway.suspend.and.returnValue(throwError(() => apiError(401, 'Authentication required')));

    facade.suspend(1);

    expect(facade.error()).toBeNull();
    expect(gateway.list).toHaveBeenCalledTimes(1);
  });

  it('a 429 on an action or the list load sets nothing inline, because the interceptor already toasts', () => {
    gateway.suspend.and.returnValue(throwError(() => apiError(429, 'Too many requests')));
    facade.suspend(1);
    expect(facade.error()).toBeNull();

    gateway.list.and.returnValue(throwError(() => apiError(429, 'Too many requests')));
    facade.load();
    expect(facade.error()).toBeNull();
  });

  it('a list load failure shows inline', () => {
    gateway.list.and.returnValue(throwError(() => apiError(403, 'Forbidden')));

    facade.load();

    expect(facade.error()?.message).toBe('Forbidden');
    expect(facade.loading()).toBeFalse();
  });

  it('ignores a second action while one is in flight: the gateway is never called for it', () => {
    gateway.suspend.and.returnValue(new Subject<AdminUserRespond>());

    facade.suspend(1);
    facade.ban(2);
    facade.restore(2);
    facade.suspend(2);

    expect(gateway.suspend).toHaveBeenCalledOnceWith(1);
    expect(gateway.ban).not.toHaveBeenCalled();
    expect(gateway.restore).not.toHaveBeenCalled();
    expect(facade.actingId()).toBe(1);
    expect(facade.users()).toEqual([ALICE, BOB]);
  });

  describe('loadFailed', () => {
    it('is set by a failed list load and cleared by a successful one', () => {
      gateway.list.and.returnValue(throwError(() => apiError(403, 'Forbidden')));
      facade.load();
      expect(facade.loadFailed()).toBeTrue();

      gateway.list.and.returnValue(of([ALICE]));
      facade.load();
      expect(facade.loadFailed()).toBeFalse();
    });

    it('is not set by a failed action', () => {
      gateway.ban.and.returnValue(throwError(() => apiError(404, 'User not found: 2')));

      facade.ban(2);

      expect(facade.loadFailed()).toBeFalse();
    });

    it('is set when the reload after a 409 fails', () => {
      gateway.suspend.and.returnValue(throwError(() => apiError(409, 'Account is deleted: 1')));
      gateway.list.and.returnValue(throwError(() => apiError(403, 'Forbidden')));

      facade.suspend(1);

      expect(facade.loadFailed()).toBeTrue();
    });
  });

  describe('lastChanged', () => {
    it('is null after a load, so nothing highlights on first render', () => {
      expect(facade.lastChanged()).toBeNull();
    });

    it('names the account from the action response, a new value each time', () => {
      gateway.suspend.and.returnValue(of({ ...BOB, accountState: 'SUSPENDED' }));
      facade.suspend(2);
      const first = facade.lastChanged();
      expect(first).toEqual({ id: 2 });

      gateway.restore.and.returnValue(of({ ...BOB, accountState: 'ACTIVE' }));
      facade.restore(2);
      expect(facade.lastChanged()).toEqual({ id: 2 });
      expect(facade.lastChanged()).not.toBe(first);
    });

    it('is untouched by a failed action', () => {
      gateway.ban.and.returnValue(throwError(() => apiError(404, 'User not found: 2')));

      facade.ban(2);

      expect(facade.lastChanged()).toBeNull();
    });

    it('is cleared by the next load', () => {
      gateway.suspend.and.returnValue(of({ ...ALICE, accountState: 'SUSPENDED' }));
      facade.suspend(1);

      facade.load();

      expect(facade.lastChanged()).toBeNull();
    });
  });
});
