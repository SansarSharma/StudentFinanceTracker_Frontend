/**
 * DataToObject/Auth/auth.respond.ts
 *
 * Success body for register (201) and login (200): the JWT bearer token.
 * Register auto-logs-in — it returns a token just like login.
 */
export interface AuthRespond {
  token: string;
  /** Always "Bearer". */
  tokenType: string;
}