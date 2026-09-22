/**
 * Features/Transactions/transactions.page.spec.ts
 *
 * Proves the worksheet detail page's change highlights and failed-load view,
 * rendered from fake gateways. Nothing is highlighted on first render; saving a
 * snapshot highlights the status badge once the refreshed worksheet arrives, a
 * rename highlights the name, and an edit highlights only the edited row. A
 * failed load shows the error with Retry, which loads again; a 404 shows the
 * not-found view with no Retry.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { CsvGateway } from '../../Client/Csv/csv.gateway';
import { TransactionsGateway } from '../../Client/Transactions/transactions.gateway';
import { WorksheetsGateway } from '../../Client/Worksheets/worksheets.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { NotificationStore } from '../../Core/State/notification.store';
import { TransactionRespond } from '../../DataToObject/Transactions/transaction.respond';
import { WorksheetRespond } from '../../DataToObject/Worksheets/worksheet.respond';
import { TransactionsPage } from './transactions.page';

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

function apiError(status: number, message: string): ApiError {
  return new ApiError(message, status, [], null, { message });
}

describe('TransactionsPage', () => {
  let fixture: ComponentFixture<TransactionsPage>;
  let worksheets: jasmine.SpyObj<WorksheetsGateway>;
  let transactions: jasmine.SpyObj<TransactionsGateway>;
  let csv: jasmine.SpyObj<CsvGateway>;

  beforeEach(() => {
    worksheets = jasmine.createSpyObj<WorksheetsGateway>('WorksheetsGateway', ['list', 'get', 'create', 'rename', 'remove']);
    transactions = jasmine.createSpyObj<TransactionsGateway>('TransactionsGateway', [
      'listByWorksheet',
      'get',
      'create',
      'update',
      'remove',
    ]);
    csv = jasmine.createSpyObj<CsvGateway>('CsvGateway', ['import', 'export', 'save']);
    worksheets.get.and.returnValue(of(WORKSHEET));
    transactions.listByWorksheet.and.returnValue(of([tx(1, '2026-09-10'), tx(2, '2026-09-20')]));

    TestBed.configureTestingModule({
      imports: [TransactionsPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '12' }) } } },
        { provide: WorksheetsGateway, useValue: worksheets },
        { provide: TransactionsGateway, useValue: transactions },
        { provide: CsvGateway, useValue: csv },
        { provide: NotificationStore, useValue: jasmine.createSpyObj<NotificationStore>('NotificationStore', ['push']) },
      ],
    });
  });

  function render(): HTMLElement {
    fixture = TestBed.createComponent(TransactionsPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function rowFor(el: HTMLElement, date: string): HTMLElement {
    const rows = Array.from(el.querySelectorAll('tbody tr')) as HTMLElement[];
    const row = rows.find((r) => r.querySelector('td')?.textContent?.trim() === date);
    if (!row) throw new Error(`no row dated ${date}`);
    return row;
  }

  function retryButton(el: HTMLElement): HTMLButtonElement | undefined {
    return Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Retry');
  }

  it('highlights nothing on first render', () => {
    const el = render();

    expect(el.querySelector('.flash')).toBeNull();
  });

  it('saving a snapshot highlights the badge once the refreshed worksheet arrives', () => {
    const el = render();
    csv.save.and.returnValue(of({ storedCsvId: 1, worksheetId: 12, filename: 'worksheet-12.csv', status: 'SAVED' }));
    worksheets.get.and.returnValue(of({ ...WORKSHEET, status: 'SAVED' }));

    fixture.componentInstance.saveSnapshot(12);
    fixture.detectChanges();

    const badge = el.querySelector('.det__bar .badge') as HTMLElement;
    expect(badge.textContent?.trim()).toBe('Saved');
    expect(badge.classList).toContain('flash');
    expect(el.querySelector('.det__name')?.classList).not.toContain('flash');
  });

  it('a rename highlights the new name', () => {
    const el = render();
    worksheets.rename.and.returnValue(of({ ...WORKSHEET, name: 'October' }));
    const page = fixture.componentInstance;

    page.openRename('September');
    page.renameForm.setValue({ name: 'October' });
    page.saveRename();
    fixture.detectChanges();

    const name = el.querySelector('.det__name') as HTMLElement;
    expect(name.textContent?.trim()).toBe('October');
    expect(name.classList).toContain('flash');
  });

  it('an edit highlights only the edited row', () => {
    const el = render();
    transactions.update.and.returnValue(of(tx(2, '2026-09-20', 600)));
    transactions.listByWorksheet.and.returnValue(of([tx(1, '2026-09-10'), tx(2, '2026-09-20', 600)]));
    const facade = fixture.componentInstance.facade;

    facade.startEdit(2);
    fixture.detectChanges();
    facade.updateEntry(2, { category: 'FOOD', type: 'EXPENSE', amount: 600, transactionDate: '2026-09-20' });
    fixture.detectChanges();

    expect(rowFor(el, '2026-09-20').classList).toContain('flash');
    expect(rowFor(el, '2026-09-10').classList).not.toContain('flash');
  });

  it('a failed load shows the error with Retry, and Retry loads again', () => {
    worksheets.get.and.returnValue(throwError(() => apiError(400, 'Bad request')));
    const el = render();

    expect(el.querySelector('.alert--error')?.textContent).toContain('Bad request');
    expect(el.querySelector('.empty')).toBeNull();

    worksheets.get.and.returnValue(of(WORKSHEET));
    retryButton(el)!.click();
    fixture.detectChanges();

    expect(el.querySelector('.det__name')?.textContent?.trim()).toBe('September');
    expect(retryButton(el)).toBeUndefined();
  });

  it('a 404 shows the not-found view without Retry', () => {
    worksheets.get.and.returnValue(throwError(() => apiError(404, 'Worksheet not found: 12')));
    const el = render();

    expect(el.querySelector('.empty')?.textContent).toContain('Worksheet not found: 12');
    expect(retryButton(el)).toBeUndefined();
  });
});
