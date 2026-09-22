/**
 * Client/Admin/admin-management.gateway.ts
 *
 * Port for admin self/peer management. Requires an admin token. Every call
 * answers with an AdminRespond. There is no admin list endpoint, so there's no
 * list() here — delete takes an id the admin supplies directly.
 */
import { Observable } from 'rxjs';
import { AdminCreateRequest, AdminPasswordChangeRequest } from '../../DataToObject/Admin/admin.request';
import { AdminRespond } from '../../DataToObject/Admin/admin.respond';

export abstract class AdminManagementGateway {
  /** POST /admin/admins — create another admin (201); the new admin. */
  abstract createAdmin(body: AdminCreateRequest): Observable<AdminRespond>;

  /** DELETE /admin/admins/{id} — the deleted admin; 400 self / 404 unknown / 409 last admin. */
  abstract deleteAdmin(id: number): Observable<AdminRespond>;

  /** POST /admin/password — change own password; wrong current → 400 (not 401). */
  abstract changePassword(body: AdminPasswordChangeRequest): Observable<AdminRespond>;
}
