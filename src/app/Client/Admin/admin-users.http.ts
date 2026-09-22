/**
 * Client/Admin/admin-users.http.ts
 *
 * REST adapter for AdminUsersGateway. The only place the /admin/users URLs are
 * built. Admin Bearer attached by the interceptor; errors normalized to
 * ApiError. Responses are passed through exactly as the backend sends them.
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../../Core/Http/api-base-url.token';
import { AdminUserRespond } from '../../DataToObject/Admin/admin-user.respond';
import { AdminUsersGateway } from './admin-users.gateway';

@Injectable()
export class AdminUsersHttp extends AdminUsersGateway {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  private get base(): string {
    return `${this.baseUrl}/admin/users`;
  }

  override list(): Observable<AdminUserRespond[]> {
    return this.http.get<AdminUserRespond[]>(this.base);
  }

  override get(id: number): Observable<AdminUserRespond> {
    return this.http.get<AdminUserRespond>(`${this.base}/${id}`);
  }

  override suspend(id: number): Observable<AdminUserRespond> {
    return this.http.post<AdminUserRespond>(`${this.base}/${id}/suspend`, null);
  }

  override ban(id: number): Observable<AdminUserRespond> {
    return this.http.post<AdminUserRespond>(`${this.base}/${id}/ban`, null);
  }

  override restore(id: number): Observable<AdminUserRespond> {
    return this.http.post<AdminUserRespond>(`${this.base}/${id}/restore`, null);
  }
}
