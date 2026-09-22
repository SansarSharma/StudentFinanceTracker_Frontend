/**
 * Features/Transactions/transactions.facade.spec.ts
 *
 * Proves the worksheet detail orchestration against fake gateways. After an add
 * or an edit the list is re-fetched and set exactly as received (the frontend
 * never inserts or sorts rows); `saving` stays true until that re-fetch
 * finishes; a failed write sends no GET and keeps the editor open; a re-fetch
 * failing with a non-structural 4xx says the write was saved; delete removes the
 * row in place with no GET. Rename and refresh show the server's worksheet.
 * `lastChanged` is set only from a successful response (an edit once its
 * re-fetch is in, a rename, a refresh) and cleared by the next load.
 */
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';

import { TransactionsGateway } from '../../Client/Transactions/transactions.gateway';
import { WorksheetsGateway } from '../../Client/Worksheets/worksheets.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { TransactionUpdateRequest } from '../../DataToObject/Transactions/transaction.request';
import { TransactionRespond } from '../../DataToObject/Transactions/transaction.respond';
import { WorksheetRespond } from '../../DataToObject/Worksheets/worksheet.respond';
import { TransactionsFacade } from './transactions.facade';

const WORKSHEET: WorksheetRespond = {
  id: 12,
  userId: 3,
  name: 'September',
  status: 'DRAFT',
  source: 'FRESH',
  createdAt: '2026-09-01T10:00:00',
  updatedAt: '2026-09-01T10:00:00',
};

function tx(id: number, transactionDate: string, amount = 10): TransactionRespond {
  return {
    id,
    worksheetId: 12,
    category: 'FOOD',
    type: 'EXPENSE',
    amount,
    transactionDate,
    description: null,
    createdAt: '2026-09-01T10:00:00',
    updatedAt: '2026-09-01T10:00:00',
  };
}

const FIELDS: TransactionUpdateRequest = {
  category: 'RENT',
  type: 'EXPENSE',
  amount: 600,
  transactionDate: '2026-09-01',
};

function apiError(status: number, message: string): ApiError {
  return new ApiError(message, status, [], null, { message });
}

