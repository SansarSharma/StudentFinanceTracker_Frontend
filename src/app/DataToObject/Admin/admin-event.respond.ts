/**
 * DataToObject/Admin/admin-event.respond.ts
 *
 * One audit-feed event. `line` is a preformatted, HTML-escaped display
 * string — the backend recommends the STRUCTURED fields, so the UI binds
 * those as text and does not render `line` (kept here only for completeness).
 * actorUserId/actorUsername are nullable for SYSTEM events.
 */
export type ActorType = 'USER' | 'ADMIN' | 'SYSTEM';

export interface AdminEventRespond {
  /** Preformatted New York time, e.g. "2026-11-24 5:03 PM EST"; not ISO, so shown verbatim. */
  occurredAt: string;
  /** e.g. ADMIN_CREATED, USER_BANNED, USER_DELETED; unknown types render like any other. */
  eventType: string;
  actorType: ActorType;
  actorUserId: number | null;
  actorUsername: string | null;
  message: string;
  /** Preformatted display string — not rendered (the structured fields are used instead). */
  line: string;
}