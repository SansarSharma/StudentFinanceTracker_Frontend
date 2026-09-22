/**
 * Client/Admin/admin-monitoring.gateway.ts
 *
 * Port for admin monitoring: live counters + the audit feed. Admin token.
 */
import { Observable } from 'rxjs';
import { AdminActivityRespond } from '../../DataToObject/Admin/admin-activity.respond';
import { AdminEventRespond } from '../../DataToObject/Admin/admin-event.respond';

export abstract class AdminMonitoringGateway {
  /** GET /admin/activity — live request counters. */
  abstract activity(): Observable<AdminActivityRespond>;

  /** GET /admin/events — the persisted audit feed. */
  abstract events(): Observable<AdminEventRespond[]>;
}