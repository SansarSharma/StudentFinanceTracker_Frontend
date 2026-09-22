/**
 * Client/Charts/charts.gateway.ts
 *
 * Port for GET /charts. Ownership verified behind the scenes from the
 * token — 404 if not yours. No userId; worksheetId + groupBy only.
 */
import { Observable } from 'rxjs';
import { GroupBy } from '../../Enums/enums';
import { ChartsRespond } from '../../DataToObject/Charts/charts.respond';

export abstract class ChartsGateway {
  /** GET /charts?worksheetId=&groupBy= — the five pre-shaped graph payloads. */
  abstract get(worksheetId: number, groupBy: GroupBy): Observable<ChartsRespond>;
}