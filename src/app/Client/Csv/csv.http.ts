/**
 * Client/Csv/csv.http.ts
 *
 * REST adapter for CsvGateway. The only place the /csv/* URLs are built.
 * - import: multipart/form-data; the browser sets the Content-Type boundary,
 *   so we DON'T set it manually. No userId in the form.
 * - export: responseType 'blob', observe 'response' to read the filename from
 *   Content-Disposition (the backend exposes that header through CORS).
 * - save: POST with worksheetId as a query param, no body.
 * Bearer token attached by the interceptor.
 */
import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { API_BASE_URL } from '../../Core/Http/api-base-url.token';
import { CsvImportRespond, CsvSaveRespond } from '../../DataToObject/Csv/csv.respond';
import { CsvGateway } from './csv.gateway';

@Injectable()
export class CsvHttp extends CsvGateway {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  override import(file: File, name?: string): Observable<CsvImportRespond> {
    const form = new FormData();
    form.append('file', file);
    if (name) form.append('name', name);
    return this.http.post<CsvImportRespond>(`${this.baseUrl}/csv/import`, form);
  }

  override export(worksheetId: number): Observable<{ blob: Blob; filename: string }> {
    const params = new HttpParams().set('worksheetId', worksheetId);
    const fallback = `worksheet-${worksheetId}.csv`;
    return this.http
      .get(`${this.baseUrl}/csv/export`, { params, responseType: 'blob', observe: 'response' })
      .pipe(
        map((resp: HttpResponse<Blob>) => ({
          blob: resp.body as Blob,
          filename: this.filenameFrom(resp.headers.get('Content-Disposition'), fallback),
        })),
      );
  }

  override save(worksheetId: number): Observable<CsvSaveRespond> {
    const params = new HttpParams().set('worksheetId', worksheetId);
    return this.http.post<CsvSaveRespond>(`${this.baseUrl}/csv/save`, null, { params });
  }

  /** Parse the download filename from a Content-Disposition header. */
  private filenameFrom(disposition: string | null, fallback: string): string {
    if (!disposition) return fallback;
    const star = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
    if (star?.[1]) return decodeURIComponent(star[1].trim());
    const plain = /filename="?([^"]+?)"?(?:;|$)/i.exec(disposition);
    if (plain?.[1]) return plain[1].trim();
    return fallback;
  }
}