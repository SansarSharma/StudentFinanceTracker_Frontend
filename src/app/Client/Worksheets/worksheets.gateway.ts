/**
 * Client/Worksheets/worksheets.gateway.ts
 *
 * Port for worksheets. All operations are implicitly scoped to the
 * current user by the token — list returns only YOUR worksheets, and a
 * worksheet that isn't yours reads as 404 (indistinguishable from missing, by
 * design). No userId is ever passed.
 */
import { Observable } from 'rxjs';
import { WorksheetRequest } from '../../DataToObject/Worksheets/worksheet.request';
import { WorksheetRespond } from '../../DataToObject/Worksheets/worksheet.respond';

export abstract class WorksheetsGateway {
  /** GET /worksheets — your own worksheets (no ?userId=). */
  abstract list(): Observable<WorksheetRespond[]>;

  /** GET /worksheets/{id} — one worksheet; 404 if missing or not yours. */
  abstract get(id: number): Observable<WorksheetRespond>;

  /** POST /worksheets — create a DRAFT/FRESH worksheet owned by you. */
  abstract create(body: WorksheetRequest): Observable<WorksheetRespond>;

  /** PUT /worksheets/{id} — rename. */
  abstract rename(id: number, body: WorksheetRequest): Observable<WorksheetRespond>;

  /** DELETE /worksheets/{id} — also deletes its transactions. */
  abstract remove(id: number): Observable<void>;
}