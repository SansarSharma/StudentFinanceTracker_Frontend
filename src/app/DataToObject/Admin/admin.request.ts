/**
 * DataToObject/Admin/admin.request.ts
 *
 * Request bodies for admin management. Password is 8-72 chars
 * (server-enforced; forms mirror it). The responses are AdminRespond.
 */
export interface AdminCreateRequest {
  username: string;
  password: string;
}

export interface AdminPasswordChangeRequest {
  currentPassword: string;
  newPassword: string;
}