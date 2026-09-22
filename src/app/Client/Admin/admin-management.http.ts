/**
 * Client/Admin/admin-management.http.ts
 *
 * REST adapter for AdminManagementGateway. The only place these /admin URLs are
 * built. Admin Bearer attached by the interceptor; errors normalized to ApiError.
 */
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../../Core/Http/api-base-url.token';
import { AdminCreateRequest, AdminPasswordChangeRequest } from '../../DataToObject/Admin/admin.request';
import { AdminRespond } from '../../DataToObject/Admin/admin.respond';
import { AdminManagementGateway } from './admin-management.gateway';

@Injectable()
export class AdminManagementHttp extends AdminManagementGateway {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  override createAdmin(body: AdminCreateRequest): Observable<AdminRespond> {
    return this.http.post<AdminRespond>(`${this.baseUrl}/admin/admins`, body);
  }

  override deleteAdmin(id: number): Observable<AdminRespond> {
    return this.http.delete<AdminRespond>(`${this.baseUrl}/admin/admins/${id}`);
  }

  override changePassword(body: AdminPasswordChangeRequest): Observable<AdminRespond> {
    return this.http.post<AdminRespond>(`${this.baseUrl}/admin/password`, body);
  }
}
