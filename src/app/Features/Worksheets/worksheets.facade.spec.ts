/**
 * Features/Worksheets/worksheets.facade.spec.ts
 *
 * Proves the worksheets list's error handling against a fake
 * WorksheetsGateway: load, create and delete failures show inline, while a 401
 * or 429 (already handled by the error interceptor) sets nothing inline.
 * `loadFailed` is set only by a failed load and cleared by the next one.
 */
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { WorksheetsGateway } from '../../Client/Worksheets/worksheets.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { WorksheetsFacade } from './worksheets.facade';

function apiError(status: number, message: string): ApiError {
  return new ApiError(message, status, [], null, { message });
}

describe('WorksheetsFacade', () => {
  let facade: WorksheetsFacade;
  let gateway: jasmine.SpyObj<WorksheetsGateway>;

  beforeEach(() => {
    gateway = jasmine.createSpyObj<WorksheetsGateway>('WorksheetsGateway', ['list', 'get', 'create', 'rename', 'remove']);
    TestBed.configureTestingModule({
      providers: [
        { provide: WorksheetsGateway, useValue: gateway },
        { provide: Router, useValue: jasmine.createSpyObj<Router>('Router', ['navigate']) },
      ],
    });
    facade = TestBed.inject(WorksheetsFacade);
  });

  it('load, create and delete failures show the backend message inline', () => {
    gateway.list.and.returnValue(throwError(() => apiError(500, 'Unexpected error')));
    facade.load();
    expect(facade.error()?.message).toBe('Unexpected error');

    gateway.create.and.returnValue(throwError(() => apiError(400, 'name: size must be between 1 and 100')));
    facade.create('x');
    expect(facade.error()?.message).toBe('name: size must be between 1 and 100');

    gateway.remove.and.returnValue(throwError(() => apiError(404, 'Worksheet not found: 9')));
    facade.remove(9);
    expect(facade.error()?.message).toBe('Worksheet not found: 9');
  });

  it('a 429 sets nothing inline on load, create or delete, because the interceptor already toasts', () => {
    gateway.list.and.returnValue(throwError(() => apiError(429, 'Too many requests')));
    gateway.create.and.returnValue(throwError(() => apiError(429, 'Too many requests')));
    gateway.remove.and.returnValue(throwError(() => apiError(429, 'Too many requests')));

    facade.load();
    expect(facade.error()).toBeNull();
    facade.create('September');
    expect(facade.error()).toBeNull();
    facade.remove(9);
    expect(facade.error()).toBeNull();
  });

  it('a 401 sets nothing inline, because the interceptor already logs out', () => {
    gateway.list.and.returnValue(throwError(() => apiError(401, 'Authentication required')));

    facade.load();

    expect(facade.error()).toBeNull();
  });

  it('a failed load sets loadFailed, and a successful reload clears it', () => {
    gateway.list.and.returnValue(throwError(() => apiError(404, 'Not found')));
    facade.load();
    expect(facade.loadFailed()).toBeTrue();
    expect(facade.loading()).toBeFalse();

    gateway.list.and.returnValue(of([]));
    facade.load();
    expect(facade.loadFailed()).toBeFalse();
    expect(facade.error()).toBeNull();
  });

  it('a failed create or delete does not set loadFailed', () => {
    gateway.list.and.returnValue(of([]));
    facade.load();

    gateway.create.and.returnValue(throwError(() => apiError(400, 'Validation failed')));
    facade.create('x');
    gateway.remove.and.returnValue(throwError(() => apiError(404, 'Worksheet not found: 9')));
    facade.remove(9);

    expect(facade.loadFailed()).toBeFalse();
  });
});
