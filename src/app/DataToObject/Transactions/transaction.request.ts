/**
 * DataToObject/Transactions/transaction.request.ts
 *
 * Request bodies for transactions. PUT (full replacement) takes the
 * editable fields with NO worksheetId; POST (create) takes those fields PLUS the
 * owning worksheetId. So the field set is shared, create extends it.
 */
import { Category, TransactionType } from '../../Enums/enums';

/** Editable fields — the PUT /transactions/{id} body, and the add-form payload. */
export interface TransactionUpdateRequest {
  category: Category;
  type: TransactionType;
  /** >= 0, at most 10 integer digits and 2 decimals; direction is `type`. */
  amount: number;
  /** YYYY-MM-DD, between 2000-01-01 and 2100-12-31. */
  transactionDate: string;
  /** At most 255 characters. */
  description?: string;
}

/** POST /transactions body: the editable fields plus the owning worksheet. */
export interface TransactionCreateRequest extends TransactionUpdateRequest {
  worksheetId: number;
}