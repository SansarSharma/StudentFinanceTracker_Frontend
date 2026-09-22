/**
 * Features/Worksheets/worksheets.page.spec.ts
 *
 * Proves what the worksheets list shows after a failed load, rendered from a
 * fake WorksheetsGateway: the error with a Retry button and no "No worksheets
 * yet" empty state; Retry loads the list again and shows it. A failed create
 * shows its error without a Retry button. An alert is never rendered without
 * its message: a 429 (toasted elsewhere) shows neither an alert nor the empty
 * state.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { CsvGateway } from '../../Client/Csv/csv.gateway';
import { WorksheetsGateway } from '../../Client/Worksheets/worksheets.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { WorksheetRespond } from '../../DataToObject/Worksheets/worksheet.respond';
import { WorksheetsPage } from './worksheets.page';

const SEPTEMBER: WorksheetRespond = {
  id: 12,
  userId: 3,
  name: 'September',
  status: 'DRAFT',
  source: 'FRESH',
  createdAt: '2026-09-01T10:00:00',
  updatedAt: '2026-09-01T10:00:00',
};

function apiError(status: number, message: string): ApiError {
  return new ApiError(message, status, [], null, { message });
}

describe('WorksheetsPage', () => {
  let fixture: ComponentFixture<WorksheetsPage>;
  let gateway: jasmine.SpyObj<WorksheetsGateway>;

  beforeEach(() => {
    gateway = jasmine.createSpyObj<WorksheetsGateway>('WorksheetsGateway', ['list', 'get', 'create', 'rename', 'remove']);
    TestBed.configureTestingModule({
      imports: [WorksheetsPage],
      providers: [
        provideRouter([]),
        { provide: WorksheetsGateway, useValue: gateway },
        { provide: CsvGateway, useValue: jasmine.createSpyObj<CsvGateway>('CsvGateway', ['import', 'export', 'save']) },
      ],
    });
  });

  function render(): HTMLElement {
    fixture = TestBed.createComponent(WorksheetsPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function retryButton(el: HTMLElement): HTMLButtonElement | undefined {
    return Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Retry');
  }

  it('a failed load shows the error and Retry, and not the empty state', () => {
    gateway.list.and.returnValue(throwError(() => apiError(404, 'Not found')));

    const el = render();

    expect(el.querySelector('.alert--error')?.textContent).toContain('Not found');
    expect(retryButton(el)).toBeDefined();
    expect(el.querySelector('.empty')).toBeNull();
  });

  it('Retry loads the list again and shows it', () => {
    gateway.list.and.returnValue(throwError(() => apiError(404, 'Not found')));
    const el = render();

    gateway.list.and.returnValue(of([SEPTEMBER]));
    retryButton(el)!.click();
    fixture.detectChanges();

    expect(gateway.list).toHaveBeenCalledTimes(2);
    expect(el.querySelector('.ws__name')?.textContent?.trim()).toBe('September');
    expect(el.querySelector('.alert--error')).toBeNull();
    expect(retryButton(el)).toBeUndefined();
  });

  it('an empty list that loaded shows the empty state and no Retry', () => {
    gateway.list.and.returnValue(of([]));

    const el = render();

    expect(el.querySelector('.empty')).not.toBeNull();
    expect(retryButton(el)).toBeUndefined();
  });

  it('a 429 on load shows no message-less alert and no empty state', () => {
    gateway.list.and.returnValue(throwError(() => apiError(429, 'Too many requests')));

    const el = render();

    expect(el.querySelector('.alert')).toBeNull();
    expect(el.querySelector('.empty')).toBeNull();
  });

  it('a failed create shows its error without Retry', () => {
    gateway.list.and.returnValue(of([SEPTEMBER]));
    gateway.create.and.returnValue(throwError(() => apiError(400, 'name: size must be between 1 and 100')));
    const el = render();

    fixture.componentInstance.form.setValue({ name: 'x' });
    fixture.componentInstance.create();
    fixture.detectChanges();

    expect(el.querySelector('.alert--error')?.textContent).toContain('name: size must be between 1 and 100');
    expect(retryButton(el)).toBeUndefined();
    expect(el.querySelector('.ws__name')).not.toBeNull();
  });
});
