/**
 * Client/Csv/csv.http.spec.ts
 *
 * Proves the CSV adapter's export download: the filename comes from the
 * Content-Disposition header (quoted, unquoted or RFC 5987 filename*), and
 * falls back to worksheet-<id>.csv when the header is missing or has no
 * filename. Also proves save sends worksheetId as a query parameter and import
 * sends multipart form data with the optional name.
 */
import { HttpHeaders, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_BASE_URL } from '../../Core/Http/api-base-url.token';
import { CsvHttp } from './csv.http';

const BASE = 'http://api.test';

describe('CsvHttp', () => {
  let adapter: CsvHttp;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_BASE_URL, useValue: BASE }, CsvHttp],
    });
    adapter = TestBed.inject(CsvHttp);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpTesting.verify());

  function exportWith(headers: Record<string, string>): { blob: Blob; filename: string } {
    let result: { blob: Blob; filename: string } | undefined;
    adapter.export(12).subscribe((r) => (result = r));
    const req = httpTesting.expectOne(`${BASE}/csv/export?worksheetId=12`);
    expect(req.request.method).toBe('GET');
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['category,type\n'], { type: 'text/csv' }), { headers: new HttpHeaders(headers) });
    if (!result) throw new Error('export did not emit');
    return result;
  }

  it('takes a quoted filename from Content-Disposition', () => {
    expect(exportWith({ 'Content-Disposition': 'attachment; filename="worksheet-12.csv"' }).filename).toBe(
      'worksheet-12.csv',
    );
  });

  it('takes an unquoted filename from Content-Disposition', () => {
    expect(exportWith({ 'Content-Disposition': 'attachment; filename=september.csv' }).filename).toBe('september.csv');
  });

  it('prefers the RFC 5987 filename* form and decodes it', () => {
    const header = `attachment; filename="fallback.csv"; filename*=UTF-8''r%C3%A9sum%C3%A9.csv`;

    expect(exportWith({ 'Content-Disposition': header }).filename).toBe('résumé.csv');
  });

  it('falls back to worksheet-<id>.csv when the header is missing', () => {
    expect(exportWith({}).filename).toBe('worksheet-12.csv');
  });

  it('falls back to worksheet-<id>.csv when the header has no filename', () => {
    expect(exportWith({ 'Content-Disposition': 'attachment' }).filename).toBe('worksheet-12.csv');
  });

  it('passes the blob through unchanged', async () => {
    const { blob } = exportWith({});

    expect(await blob.text()).toBe('category,type\n');
  });

  it('save posts with worksheetId as a query parameter and no body', () => {
    adapter.save(12).subscribe();

    const req = httpTesting.expectOne(`${BASE}/csv/save?worksheetId=12`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBeNull();
    req.flush({ storedCsvId: 5, worksheetId: 12, filename: 'worksheet-12.csv', status: 'SAVED' });
  });

  it('import posts multipart form data with the file and the optional name', () => {
    const file = new File(['category,type\n'], 'upload.csv', { type: 'text/csv' });

    adapter.import(file, 'October').subscribe();

    const req = httpTesting.expectOne(`${BASE}/csv/import`);
    const form = req.request.body as FormData;
    expect(req.request.method).toBe('POST');
    expect(form.get('file')).toEqual(jasmine.any(File));
    expect(form.get('name')).toBe('October');
    req.flush({ worksheetId: 30, transactionCount: 1, message: 'Imported' });
  });

  it('import leaves the name out when none is given', () => {
    adapter.import(new File(['x'], 'upload.csv')).subscribe();

    const req = httpTesting.expectOne(`${BASE}/csv/import`);
    expect((req.request.body as FormData).has('name')).toBeFalse();
    req.flush({ worksheetId: 30, transactionCount: 1, message: 'Imported' });
  });
});
