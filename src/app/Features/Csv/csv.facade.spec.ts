/**
 * Features/Csv/csv.facade.spec.ts
 *
 * Proves the CSV orchestration against a fake CsvGateway: export downloads the
 * blob under the filename the gateway returns and shows a failure inline; save
 * toasts and calls onSuccess only on success; import toasts and opens the new
 * worksheet; a 401 or 429 sets nothing inline (the interceptor already logs out
 * or toasts); a second click while an action is in flight is ignored.
 */
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';

import { CsvGateway } from '../../Client/Csv/csv.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { NotificationStore } from '../../Core/State/notification.store';
import { CsvFacade } from './csv.facade';

function apiError(status: number, message: string, details: string[] = []): ApiError {
  return new ApiError(message, status, details, null, { message, details });
}

describe('CsvFacade', () => {
  let facade: CsvFacade;
  let gateway: jasmine.SpyObj<CsvGateway>;
  let notifications: jasmine.SpyObj<NotificationStore>;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    gateway = jasmine.createSpyObj<CsvGateway>('CsvGateway', ['import', 'export', 'save']);
    notifications = jasmine.createSpyObj<NotificationStore>('NotificationStore', ['push']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    TestBed.configureTestingModule({
      providers: [
        { provide: CsvGateway, useValue: gateway },
        { provide: NotificationStore, useValue: notifications },
        { provide: Router, useValue: router },
      ],
    });
    facade = TestBed.inject(CsvFacade);
  });

  describe('export', () => {
    let clicked: { href: string; download: string } | null;

    beforeEach(() => {
      clicked = null;
      spyOn(URL, 'createObjectURL').and.returnValue('blob:test-url');
      spyOn(URL, 'revokeObjectURL');
      spyOn(HTMLAnchorElement.prototype, 'click').and.callFake(function (this: HTMLAnchorElement) {
        clicked = { href: this.href, download: this.download };
      });
    });

    it('downloads the blob under the filename the server sent', () => {
      const blob = new Blob(['category,type\n'], { type: 'text/csv' });
      gateway.export.and.returnValue(of({ blob, filename: 'worksheet-12.csv' }));

      facade.export(12);

      expect(gateway.export).toHaveBeenCalledOnceWith(12);
      expect(URL.createObjectURL).toHaveBeenCalledOnceWith(blob);
      expect(clicked).toEqual({ href: 'blob:test-url', download: 'worksheet-12.csv' });
      expect(URL.revokeObjectURL).toHaveBeenCalledOnceWith('blob:test-url');
      expect(facade.exporting()).toBeFalse();
      expect(facade.error()).toBeNull();
    });

    it('a failure shows the backend message inline and downloads nothing', () => {
      gateway.export.and.returnValue(throwError(() => apiError(404, 'Worksheet not found: 12')));

      facade.export(12);

      expect(facade.error()?.message).toBe('Worksheet not found: 12');
      expect(clicked).toBeNull();
      expect(facade.exporting()).toBeFalse();
    });

    it('ignores a second click while an export is in flight', () => {
      gateway.export.and.returnValue(new Subject<{ blob: Blob; filename: string }>());

      facade.export(12);
      facade.export(12);

      expect(gateway.export).toHaveBeenCalledTimes(1);
      expect(facade.exporting()).toBeTrue();
    });
  });

  describe('save', () => {
    it('toasts the stored filename and calls onSuccess', () => {
      gateway.save.and.returnValue(
        of({ storedCsvId: 5, worksheetId: 12, filename: 'worksheet-12.csv', status: 'SAVED' as const }),
      );
      const onSuccess = jasmine.createSpy('onSuccess');

      facade.save(12, onSuccess);

      expect(gateway.save).toHaveBeenCalledOnceWith(12);
      expect(notifications.push).toHaveBeenCalledOnceWith({ kind: 'success', message: 'Saved snapshot "worksheet-12.csv".' });
      expect(onSuccess).toHaveBeenCalledTimes(1);
      expect(facade.saving()).toBeFalse();
    });

    it('works without an onSuccess callback', () => {
      gateway.save.and.returnValue(
        of({ storedCsvId: 5, worksheetId: 12, filename: 'worksheet-12.csv', status: 'SAVED' as const }),
      );

      expect(() => facade.save(12)).not.toThrow();
    });

    it('a failure shows inline, toasts nothing and does not call onSuccess', () => {
      gateway.save.and.returnValue(throwError(() => apiError(404, 'Worksheet not found: 12')));
      const onSuccess = jasmine.createSpy('onSuccess');

      facade.save(12, onSuccess);

      expect(facade.error()?.message).toBe('Worksheet not found: 12');
      expect(notifications.push).not.toHaveBeenCalled();
      expect(onSuccess).not.toHaveBeenCalled();
      expect(facade.saving()).toBeFalse();
    });
  });

  describe('import', () => {
    const file = new File(['category,type,amount,transactionDate\n'], 'upload.csv', { type: 'text/csv' });

    it('toasts the imported count and opens the new worksheet', () => {
      gateway.import.and.returnValue(of({ worksheetId: 30, transactionCount: 4, message: 'Imported' }));

      facade.import(file, '  October  ');

      expect(gateway.import).toHaveBeenCalledOnceWith(file, 'October');
      expect(notifications.push).toHaveBeenCalledOnceWith({ kind: 'success', message: 'Imported 4 transactions.' });
      expect(router.navigate).toHaveBeenCalledOnceWith(['/worksheet', 30]);
      expect(facade.importing()).toBeFalse();
    });

    it('sends no name when none (or only spaces) is given', () => {
      gateway.import.and.returnValue(of({ worksheetId: 30, transactionCount: 4, message: 'Imported' }));

      facade.import(file, '   ');

      expect(gateway.import).toHaveBeenCalledOnceWith(file, undefined);
    });

    it('a 400 shows every problem inline and opens nothing', () => {
      gateway.import.and.returnValue(
        throwError(() => apiError(400, 'CSV import failed', ['line 2: amount must be >= 0', 'line 3: unknown category'])),
      );

      facade.import(file);

      expect(facade.error()?.details).toEqual(['line 2: amount must be >= 0', 'line 3: unknown category']);
      expect(router.navigate).not.toHaveBeenCalled();
      expect(notifications.push).not.toHaveBeenCalled();
    });
  });

  describe('structural errors', () => {
    it('a 401 sets nothing inline on export, save or import', () => {
      gateway.export.and.returnValue(throwError(() => apiError(401, 'Authentication required')));
      gateway.save.and.returnValue(throwError(() => apiError(401, 'Authentication required')));
      gateway.import.and.returnValue(throwError(() => apiError(401, 'Authentication required')));

      facade.export(12);
      facade.save(12);
      facade.import(new File(['x'], 'upload.csv'));

      expect(facade.error()).toBeNull();
    });

    it('a 429 sets nothing inline on export, save or import', () => {
      gateway.export.and.returnValue(throwError(() => apiError(429, 'Too many requests')));
      gateway.save.and.returnValue(throwError(() => apiError(429, 'Too many requests')));
      gateway.import.and.returnValue(throwError(() => apiError(429, 'Too many requests')));

      facade.export(12);
      expect(facade.error()).toBeNull();
      facade.save(12);
      expect(facade.error()).toBeNull();
      facade.import(new File(['x'], 'upload.csv'));
      expect(facade.error()).toBeNull();
    });
  });
});
