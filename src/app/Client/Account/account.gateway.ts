/**
 * Client/Account/account.gateway.ts
 *
 * Port for the signed-in student's own account. Deletion is immediate and
 * permanent and applies to the account the user token belongs to. A wrong
 * password answers 400 (never 401), so a typo does not sign the user out.
 */
import { Observable } from 'rxjs';
import { DeleteAccountRequest } from '../../DataToObject/Account/delete-account.request';

export abstract class AccountGateway {
  /** POST /account/delete — 204 on success; 400 wrong password; 429 rate limit; 503 not completed. */
  abstract deleteAccount(body: DeleteAccountRequest): Observable<void>;
}
