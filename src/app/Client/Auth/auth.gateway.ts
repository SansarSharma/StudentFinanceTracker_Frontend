/**
 * Client/Auth/auth.gateway.ts
 *
 * Port for the public auth endpoints. The AuthFacade depends on this abstract
 * class; app.config binds it to the AuthHttp REST adapter. Both calls go out
 * TOKENLESS (the auth interceptor skips /auth/**).
 */
import { Observable } from 'rxjs';
import { AuthRequest } from '../../DataToObject/Auth/auth.request';
import { AuthRespond } from '../../DataToObject/Auth/auth.respond';

export abstract class AuthGateway {
  /** POST /auth/register — creates the account and returns a token (auto-login). */
  abstract register(body: AuthRequest): Observable<AuthRespond>;

  /** POST /auth/login — returns a token, or errors (401 wrong creds / 403 banned). */
  abstract login(body: AuthRequest): Observable<AuthRespond>;
}