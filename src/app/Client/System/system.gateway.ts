/**
 * Client/System/system.gateway.ts
 *
 * Port for the server's own status. The health check is public, so it carries
 * no token, and its failures go back to the caller untouched (no logout, toast
 * or error page), because the welcome page asks it again and again while the
 * server wakes up.
 */
import { Observable } from 'rxjs';
import { HealthRespond } from '../../DataToObject/System/health.respond';

export abstract class SystemGateway {
  /**
   * GET /actuator/health — 200 { status: "UP" } when ready; 503 { status: "DOWN" }
   * when the database is unreachable; no answer at all while the server wakes up.
   */
  abstract health(): Observable<HealthRespond>;
}
