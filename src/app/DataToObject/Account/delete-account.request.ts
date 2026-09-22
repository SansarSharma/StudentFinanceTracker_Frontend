/**
 * DataToObject/Account/delete-account.request.ts
 *
 * Request body for POST /account/delete. It carries only the current password
 * as confirmation: the account being deleted is the one the user token belongs
 * to, so no user id is ever sent. Password is at most 72 characters.
 */
export interface DeleteAccountRequest {
  password: string;
}
