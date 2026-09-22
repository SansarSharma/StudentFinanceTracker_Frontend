/**
 * Client/Worksheets/worksheets.http.ts
 *
 * REST adapter for WorksheetsGateway. The only place these URLs are built. The
 * Bearer token is attached by the interceptor; the owner is derived from it, so
 * no userId appears in any URL or body. Errors are normalized to ApiError.
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../../Core/Http/api-base-url.token';
import { WorksheetRequest } from '../../DataToObject/Worksheets/worksheet.request';
import { WorksheetRespond } from '../../DataToObject/Worksheets/worksheet.respond';
import { WorksheetsGateway } from './worksheets.gateway';

@Injectable()
export class WorksheetsHttp extends WorksheetsGateway {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  private get base(): string {
    return `${this.baseUrl}/worksheets`;
  }

  override list(): Observable<WorksheetRespond[]> {
    return this.http.get<WorksheetRespond[]>(this.base);
  }

  override get(id: number): Observable<WorksheetRespond> {
    return this.http.get<WorksheetRespond>(`${this.base}/${id}`);
  }

  override create(body: WorksheetRequest): Observable<WorksheetRespond> {
    return this.http.post<WorksheetRespond>(this.base, body);
  }

  override rename(id: number, body: WorksheetRequest): Observable<WorksheetRespond> {
    return this.http.put<WorksheetRespond>(`${this.base}/${id}`, body);
  }

  override remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}