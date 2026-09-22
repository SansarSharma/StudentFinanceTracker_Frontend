/**
 * Client/Csv/csv.gateway.ts
 *
 * Port for the CSV endpoints. All owner-scoped by the token — import
 * creates a worksheet owned by you (no userId in the upload); export/save 404
 * if the worksheet isn't yours.
 */
import { Observable } from 'rxjs';
import { CsvImportRespond, CsvSaveRespond } from '../../DataToObject/Csv/csv.respond';

export abstract class CsvGateway {
  /** POST /csv/import — multipart upload → new worksheet. */
  abstract import(file: File, name?: string): Observable<CsvImportRespond>;

  /** GET /csv/export — the worksheet as a downloadable CSV (blob + filename). */
  abstract export(worksheetId: number): Observable<{ blob: Blob; filename: string }>;

  /** POST /csv/save — snapshot the current session. */
  abstract save(worksheetId: number): Observable<CsvSaveRespond>;
}