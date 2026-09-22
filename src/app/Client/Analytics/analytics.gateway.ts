/**
 * Client/Analytics/analytics.gateway.ts
 *
 * Port for GET /analytics. Ownership is verified behind the scenes from
 * the token — 404 if the worksheet isn't yours. No userId is sent; worksheetId
 * is the only scoping param.
 */
import { Observable } from 'rxjs';
import { GroupBy } from '../../Enums/enums';
import { AnalyticsRespond } from '../../DataToObject/Analytics/analytics.respond';

export abstract class AnalyticsGateway {
  /** GET /analytics?worksheetId=&groupBy= — totals + period breakdown. */
  abstract get(worksheetId: number, groupBy: GroupBy): Observable<AnalyticsRespond>;
}