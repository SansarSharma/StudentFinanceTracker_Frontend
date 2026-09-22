/**
 * Client/Charts/charts.http.ts
 *
 * REST adapter for ChartsGateway. The only place the /charts URL is built.
 * Bearer token attached by the interceptor; errors normalized to ApiError.
 */
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../../Core/Http/api-base-url.token';
import { GroupBy } from '../../Enums/enums';
import { ChartsRespond } from '../../DataToObject/Charts/charts.respond';
import { ChartsGateway } from './charts.gateway';

@Injectable()
export class ChartsHttp extends ChartsGateway {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  override get(worksheetId: number, groupBy: GroupBy): Observable<ChartsRespond> {
    const params = new HttpParams().set('worksheetId', worksheetId).set('groupBy', groupBy);
    return this.http.get<ChartsRespond>(`${this.baseUrl}/charts`, { params });
  }
}