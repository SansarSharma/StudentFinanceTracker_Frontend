/**
 * DataToObject/Admin/admin-activity.respond.ts
 *
 * Response of GET /admin/activity (the backend's ActivityView): live request
 * counters for the public API. Endpoints are keyed by path pattern (no ids),
 * status classes by "2xx" / "4xx" / ..., and recentErrors is newest first with
 * an ISO-8601 timestamp. The counters live in backend memory and reset when the
 * backend restarts.
 */

/** One recent failed request. */
export interface AdminRecentError {
  timestamp: string;
  method: string;
  path: string;
  status: number;
}

export interface AdminActivityRespond {
  totalRequests: number;
  byEndpoint: Record<string, number>;
  byStatusClass: Record<string, number>;
  recentErrors: AdminRecentError[];
}
