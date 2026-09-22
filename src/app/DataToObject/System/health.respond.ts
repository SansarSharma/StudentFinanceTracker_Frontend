/** System — the GET /actuator/health response: whether the server and its database are ready. */
export interface HealthRespond {
  /** "UP" when the server and its database answer; "DOWN" when the database is unreachable. */
  status: string;
  /** Names of the health groups the server exposes, when it lists them. */
  groups?: string[];
}
