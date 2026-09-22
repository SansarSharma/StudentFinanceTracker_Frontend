/**
 * DataToObject/Admin/admin-user.respond.ts
 *
 * A student account as returned by the admin user endpoints (the backend's
 * UserView): the list, a single lookup, and every moderation action, which
 * answers with the account in its new state. Account information only; admins
 * never see financial data.
 *
 * The identifier field is `userId`, not `id`. A DELETED account is final: it
 * stays in the list but can no longer be moderated.
 */
import { AccountState } from '../../Enums/enums';

export interface AdminUserRespond {
  userId: number;
  username: string;
  accountState: AccountState;
  createdAt: string;
}
