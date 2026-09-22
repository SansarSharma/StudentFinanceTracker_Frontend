/**
 * Client/Transactions/transactions.gateway.ts
 *
 * Port for transactions. Scoped to the current user by the token; a
 * transaction or worksheet that isn't yours reads as 404 (list of a not-yours
 * worksheet returns an empty array). No userId anywhere — worksheetId is
 * the only scoping field, and it's legitimate here.
 */
import { Observable } from 'rxjs';
import {
  TransactionCreateRequest,
  TransactionUpdateRequest,
} from '../../DataToObject/Transactions/transaction.request';
import { TransactionRespond } from '../../DataToObject/Transactions/transaction.respond';

export abstract class TransactionsGateway {
  /** GET /transactions?worksheetId={id} — your rows for that worksheet. */
  abstract listByWorksheet(worksheetId: number): Observable<TransactionRespond[]>;

  /** GET /transactions/{id} — one transaction; 404 if not yours. */
  abstract get(id: number): Observable<TransactionRespond>;

  /** POST /transactions — create on a worksheet. */
  abstract create(body: TransactionCreateRequest): Observable<TransactionRespond>;

  /** PUT /transactions/{id} — full replacement (no worksheetId). */
  abstract update(id: number, body: TransactionUpdateRequest): Observable<TransactionRespond>;

  /** DELETE /transactions/{id}. */
  abstract remove(id: number): Observable<void>;
}