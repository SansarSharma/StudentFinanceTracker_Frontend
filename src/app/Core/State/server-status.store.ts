/**
 * Core/State/server-status.store.ts
 *
 * The last known status of the backend server, shared by the welcome page and
 * the one-line status on the sign-in pages, so moving between them never checks
 * again once the server is online.
 *
 * The backend sleeps when nobody has used it for a while and takes a minute or
 * two to wake, so one check is a series of attempts, and each attempt ends in
 * one outcome:
 *   - 'up'        the server and its database answered: online, checks stop;
 *   - 'down'      the server answered but its database did not: database, and
 *                 checks go on;
 *   - 'no-answer' no reply in time, a network error or any other failure:
 *                 waking, or unreachable once GIVE_UP_AFTER_MS have passed
 *                 since the check began (checks stop until the user retries).
 * While the first attempt is still out, checking turns into waking after
 * WAKING_AFTER_MS, so a slow wake-up is explained early.
 *
 * The store holds state only. ServerStatusFacade runs the attempts and the
 * one-second clock that keeps the elapsed time current.
 */
import { Injectable, computed, signal } from '@angular/core';

/** What the pages show about the server. */
export type ServerStatus = 'checking' | 'waking' | 'online' | 'database' | 'unreachable';

/** How one attempt to reach the server ended. */
export type ServerCheckOutcome = 'up' | 'down' | 'no-answer';

/** How long the first attempt may stay unanswered before the status says the server is waking up. */
export const WAKING_AFTER_MS = 3_000;

/** How long a check keeps trying without any answer before the server counts as unreachable. */
export const GIVE_UP_AFTER_MS = 180_000;

@Injectable({ providedIn: 'root' })
export class ServerStatusStore {
  private readonly _status = signal<ServerStatus>('checking');
  private readonly _startedAt = signal<number>(Date.now());
  private readonly _now = signal<number>(Date.now());

  readonly status = this._status.asReadonly();
  readonly online = computed<boolean>(() => this._status() === 'online');

  /** True while more attempts are due: the server is neither online nor given up on. */
  readonly polling = computed<boolean>(() => {
    const status = this._status();
    return status !== 'online' && status !== 'unreachable';
  });

  /** Whole seconds since the current check began. */
  readonly elapsedSeconds = computed<number>(() => Math.max(0, Math.floor(this.elapsedMs() / 1000)));

  /** Starts a fresh check: back to checking, with the clock at zero. */
  begin(): void {
    const now = Date.now();
    this._startedAt.set(now);
    this._now.set(now);
    this._status.set('checking');
  }

  /** Moves the clock to now; a first attempt unanswered for WAKING_AFTER_MS turns checking into waking. */
  tick(): void {
    this._now.set(Date.now());
    if (this._status() === 'checking' && this.elapsedMs() >= WAKING_AFTER_MS) {
      this._status.set('waking');
    }
  }

  /** Applies how one attempt ended. */
  record(outcome: ServerCheckOutcome): void {
    this._now.set(Date.now());
    switch (outcome) {
      case 'up':
        this._status.set('online');
        return;
      case 'down':
        this._status.set('database');
        return;
      case 'no-answer':
        this._status.set(this.elapsedMs() >= GIVE_UP_AFTER_MS ? 'unreachable' : 'waking');
        return;
    }
  }

  private elapsedMs(): number {
    return this._now() - this._startedAt();
  }
}
