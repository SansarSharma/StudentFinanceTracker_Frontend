/**
 * Client/Admin/admin-monitoring.http.ts
 *
 * REST adapter for AdminMonitoringGateway. The only place these URLs are built.
 * Admin Bearer attached by the interceptor; errors normalized to ApiError.
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../../Core/Http/api-base-url.token';
import { AdminActivityRespond } from '../../DataToObject/Admin/admin-activity.respond';
import { AdminEventRespond } from '../../DataToObject/Admin/admin-event.respond';
import { AdminMonitoringGateway } from './admin-monitoring.gateway';

@Injectable()
export class AdminMonitoringHttp extends AdminMonitoringGateway {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  override activity(): Observable<AdminActivityRespond> {
    return this.http.get<AdminActivityRespond>(`${this.baseUrl}/admin/activity`);
  }

  override events(): Observable<AdminEventRespond[]> {
    return this.http.get<AdminEventRespond[]>(`${this.baseUrl}/admin/events`);
  }
}