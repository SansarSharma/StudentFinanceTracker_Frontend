/**
 * DataToObject/Transactions/transaction.respond.ts
 *
 * A transaction as returned by the backend (create, list, get and update).
 * `description` may be null. amount may arrive without trailing zeros (600,
 * 25.5) — MoneyPipe formats it. createdAt / updatedAt are ISO date-times
 * without a zone.
 */
import { Category, TransactionType } from '../../Enums/enums';

export interface TransactionRespond {
  id: number;
  worksheetId: number;
  category: Category;
  type: TransactionType;
  amount: number;
  /** YYYY-MM-DD. */
  transactionDate: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}
