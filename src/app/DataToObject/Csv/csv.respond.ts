/**
 * DataToObject/Csv/csv.respond.ts
 *
 * Response shapes for CSV import and save. (Export isn't JSON — it's a
 * file download, handled as a Blob + filename in the adapter.)
 */
import { WorksheetStatus } from '../../Enums/enums';

/** POST /csv/import success — a new worksheet owned by you. */
export interface CsvImportRespond {
  worksheetId: number;
  transactionCount: number;
  message: string;
}

/** POST /csv/save success — the stored snapshot. */
export interface CsvSaveRespond {
  storedCsvId: number;
  worksheetId: number;
  filename: string;
  /** Always "SAVED". */
  status: WorksheetStatus;
}