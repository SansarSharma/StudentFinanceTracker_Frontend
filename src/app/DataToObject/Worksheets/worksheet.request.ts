/**
 * DataToObject/Worksheets/worksheet.request.ts
 *
 * Request body for POST /worksheets (create) and PUT /worksheets/{id} (rename).
 * Both take just { name }; name 1-100 chars (server-enforced). No userId
 * is ever sent — the owner is derived from the token.
 */
export interface WorksheetRequest {
  name: string;
}