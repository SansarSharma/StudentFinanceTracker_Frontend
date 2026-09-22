/**
 * Client/Admin/admin-auth.gateway.ts
 *
 * Port for admin login. Reuses the Auth request/respond shapes —
 * body is { username, password }, response is { token, tokenType } (an admin-
 * scoped token). Public endpoint: goes out tokenless.
 */
import { Observable } from 'rxjs';
import { AuthRequest } from '../../DataToObject/Auth/auth.request';
import { AuthRespond } from '../../DataToObject/Auth/auth.respond';

export abstract class AdminAuthGateway {
  /** POST /auth/admin/login — admin-scoped token, or 401 (wrong creds). */
  abstract login(body: AuthRequest): Observable<AuthRespond>;
}