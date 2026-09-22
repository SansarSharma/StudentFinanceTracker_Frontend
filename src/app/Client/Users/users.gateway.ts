/**
 * Client/Users/users.gateway.ts
 *
 * Port for the current user. The backend exposes exactly ONE user endpoint to
 * the frontend — GET /users/me — which returns the caller's own profile,
 * derived from the token. There is deliberately no create and no lookup-by-id
 * here: registration is /auth/register, and the backend has no public user
 * lookup.
 *
 * Identity is the token: we send no id; the backend resolves "me" from the
 * Bearer header the auth interceptor attached.
 */
import { Observable } from 'rxjs';
import { UserRespond } from '../../DataToObject/Users/user.respond';

export abstract class UsersGateway {
  /** GET /users/me — the current user's profile (id, username, accountState, createdAt). */
  abstract me(): Observable<UserRespond>;
}