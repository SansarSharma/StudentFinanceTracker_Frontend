/**
 * Client/Account/account.http.ts
 *
 * REST adapter for AccountGateway. The only place the /account/delete URL is
 * built. The path is not under /auth, so the auth interceptor attaches the user
 * token; errors are normalized to ApiError.
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../../Core/Http/api-base-url.token';
import { DeleteAccountRequest } from '../../DataToObject/Account/delete-account.request';
import { AccountGateway } from './account.gateway';

@Injectable()
export class AccountHttp extends AccountGateway {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  override deleteAccount(body: DeleteAccountRequest): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/account/delete`, body);
  }
}
