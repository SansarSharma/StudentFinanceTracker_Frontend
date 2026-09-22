/**
 * Client/Transactions/transactions.http.ts
 *
 * REST adapter for TransactionsGateway. The only place these URLs are built.
 * Bearer token attached by the interceptor; errors normalized to ApiError.
 */
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../../Core/Http/api-base-url.token';
import {
  TransactionCreateRequest,
  TransactionUpdateRequest,
} from '../../DataToObject/Transactions/transaction.request';
import { TransactionRespond } from '../../DataToObject/Transactions/transaction.respond';
import { TransactionsGateway } from './transactions.gateway';

@Injectable()
export class TransactionsHttp extends TransactionsGateway {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  private get base(): string {
    return `${this.baseUrl}/transactions`;
  }

  override listByWorksheet(worksheetId: number): Observable<TransactionRespond[]> {
    const params = new HttpParams().set('worksheetId', worksheetId);
    return this.http.get<TransactionRespond[]>(this.base, { params });
  }

  override get(id: number): Observable<TransactionRespond> {
    return this.http.get<TransactionRespond>(`${this.base}/${id}`);
  }

  override create(body: TransactionCreateRequest): Observable<TransactionRespond> {
    return this.http.post<TransactionRespond>(this.base, body);
  }

  override update(id: number, body: TransactionUpdateRequest): Observable<TransactionRespond> {
    return this.http.put<TransactionRespond>(`${this.base}/${id}`, body);
  }

  override remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}