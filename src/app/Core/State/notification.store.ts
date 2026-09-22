/**
 * Core/State/notification.store.ts
 *
 * App-wide queue of transient "toast" notifications. The error interceptor is
 * the main writer: when a failure should be surfaced non-disruptively (per the
 * error-dispatch rules — e.g. a 429 with its retry countdown), it pushes a
 * toast here, and a single <app-toast> host at the app root renders the queue.
 *
 * Why a store, not direct DOM: the interceptor has no view, and toasts must show
 * regardless of the active page. A root-level signal is where both meet.
 *
 * Design rules:
 *   - Defensive exposure: callers get a read-only signal; the queue mutates only
 *     via push/dismiss/clear, never by outside reference.
 *   - Each toast self-dismisses after a TTL (unless ttlMs is 0) so the queue
 *     stays bounded; it can also be dismissed early by id. A toast carrying a
 *     retry window lives at least until that window ends, so its countdown is
 *     never cut short.
 *   - The host can pause every dismissal timer (while a toast is hovered or
 *     focused) and resume them later; each timer keeps the time it had left.
 *   - Dismissing first marks a toast as `leaving` and removes it a moment
 *     later, so the host can play its exit. clear() removes everything at once.
 *   - Renders MESSAGES the backend already produced (message / details /
 *     retryAfterSeconds). Computes nothing; invents no copy beyond fallbacks.
 */
import { Injectable, signal } from '@angular/core';

/** Kind of toast — drives styling only. */
export type ToastKind = 'error' | 'info' | 'success';

/** A single transient notification. */
export interface Toast {
  /** Assigned by the store. */
  readonly id: number;
  readonly kind: ToastKind;
  /** Usually the backend's `message`. */
  readonly message: string;
  /** Usually the backend's `details`. */
  readonly details?: string[];
  /** Shown as a countdown on a 429. */
  readonly retryAfterSeconds?: number;
  /** Set by the store once the toast is dismissed, during its short exit. */
  readonly leaving?: boolean;
}

/** What a caller supplies when pushing — the store adds the id. */
export type ToastInput = Omit<Toast, 'id' | 'leaving'> & { ttlMs?: number };

/** Default lifetime before auto-dismiss. */
const DEFAULT_TTL_MS = 6000;

/** How long a dismissed toast stays in the queue so its exit can play. */
export const TOAST_LEAVE_MS = 160;

/** A pending auto-dismiss: the time it has left and, while running, its timer. */
interface DismissTimer {
  remainingMs: number;
  startedAt: number;
  handle: ReturnType<typeof setTimeout> | null;
}

@Injectable({ providedIn: 'root' })
export class NotificationStore {
  /** Monotonic id source so every toast is uniquely addressable. */
  private nextId = 1;

  /** Internal writable queue — mutated only via push/dismiss/clear. */
  private readonly _toasts = signal<Toast[]>([]);

  /** Live queue (read-only) that the <app-toast> host renders. */
  readonly toasts = this._toasts.asReadonly();

  /** Auto-dismiss timers, keyed by toast id. */
  private readonly timers = new Map<number, DismissTimer>();

  /** True while the host holds every dismissal timer. */
  private paused = false;

  /**
   * Add a toast and return its id. Auto-dismisses after `ttlMs` (default 6s),
   * or after its retry window if that is longer; pass ttlMs: 0 to make it
   * sticky (caller dismisses). The queue is replaced with a new array, never
   * mutated in place, so the signal emits.
   */
  push(input: ToastInput): number {
    const id = this.nextId++;
    const { ttlMs = DEFAULT_TTL_MS, ...rest } = input;
    const toast: Toast = { id, ...rest };

    this._toasts.update((current) => [...current, toast]);

    if (ttlMs > 0) {
      const retryMs = (rest.retryAfterSeconds ?? 0) * 1000;
      this.timers.set(id, { remainingMs: Math.max(ttlMs, retryMs), startedAt: 0, handle: null });
      if (!this.paused) this.startTimer(id);
    }
    return id;
  }

  /**
   * Dismiss a toast by id (early or TTL): it is marked `leaving`, then removed
   * once its exit has had time to play. No-op if it is gone or already leaving.
   */
  dismiss(id: number): void {
    this.dropTimer(id);
    const toast = this._toasts().find((t) => t.id === id);
    if (!toast || toast.leaving) return;

    this._toasts.update((current) => current.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    setTimeout(() => this._toasts.update((current) => current.filter((t) => t.id !== id)), TOAST_LEAVE_MS);
  }

  /** Clear the whole queue at once, with no exit (e.g. on logout). */
  clear(): void {
    for (const id of [...this.timers.keys()]) this.dropTimer(id);
    this._toasts.set([]);
  }

  /** Hold every dismissal timer, keeping the time each has left. No-op if already paused. */
  pause(): void {
    if (this.paused) return;
    this.paused = true;
    const now = Date.now();
    for (const timer of this.timers.values()) {
      if (timer.handle === null) continue;
      clearTimeout(timer.handle);
      timer.handle = null;
      timer.remainingMs = Math.max(0, timer.remainingMs - (now - timer.startedAt));
    }
  }

  /** Restart every held timer with the time it had left. No-op if not paused. */
  resume(): void {
    if (!this.paused) return;
    this.paused = false;
    for (const id of this.timers.keys()) this.startTimer(id);
  }

  private startTimer(id: number): void {
    const timer = this.timers.get(id);
    if (!timer) return;
    timer.startedAt = Date.now();
    timer.handle = setTimeout(() => this.dismiss(id), timer.remainingMs);
  }

  private dropTimer(id: number): void {
    const timer = this.timers.get(id);
    if (timer?.handle != null) clearTimeout(timer.handle);
    this.timers.delete(id);
  }
}
