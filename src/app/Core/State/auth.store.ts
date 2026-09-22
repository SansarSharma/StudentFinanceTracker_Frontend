/**
 * Core/State/auth.store.ts
 *
 * Single source of truth for *who is logged in on this client*: the JWT bearer
 * token and the current user's profile. The auth interceptor reads the token to
 * stamp requests, route guards read `isAuthenticated`, and the profile view
 * reads `identity`.
 *
 * Design rules:
 *   - Identity is the TOKEN. We never store or send a userId; the backend
 *     derives the user from the token. The `identity` profile here (from
 *     GET /users/me) is display data only — its id never goes back on the wire.
 *   - The token is mirrored to localStorage so a refresh keeps the session
 *     (~1h life). The in-memory signal is the working copy; storage is only the
 *     persistence mirror, and every storage access is guarded (it can throw in
 *     private-browsing/disabled-storage — a failure just means "no session").
 *   - Defensive exposure: callers get read-only signals. The session changes
 *     only through setToken / setIdentity / clear — one place, no leaked refs.
 *   - A 401 anywhere → interceptor calls clear() → guards bounce to login. That
 *     one path covers both token-expiry and mid-session ban.
 */
import { Injectable, computed, signal } from '@angular/core';
import { UserRespond } from '../../DataToObject/Users/user.respond';

/** localStorage key under which the bearer token is mirrored for refresh persistence. */
const TOKEN_STORAGE_KEY = 'sft.auth.token';

/** Read any previously-persisted token on startup; never throws. */
function readPersistedToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthStore {
  /** Raw JWT bearer string, or null when logged out. Seeded from localStorage. */
  private readonly _token = signal<string | null>(readPersistedToken());

  /** Current user profile from GET /users/me. Null until fetched. Display-only. */
  private readonly _identity = signal<UserRespond | null>(null);

  /** Current bearer token (read-only). The auth interceptor reads this. */
  readonly token = this._token.asReadonly();

  /** Current profile (read-only). Null until the Users feature loads /users/me. */
  readonly identity = this._identity.asReadonly();

  /** True when a token is present. Route guards gate on this. */
  readonly isAuthenticated = computed<boolean>(() => this._token() !== null);

  /**
   * Record a freshly-issued token (login/register) and mirror it to storage.
   * Persistence is best-effort: if storage throws, the in-memory token still
   * works in this tab.
   */
  setToken(token: string): void {
    this._token.set(token);
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } catch {}
  }

  /** Store the current user's profile (from GET /users/me). Display data only. */
  setIdentity(user: UserRespond): void {
    this._identity.set(user);
  }

  /**
   * Log out: drop token + identity in memory and remove the persisted copy.
   * The single structural response to a 401 (expiry or ban) and to an explicit
   * logout (tokens are stateless, so there is no server call). If storage is
   * unavailable, the in-memory clear is what matters.
   */
  clear(): void {
    this._token.set(null);
    this._identity.set(null);
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {}
  }
}