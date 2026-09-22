/**
 * DataToObject/Auth/auth.request.ts
 *
 * Request body for both POST /auth/register and POST /auth/login — identical
 * shape. Backend rules (register: username ^[a-z0-9_]{3,30}$ after trim +
 * lowercase, password 8-72, a taken username -> 400; login: username at most 50
 * characters) are enforced server-side; the register form mirrors them
 * client-side as a courtesy, but this type is the wire contract only.
 */
export interface AuthRequest {
  username: string;
  password: string;
}