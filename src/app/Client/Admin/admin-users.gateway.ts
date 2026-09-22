/**
 * Client/Admin/admin-users.gateway.ts
 *
 * Port for admin user moderation. Requires an admin token (attached by the
 * interceptor for /admin/**). Each moderation action answers with the account
 * in its new state, so callers replace their copy with the response instead of
 * fetching it again. Moderating a deleted account answers 409.
 */
import { Observable } from 'rxjs';
import { AdminUserRespond } from '../../DataToObject/Admin/admin-user.respond';

export abstract class AdminUsersGateway {
  /** GET /admin/users — all accounts, ordered by id. */
  abstract list(): Observable<AdminUserRespond[]>;

  /** GET /admin/users/{id} — one account. */
  abstract get(id: number): Observable<AdminUserRespond>;

  /** POST /admin/users/{id}/suspend — the account, now SUSPENDED. */
  abstract suspend(id: number): Observable<AdminUserRespond>;

  /** POST /admin/users/{id}/ban — the account, now BANNED. */
  abstract ban(id: number): Observable<AdminUserRespond>;

  /** POST /admin/users/{id}/restore — the account, now ACTIVE. */
  abstract restore(id: number): Observable<AdminUserRespond>;
}
