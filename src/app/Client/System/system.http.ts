/**
 * Client/System/system.http.ts
 *
 * REST adapter for SystemGateway. The only place the /actuator/health URL is
 * built. The auth interceptor sends this exact call with no token, and the
 * error interceptor rethrows its failures as ApiError without acting on them.
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../../Core/Http/api-base-url.token';
import { HealthRespond } from '../../DataToObject/System/health.respond';
import { SystemGateway } from './system.gateway';

@Injectable()
export class SystemHttp extends SystemGateway {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  override health(): Observable<HealthRespond> {
    return this.http.get<HealthRespond>(`${this.baseUrl}/actuator/health`);
  }
}
