/**
 * Enums/enums.ts
 *
 * Single source of the backend's data vocabularies for the frontend.
 * These strings go on the wire verbatim (requests) and arrive verbatim
 * (responses), so they must match the backend EXACTLY — note MISCELLANEOUS
 * (double-L, double-S) and the underscore in NET_ZERO / CSV_UPLOAD / FIVE_YEARS.
 *
 * Pattern: each vocabulary is a `readonly` const array (iterate it to build
 * dropdowns) paired with a string-literal union type derived from it (compile-
 * time safety on every request/response field). `as const` freezes the arrays,
 * so a consumer cannot mutate the shared vocabulary — no defensive copy needed.
 */

/** Spending/earning category. */
export const CATEGORIES = ['FOOD', 'SCHOOL', 'RENT', 'MISCELLANEOUS'] as const;
export type Category = (typeof CATEGORIES)[number];

/** Direction of a transaction; the amount itself is always non-negative. */
export const TRANSACTION_TYPES = ['EXPENSE', 'GAIN', 'NET_ZERO'] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

/** Worksheet lifecycle state. "SAVED" is a snapshot marker, not a freeze. */
export const WORKSHEET_STATUSES = ['DRAFT', 'SAVED'] as const;
export type WorksheetStatus = (typeof WORKSHEET_STATUSES)[number];

/** How a worksheet was created. Backend-set — the frontend never sends this. */
export const WORKSHEET_SOURCES = ['FRESH', 'LOADED', 'CSV_UPLOAD'] as const;
export type WorksheetSource = (typeof WORKSHEET_SOURCES)[number];

/** Account state. DELETED is final and appears only in admin views. */
export const ACCOUNT_STATES = ['ACTIVE', 'SUSPENDED', 'BANNED', 'DELETED'] as const;
export type AccountState = (typeof ACCOUNT_STATES)[number];

/** Time grouping for /analytics and /charts. */
export const GROUP_BY_OPTIONS = ['DAY', 'WEEK', 'MONTH', 'YEAR', 'FIVE_YEARS', 'DECADE'] as const;
export type GroupBy = (typeof GROUP_BY_OPTIONS)[number];

/** Default grouping when the user hasn't chosen one. The backend also defaults to MONTH. */
export const DEFAULT_GROUP_BY: GroupBy = 'MONTH';