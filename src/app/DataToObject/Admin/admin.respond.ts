/**
 * DataToObject/Admin/admin.respond.ts
 *
 * An administrator account as returned by the admin management endpoints (the
 * backend's AdminView): creating an admin, changing your own password, and
 * deleting an admin, which answers with the deleted account. There is no admin
 * list endpoint, so `adminId` from a create response is how an admin can be
 * deleted later.
 */
export interface AdminRespond {
  adminId: number;
  username: string;
  createdAt: string;
}
