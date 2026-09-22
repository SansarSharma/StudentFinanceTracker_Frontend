/**
 * Client/Analytics/analytics.http.ts
 *
 * REST adapter for AnalyticsGateway. The only place the /analytics URL is built.
 * Bearer token attached by the interceptor; errors normalized to ApiError. No
 * userId — just worksheetId + groupBy.
 */
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../../Core/Http/api-base-url.token';
import { GroupBy } from '../../Enums/enums';
import { AnalyticsRespond } from '../../DataToObject/Analytics/analytics.respond';
import { AnalyticsGateway } from './analytics.gateway';

@Injectable()
export class AnalyticsHttp extends AnalyticsGateway {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  override get(worksheetId: number, groupBy: GroupBy): Observable<AnalyticsRespond> {
    const params = new HttpParams().set('worksheetId', worksheetId).set('groupBy', groupBy);
    return this.http.get<AnalyticsRespond>(`${this.baseUrl}/analytics`, { params });
  }
}