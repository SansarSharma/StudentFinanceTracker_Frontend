/**
 * Client/Users/users.http.ts
 *
 * REST adapter for UsersGateway. The only place the /users/me URL is built. The
 * request carries the Bearer token automatically (auth interceptor); errors are
 * normalized to ApiError before reaching the facade. No id is ever sent.
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../../Core/Http/api-base-url.token';
import { UserRespond } from '../../DataToObject/Users/user.respond';
import { UsersGateway } from './users.gateway';

@Injectable()
export class UsersHttp extends UsersGateway {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  override me(): Observable<UserRespond> {
    return this.http.get<UserRespond>(`${this.baseUrl}/users/me`);
  }
}