/**
 * Core/State/admin-auth.store.ts
 *
 * The ADMIN session — a separate token from the user session. Admin and
 * user tokens are independent: a user token can't reach /admin/** (403) and the
 * admin token is used only there. Mirrored to localStorage under its own key so
 * an admin refresh persists. There's no /admin/me, so this holds just the token.
 *
 * Storage is best-effort: if localStorage throws (private browsing, disabled
 * storage), the in-memory token is what counts, so storage errors are ignored.
 */
import { Injectable, computed, signal } from '@angular/core';

const ADMIN_TOKEN_KEY = 'sft.admin.token';

function readPersistedToken(): string | null {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AdminAuthStore {
  private readonly _token = signal<string | null>(readPersistedToken());

  readonly token = this._token.asReadonly();
  readonly isAuthenticated = computed<boolean>(() => this._token() !== null);

  setToken(token: string): void {
    this._token.set(token);
    try {
      localStorage.setItem(ADMIN_TOKEN_KEY, token);
    } catch {}
  }

  clear(): void {
    this._token.set(null);
    try {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
    } catch {}
  }
}