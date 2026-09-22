/**
 * DataToObject/Analytics/analytics.respond.ts
 *
 * Response of GET /analytics?worksheetId=&groupBy=. Every figure is
 * backend-computed — the frontend displays these, never derives them.
 * netBalance = totalGain - totalExpense (net-zero doesn't affect it); the
 * breakdown is period-sorted. Money values may lack trailing zeros (600, 25.5)
 * — MoneyPipe formats; counts are plain integers.
 */
import { Category, GroupBy } from '../../Enums/enums';

/** One period+category row of the breakdown. */
export interface AnalyticsBreakdownRow {
  /** e.g. "2026-09" (MONTH), "2026-W37" (WEEK), "2025-2029" (FIVE_YEARS). */
  period: string;
  category: Category;
  totalGain: number;
  totalExpense: number;
  net: number;
  count: number;
}

export interface AnalyticsRespond {
  worksheetId: number;
  groupBy: GroupBy;
  totalGain: number;
  totalExpense: number;
  totalNetZero: number;
  /** totalGain - totalExpense, computed by the backend. */
  netBalance: number;
  transactionCount: number;
  /** Sorted by period by the backend. */
  breakdown: AnalyticsBreakdownRow[];
}