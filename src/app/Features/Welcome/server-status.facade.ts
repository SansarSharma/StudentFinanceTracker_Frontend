/**
 * Features/Welcome/server-status.facade.ts
 *
 * Checks whether the backend server is ready, and keeps checking until it is.
 * Each attempt asks the health endpoint once and stops waiting after
 * REQUEST_TIMEOUT_MS; the next attempt starts RETRY_DELAY_MS after the last one
 * ended. How an attempt ended:
 *   - a 200 with status "UP": the server is ready;
 *   - a 503, or a 200 with any other status: the server is up but its database
 *     isn't answering;
 *   - a timeout, a network error or any other failure: no answer.
 * ServerStatusStore turns those outcomes into the status the pages show, and the
 * attempts stop once it is online or has given up. A one-second clock runs
 * alongside, so the pages can show how long the wait has lasted.
 *
 * start() is safe to call from every page that shows the status: it does
 * nothing while a check is running or once the server is online, and after the
 * store has given up it starts a fresh check (the Retry button).
 */
import { Injectable, OnDestroy, inject } from '@angular/core';
import { Observable, Subscription, catchError, defer, interval, map, of, repeat, takeWhile, tap, timeout } from 'rxjs';

import { SystemGateway } from '../../Client/System/system.gateway';
import { ApiError } from '../../Core/Http/api-error';
import { ServerCheckOutcome, ServerStatusStore } from '../../Core/State/server-status.store';
import { HealthRespond } from '../../DataToObject/System/health.respond';

/** How long one attempt waits for the health endpoint to answer. */
export const REQUEST_TIMEOUT_MS = 15_000;

/** The pause between the end of one attempt and the start of the next. */
export const RETRY_DELAY_MS = 5_000;

const CLOCK_MS = 1_000;

function outcomeOfAnswer(respond: HealthRespond | null): ServerCheckOutcome {
  return respond?.status === 'UP' ? 'up' : 'down';
}

function outcomeOfFailure(error: unknown): ServerCheckOutcome {
  return error instanceof ApiError && error.status === 503 ? 'down' : 'no-answer';
}

@Injectable({ providedIn: 'root' })
export class ServerStatusFacade implements OnDestroy {
  private readonly gateway = inject(SystemGateway);
  private readonly store = inject(ServerStatusStore);

  private check: Subscription | null = null;

  readonly status = this.store.status;
  readonly online = this.store.online;
  readonly elapsedSeconds = this.store.elapsedSeconds;

  /** Starts checking, unless a check is already running or the server is online. */
  start(): void {
    if (this.store.online() || (this.check !== null && !this.check.closed)) return;

    this.store.begin();
    const clock = interval(CLOCK_MS).subscribe(() => this.store.tick());
    this.check = this.attempts().subscribe({ complete: () => clock.unsubscribe() });
    this.check.add(clock);
  }

  ngOnDestroy(): void {
    this.check?.unsubscribe();
  }

  private attempts(): Observable<ServerCheckOutcome> {
    return defer(() => this.gateway.health()).pipe(
      timeout(REQUEST_TIMEOUT_MS),
      map(outcomeOfAnswer),
      catchError((error: unknown) => of(outcomeOfFailure(error))),
      tap((outcome) => this.store.record(outcome)),
      repeat({ delay: RETRY_DELAY_MS }),
      takeWhile(() => this.store.polling()),
    );
  }
}
