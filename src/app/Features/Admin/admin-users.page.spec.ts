/**
 * Features/Admin/admin-users.page.spec.ts
 *
 * Proves which moderation buttons each account state gets, rendered from a fake
 * AdminUsersGateway: ACTIVE → Suspend + Ban, SUSPENDED → Restore + Ban,
 * BANNED → Restore, and DELETED → no buttons at all, only a muted "-". Also
 * proves that only the row an action's response updated is highlighted, and
 * that a failed load shows Retry instead of the table or "No accounts.".
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { AdminAuthGateway } from '../../Client/Admin/admin-auth.gateway';
import { AdminUsersGateway } from '../../Client/Admin/admin-users.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { AdminUserRespond } from '../../DataToObject/Admin/admin-user.respond';
import { AccountState } from '../../Enums/enums';
import { AdminUsersPage } from './admin-users.page';

function user(userId: number, accountState: AccountState): AdminUserRespond {
  return { userId, username: `user${userId}`, accountState, createdAt: '2026-09-01T10:00:00' };
}

describe('AdminUsersPage', () => {
  let fixture: ComponentFixture<AdminUsersPage>;
  let gateway: jasmine.SpyObj<AdminUsersGateway>;

  beforeEach(() => {
    gateway = jasmine.createSpyObj<AdminUsersGateway>('AdminUsersGateway', ['list', 'get', 'suspend', 'ban', 'restore']);
    gateway.list.and.returnValue(
      of([user(1, 'ACTIVE'), user(2, 'SUSPENDED'), user(3, 'BANNED'), user(4, 'DELETED')]),
    );

    TestBed.configureTestingModule({
      imports: [AdminUsersPage],
      providers: [
        provideRouter([]),
        { provide: AdminUsersGateway, useValue: gateway },
        { provide: AdminAuthGateway, useValue: jasmine.createSpyObj<AdminAuthGateway>('AdminAuthGateway', ['login']) },
      ],
    });
    fixture = TestBed.createComponent(AdminUsersPage);
    fixture.detectChanges();
  });

  function actionCell(userId: number): HTMLElement {
    const rows = Array.from(fixture.nativeElement.querySelectorAll('tbody tr')) as HTMLElement[];
    const row = rows.find((r) => r.querySelector('td')?.textContent?.trim() === String(userId));
    if (!row) throw new Error(`no row for user ${userId}`);
    return row.querySelector('.au__actions') as HTMLElement;
  }

  function buttonLabels(userId: number): string[] {
    return Array.from(actionCell(userId).querySelectorAll('button')).map((b) => b.textContent?.trim() ?? '');
  }

  it('an ACTIVE account gets Suspend and Ban', () => {
    expect(buttonLabels(1)).toEqual(['Suspend', 'Ban']);
  });

  it('a SUSPENDED account gets Restore and Ban', () => {
    expect(buttonLabels(2)).toEqual(['Restore', 'Ban']);
  });

  it('a BANNED account gets Restore only', () => {
    expect(buttonLabels(3)).toEqual(['Restore']);
  });

  it('a DELETED account gets no buttons, only a muted "-"', () => {
    expect(buttonLabels(4)).toEqual([]);
    expect(actionCell(4).querySelector('.au__none')?.textContent?.trim()).toBe('-');
  });

  it('shows the DELETED state as a badge', () => {
    const badge = fixture.nativeElement.querySelector('.badge--DELETED') as HTMLElement | null;

    expect(badge?.textContent?.trim()).toBe('Deleted');
  });

  function row(userId: number): HTMLElement {
    return actionCell(userId).closest('tr') as HTMLElement;
  }

  it('highlights no row on first render', () => {
    expect(fixture.nativeElement.querySelector('tr.flash')).toBeNull();
  });

  it('highlights only the row the action response updated', () => {
    gateway.suspend.and.returnValue(of(user(1, 'SUSPENDED')));

    (actionCell(1).querySelector('button') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(row(1).classList).toContain('flash');
    expect(row(2).classList).not.toContain('flash');
    expect(row(1).querySelector('.badge--SUSPENDED')).not.toBeNull();
  });

  it('a failed load shows Retry instead of the table or "No accounts.", and Retry reloads', () => {
    gateway.list.and.returnValue(throwError(() => new ApiError('Forbidden', 403, [], null, {})));
    fixture.componentInstance.facade.load();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const retry = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Retry');

    expect(el.querySelector('.alert--error')?.textContent).toContain('Forbidden');
    expect(el.querySelector('table')).toBeNull();
    expect(el.querySelector('.empty')).toBeNull();

    gateway.list.and.returnValue(of([user(1, 'ACTIVE')]));
    retry!.click();
    fixture.detectChanges();

    expect(el.querySelector('table')).not.toBeNull();
    expect(el.querySelector('.alert--error')).toBeNull();
  });
});
