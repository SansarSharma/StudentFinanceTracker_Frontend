/**
 * Client/Auth/auth.http.ts
 *
 * REST adapter for AuthGateway. The only place these two URLs are built. No
 * token is attached (interceptor excludes /auth/**); errors are normalized to
 * ApiError by the error interceptor before they reach the facade.
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../../Core/Http/api-base-url.token';
import { AuthRequest } from '../../DataToObject/Auth/auth.request';
import { AuthRespond } from '../../DataToObject/Auth/auth.respond';
import { AuthGateway } from './auth.gateway';

@Injectable()
export class AuthHttp extends AuthGateway {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  override register(body: AuthRequest): Observable<AuthRespond> {
    return this.http.post<AuthRespond>(`${this.baseUrl}/auth/register`, body);
  }

  override login(body: AuthRequest): Observable<AuthRespond> {
    return this.http.post<AuthRespond>(`${this.baseUrl}/auth/login`, body);
  }
}