/**
 * Features/Admin/admin-management.facade.spec.ts
 *
 * Proves admin management against a fake AdminManagementGateway: the create
 * toast carries the new admin's id and stays until dismissed, each form's
 * failure shows in its own inline error, and a 401 or 429 (already handled by
 * the error interceptor) sets nothing inline.
 */
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { AdminManagementGateway } from '../../Client/Admin/admin-management.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { NotificationStore } from '../../Core/State/notification.store';
import { AdminManagementFacade } from './admin-management.facade';

function apiError(status: number, message: string): ApiError {
  return new ApiError(message, status, [], null, { message });
}

describe('AdminManagementFacade', () => {
  let facade: AdminManagementFacade;
  let gateway: jasmine.SpyObj<AdminManagementGateway>;
  let notifications: jasmine.SpyObj<NotificationStore>;

  beforeEach(() => {
    gateway = jasmine.createSpyObj<AdminManagementGateway>('AdminManagementGateway', [
      'createAdmin',
      'deleteAdmin',
      'changePassword',
    ]);
    notifications = jasmine.createSpyObj<NotificationStore>('NotificationStore', ['push']);
    TestBed.configureTestingModule({
      providers: [
        { provide: AdminManagementGateway, useValue: gateway },
        { provide: NotificationStore, useValue: notifications },
      ],
    });
    facade = TestBed.inject(AdminManagementFacade);
  });

  it('create toasts the new admin id and keeps the toast until dismissed', () => {
    gateway.createAdmin.and.returnValue(of({ adminId: 4, username: 'carol', createdAt: '2026-11-24T10:00:00' }));
    const onSuccess = jasmine.createSpy('onSuccess');

    facade.createAdmin({ username: ' Carol ', password: 'password1' }, onSuccess);

    expect(gateway.createAdmin).toHaveBeenCalledOnceWith({ username: 'carol', password: 'password1' });
    expect(notifications.push).toHaveBeenCalledOnceWith(
      jasmine.objectContaining({ kind: 'success', ttlMs: 0, message: jasmine.stringContaining('id 4') }),
    );
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it('each form shows its own failure inline', () => {
    gateway.changePassword.and.returnValue(throwError(() => apiError(400, 'Current password is incorrect')));
    gateway.deleteAdmin.and.returnValue(throwError(() => apiError(409, 'Cannot delete the last admin')));

    facade.changePassword({ currentPassword: 'x', newPassword: 'password2' }, () => undefined);
    facade.deleteAdmin(1, () => undefined);

    expect(facade.passwordError()?.message).toBe('Current password is incorrect');
    expect(facade.deleteError()?.message).toBe('Cannot delete the last admin');
    expect(facade.creatingError()).toBeNull();
  });

  it('a 429 sets nothing inline on any form, because the interceptor already toasts', () => {
    gateway.createAdmin.and.returnValue(throwError(() => apiError(429, 'Too many requests')));
    gateway.changePassword.and.returnValue(throwError(() => apiError(429, 'Too many requests')));
    gateway.deleteAdmin.and.returnValue(throwError(() => apiError(429, 'Too many requests')));

    facade.createAdmin({ username: 'carol', password: 'password1' }, () => undefined);
    facade.changePassword({ currentPassword: 'x', newPassword: 'password2' }, () => undefined);
    facade.deleteAdmin(4, () => undefined);

    expect(facade.creatingError()).toBeNull();
    expect(facade.passwordError()).toBeNull();
    expect(facade.deleteError()).toBeNull();
  });

  it('a 401 sets nothing inline, because the interceptor already logs the admin out', () => {
    gateway.createAdmin.and.returnValue(throwError(() => apiError(401, 'Your account is no longer active')));

    facade.createAdmin({ username: 'carol', password: 'password1' }, () => undefined);

    expect(facade.creatingError()).toBeNull();
  });
});
