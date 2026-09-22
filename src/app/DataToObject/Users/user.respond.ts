/** Users — the GET /users/me response: the caller's own profile. The password is never returned. */
import { AccountState } from '../../Enums/enums';

export interface UserRespond {
  id: number;
  username: string;
  accountState: AccountState;
  /** ISO date-time without a zone. */
  createdAt: string;
}
