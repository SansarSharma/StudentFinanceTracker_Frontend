/**
 * Client/Admin/admin-auth.http.ts
 *
 * REST adapter for AdminAuthGateway. The only place /auth/admin/login is built.
 * Tokenless (interceptor excludes /auth/**); errors normalized to ApiError.
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../../Core/Http/api-base-url.token';
import { AuthRequest } from '../../DataToObject/Auth/auth.request';
import { AuthRespond } from '../../DataToObject/Auth/auth.respond';
import { AdminAuthGateway } from './admin-auth.gateway';

@Injectable()
export class AdminAuthHttp extends AdminAuthGateway {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  override login(body: AuthRequest): Observable<AuthRespond> {
    return this.http.post<AuthRespond>(`${this.baseUrl}/auth/admin/login`, body);
  }
}