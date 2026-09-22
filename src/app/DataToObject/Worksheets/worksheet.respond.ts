/**
 * DataToObject/Worksheets/worksheet.respond.ts
 *
 * A worksheet as returned by the backend. createdAt / updatedAt are ISO
 * date-times without a zone. `source` is set by the backend.
 *
 * `userId` is INCLUDED to match the wire shape exactly (the backend reuses one
 * response record for its internal ownership checks), but the
 * frontend NEVER reads or surfaces it: identity is the token, and you only ever
 * receive your own worksheets, so it carries no display meaning here. Typed for
 * fidelity; ignored in use.
 */
import { WorksheetSource, WorksheetStatus } from '../../Enums/enums';

export interface WorksheetRespond {
  id: number;
  /** Present on the wire; intentionally never read or displayed. */
  userId: number;
  name: string;
  status: WorksheetStatus;
  source: WorksheetSource;
  createdAt: string;
  updatedAt: string;
}