describe('TransactionsFacade', () => {
  let facade: TransactionsFacade;
  let worksheets: jasmine.SpyObj<WorksheetsGateway>;
  let transactions: jasmine.SpyObj<TransactionsGateway>;

  beforeEach(() => {
    worksheets = jasmine.createSpyObj<WorksheetsGateway>('WorksheetsGateway', ['list', 'get', 'create', 'rename', 'remove']);
    transactions = jasmine.createSpyObj<TransactionsGateway>('TransactionsGateway', [
      'listByWorksheet',
      'get',
      'create',
      'update',
      'remove',
    ]);
    worksheets.get.and.returnValue(of(WORKSHEET));
    transactions.listByWorksheet.and.returnValue(of([tx(1, '2026-09-10'), tx(2, '2026-09-20')]));

    TestBed.configureTestingModule({
      providers: [
        { provide: WorksheetsGateway, useValue: worksheets },
        { provide: TransactionsGateway, useValue: transactions },
      ],
    });
    facade = TestBed.inject(TransactionsFacade);
    facade.load(12);
  });

  it('loads the worksheet and its entries', () => {
    expect(facade.worksheet()).toEqual(WORKSHEET);
    expect(facade.entries().map((t) => t.id)).toEqual([1, 2]);
    expect(transactions.listByWorksheet).toHaveBeenCalledOnceWith(12);
  });

  describe('add', () => {
    it('creates on this worksheet, then re-fetches and sets the list exactly as received', () => {
      transactions.create.and.returnValue(of(tx(3, '2026-09-01')));
      const serverOrder = [tx(3, '2026-09-01'), tx(1, '2026-09-10'), tx(2, '2026-09-20')];
      transactions.listByWorksheet.and.returnValue(of(serverOrder));

      facade.addEntry(FIELDS);

      expect(transactions.create).toHaveBeenCalledOnceWith({ worksheetId: 12, ...FIELDS });
      expect(transactions.listByWorksheet).toHaveBeenCalledTimes(2);
      expect(facade.entries()).toEqual(serverOrder);
      expect(facade.saving()).toBeFalse();
    });

    it('keeps saving true until the re-fetch finishes, and ignores another add meanwhile', () => {
      transactions.create.and.returnValue(of(tx(3, '2026-09-01')));
      const refetch = new Subject<TransactionRespond[]>();
      transactions.listByWorksheet.and.returnValue(refetch);

      facade.addEntry(FIELDS);
      expect(facade.saving()).toBeTrue();
      facade.addEntry(FIELDS);
      expect(transactions.create).toHaveBeenCalledTimes(1);

      refetch.next([tx(3, '2026-09-01'), tx(1, '2026-09-10'), tx(2, '2026-09-20')]);
      refetch.complete();

      expect(facade.saving()).toBeFalse();
      expect(facade.entries().map((t) => t.id)).toEqual([3, 1, 2]);
    });

    it('a failed write sends no GET and leaves the list alone', () => {
      transactions.create.and.returnValue(throwError(() => apiError(400, 'Validation failed')));

      facade.addEntry(FIELDS);

      expect(transactions.listByWorksheet).toHaveBeenCalledTimes(1);
      expect(facade.entries().map((t) => t.id)).toEqual([1, 2]);
      expect(facade.error()?.message).toBe('Validation failed');
      expect(facade.saving()).toBeFalse();
    });

    it('a 429 sets nothing inline and sends no GET, because the interceptor already toasts', () => {
      transactions.create.and.returnValue(throwError(() => apiError(429, 'Too many requests')));

      facade.addEntry(FIELDS);

      expect(facade.error()).toBeNull();
      expect(transactions.listByWorksheet).toHaveBeenCalledTimes(1);
      expect(facade.saving()).toBeFalse();
    });
  });

  describe('edit', () => {
    beforeEach(() => facade.startEdit(2));

    it('sends the full replacement without a worksheetId, re-fetches, sets the list as received and closes the editor', () => {
      transactions.update.and.returnValue(of({ ...tx(2, '2026-09-01'), amount: 600 }));
      const serverOrder = [{ ...tx(2, '2026-09-01'), amount: 600 }, tx(1, '2026-09-10')];
      transactions.listByWorksheet.and.returnValue(of(serverOrder));

      facade.updateEntry(2, FIELDS);

      expect(transactions.update).toHaveBeenCalledOnceWith(2, FIELDS);
      expect(Object.keys(transactions.update.calls.mostRecent().args[1])).not.toContain('worksheetId');
      expect(transactions.listByWorksheet).toHaveBeenCalledTimes(2);
      expect(facade.entries()).toEqual(serverOrder);
      expect(facade.editingId()).toBeNull();
      expect(facade.saving()).toBeFalse();
    });

    it('keeps saving true and the editor open until the re-fetch finishes', () => {
      transactions.update.and.returnValue(of(tx(2, '2026-09-01')));
      const refetch = new Subject<TransactionRespond[]>();
      transactions.listByWorksheet.and.returnValue(refetch);

      facade.updateEntry(2, FIELDS);
      expect(facade.saving()).toBeTrue();
      expect(facade.editingId()).toBe(2);

      refetch.next([tx(2, '2026-09-01'), tx(1, '2026-09-10')]);
      refetch.complete();

      expect(facade.saving()).toBeFalse();
      expect(facade.editingId()).toBeNull();
    });

    it('a failed write sends no GET and keeps the editor open with the error', () => {
      transactions.update.and.returnValue(throwError(() => apiError(400, 'transactionDate: out of range')));

      facade.updateEntry(2, FIELDS);

      expect(transactions.listByWorksheet).toHaveBeenCalledTimes(1);
      expect(facade.editingId()).toBe(2);
      expect(facade.error()?.message).toBe('transactionDate: out of range');
      expect(facade.saving()).toBeFalse();
    });

    it('a re-fetch failing with a non-structural 4xx says the edit was saved and closes the editor', () => {
      transactions.update.and.returnValue(of(tx(2, '2026-09-01')));
      transactions.listByWorksheet.and.returnValue(throwError(() => apiError(404, 'Worksheet not found: 12')));

      facade.updateEntry(2, FIELDS);

      expect(facade.error()?.message).toBe(
        'Saved, but the list could not be refreshed. Reload the page to see the latest entries.',
      );
      expect(facade.editingId()).toBeNull();
      expect(facade.saving()).toBeFalse();
    });

    it('a re-fetch failing with 401 sets nothing inline', () => {
      transactions.update.and.returnValue(of(tx(2, '2026-09-01')));
      transactions.listByWorksheet.and.returnValue(throwError(() => apiError(401, 'Authentication required')));

      facade.updateEntry(2, FIELDS);

      expect(facade.error()).toBeNull();
      expect(facade.saving()).toBeFalse();
    });

    it('cancelEdit closes the editor', () => {
      facade.cancelEdit();

      expect(facade.editingId()).toBeNull();
    });
  });

  describe('delete', () => {
    it('removes the row in place with no GET', () => {
      transactions.remove.and.returnValue(of(undefined));

      facade.removeEntry(1);

      expect(transactions.remove).toHaveBeenCalledOnceWith(1);
      expect(facade.entries().map((t) => t.id)).toEqual([2]);
      expect(transactions.listByWorksheet).toHaveBeenCalledTimes(1);
    });
  });

  describe('worksheet', () => {
    it('rename trims the name and shows the worksheet the server returns', () => {
      worksheets.rename.and.returnValue(of({ ...WORKSHEET, name: 'October' }));
      const onSuccess = jasmine.createSpy('onSuccess');

      facade.renameWorksheet('  October  ', onSuccess);

      expect(worksheets.rename).toHaveBeenCalledOnceWith(12, { name: 'October' });
      expect(facade.worksheet()?.name).toBe('October');
      expect(onSuccess).toHaveBeenCalledTimes(1);
      expect(facade.renaming()).toBeFalse();
    });

    it('a failed rename shows the error and keeps the old worksheet', () => {
      worksheets.rename.and.returnValue(throwError(() => apiError(400, 'name: size must be between 1 and 100')));
      const onSuccess = jasmine.createSpy('onSuccess');

      facade.renameWorksheet('x', onSuccess);

      expect(facade.error()?.message).toBe('name: size must be between 1 and 100');
      expect(facade.worksheet()?.name).toBe('September');
      expect(onSuccess).not.toHaveBeenCalled();
    });

    it('refreshWorksheet shows the status the server now reports', () => {
      worksheets.get.and.returnValue(of({ ...WORKSHEET, status: 'SAVED' }));

      facade.refreshWorksheet();

      expect(facade.worksheet()?.status).toBe('SAVED');
      expect(transactions.listByWorksheet).toHaveBeenCalledTimes(1);
    });
  });

  describe('lastChanged', () => {
    it('is null after a load, so nothing highlights on first render', () => {
      expect(facade.lastChanged()).toBeNull();
    });

    it('names the edited entry from the PUT response, only once the re-fetch is in', () => {
      facade.startEdit(2);
      transactions.update.and.returnValue(of(tx(2, '2026-09-01')));
      const refetch = new Subject<TransactionRespond[]>();
      transactions.listByWorksheet.and.returnValue(refetch);

      facade.updateEntry(2, FIELDS);
      expect(facade.lastChanged()).toBeNull();

      refetch.next([tx(2, '2026-09-01'), tx(1, '2026-09-10')]);
      refetch.complete();
      expect(facade.lastChanged()).toEqual({ target: 'entry', id: 2 });
    });

    it('is untouched by a failed edit, a re-fetch that fails, or an add', () => {
      facade.startEdit(2);
      transactions.update.and.returnValue(throwError(() => apiError(400, 'Validation failed')));
      facade.updateEntry(2, FIELDS);
      expect(facade.lastChanged()).toBeNull();

      transactions.update.and.returnValue(of(tx(2, '2026-09-01')));
      transactions.listByWorksheet.and.returnValue(throwError(() => apiError(404, 'Worksheet not found: 12')));
      facade.updateEntry(2, FIELDS);
      expect(facade.lastChanged()).toBeNull();

      transactions.create.and.returnValue(of(tx(3, '2026-09-01')));
      transactions.listByWorksheet.and.returnValue(of([tx(3, '2026-09-01')]));
      facade.addEntry(FIELDS);
      expect(facade.lastChanged()).toBeNull();
    });

    it('names the worksheet after a rename, and its status after a refresh', () => {
      worksheets.rename.and.returnValue(of({ ...WORKSHEET, name: 'October' }));
      facade.renameWorksheet('October', () => {});
      expect(facade.lastChanged()).toEqual({ target: 'name', id: 12 });

      worksheets.get.and.returnValue(of({ ...WORKSHEET, status: 'SAVED' }));
      facade.refreshWorksheet();
      expect(facade.lastChanged()).toEqual({ target: 'status', id: 12 });
    });

    it('a second refresh gives a new value, so the badge highlights again', () => {
      worksheets.get.and.returnValue(of({ ...WORKSHEET, status: 'SAVED' }));
      facade.refreshWorksheet();
      const first = facade.lastChanged();

      facade.refreshWorksheet();

      expect(facade.lastChanged()).toEqual(first);
      expect(facade.lastChanged()).not.toBe(first);
    });

    it('is untouched by a failed rename and cleared by the next load', () => {
      worksheets.rename.and.returnValue(throwError(() => apiError(400, 'name: size must be between 1 and 100')));
      facade.renameWorksheet('x', () => {});
      expect(facade.lastChanged()).toBeNull();

      worksheets.get.and.returnValue(of({ ...WORKSHEET, status: 'SAVED' }));
      facade.refreshWorksheet();
      facade.load(12);
      expect(facade.lastChanged()).toBeNull();
    });
  });
});
