/**
 * Shared/Ui/toast.ts
 *
 * The app-wide toast host. Renders NotificationStore's queue as a stack of
 * transient cards — the error interceptor's non-disruptive channel (chiefly a
 * 429 with its retry countdown). One <app-toast /> lives at the app root so
 * toasts show over any page.
 *
 * It only DISPLAYS what the store holds (backend message / details /
 * retryAfterSeconds). It computes nothing. The one bit of local logic is the
 * live countdown: a single 1s tick drives a per-toast "try again in Ns",
 * derived from retryAfterSeconds captured the first time a toast is seen. An
 * effect keeps those deadlines in step with the queue: it seeds one for each
 * new toast that carries a retry window and drops the ones for toasts that are
 * gone.
 *
 * While the pointer is over the stack, or focus is inside it, every toast's
 * dismissal timer is paused, so a message can't vanish mid-read; the countdown
 * keeps showing the real time left. A dismissed toast plays a short exit before
 * the store removes it, and can't be clicked or focused during it.
 */
import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { NotificationStore, Toast } from '../../Core/State/notification.store';

@Component({
  selector: 'app-toast',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="toast-stack"
      aria-live="polite"
      aria-atomic="false"
      (mouseenter)="setHovered(true)"
      (mouseleave)="setHovered(false)"
      (focusin)="setFocused(true)"
      (focusout)="onFocusOut($event)"
    >
      @for (t of toasts(); track t.id) {
        <div
          class="toast"
          [class]="'toast--' + t.kind"
          [class.toast--leaving]="t.leaving"
          [attr.inert]="t.leaving ? '' : null"
        >
          <div class="toast__body">
            <p class="toast__message">{{ t.message }}</p>

            @if (t.details?.length) {
              <ul class="toast__details">
                @for (d of t.details; track d) {
                  <li>{{ d }}</li>
                }
              </ul>
            }

            @if (remainingSeconds(t); as secs) {
              <p class="toast__retry">Try again in {{ secs }}s</p>
            } @else if (t.retryAfterSeconds != null) {
              <p class="toast__retry">You can try again now.</p>
            }
          </div>

          <button
            type="button"
            class="toast__close"
            aria-label="Dismiss"
            (click)="dismiss(t.id)"
          >
            ✕
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .toast-stack {
        position: fixed;
        right: var(--sp-4);
        bottom: var(--sp-4);
        display: flex;
        flex-direction: column;
        gap: var(--sp-2);
        z-index: 1000;
        width: min(var(--toast-w), calc(100vw - 2 * var(--sp-4)));
      }
      .toast {
        display: flex;
        align-items: flex-start;
        gap: var(--sp-2);
        padding: var(--sp-3) var(--sp-2) var(--sp-3) var(--sp-4);
        border: var(--hairline) solid var(--c-border);
        border-left: var(--edge) solid var(--c-neutral);
        border-radius: var(--radius-control);
        background: var(--c-surface-2);
        color: var(--c-text);
        box-shadow: var(--shadow-pop);
        animation: toast-in var(--dur-base) var(--ease-out);
      }
      .toast--leaving { pointer-events: none; animation: toast-out var(--dur-fast) var(--ease-out) forwards; }
      .toast--error { border-left-color: var(--c-danger); }
      .toast--success { border-left-color: var(--c-blue); }
      .toast--info { border-left-color: var(--c-neutral); }
      .toast__body { flex: 1; min-width: 0; padding-top: var(--sp-1); }
      .toast__message { margin: 0; font-size: var(--fs-sm); font-weight: var(--fw-medium); line-height: var(--lh-snug); overflow-wrap: anywhere; }
      .toast__details {
        margin: var(--sp-2) 0 0;
        padding-left: var(--sp-5);
        color: var(--c-text-2);
        font-size: var(--fs-xs);
      }
      .toast__retry {
        margin: var(--sp-2) 0 0;
        font-family: var(--font-display);
        font-size: var(--fs-sm);
        font-variant-numeric: tabular-nums;
        font-weight: var(--fw-semibold);
      }
      .toast__close {
        flex: none;
        display: grid;
        place-items: center;
        width: var(--control-h-sm);
        height: var(--control-h-sm);
        padding: 0;
        border: 0;
        border-radius: var(--radius-control);
        background: transparent;
        color: var(--c-text-3);
        font-size: var(--fs-sm);
        line-height: 1;
        transition:
          background-color var(--dur-fast) var(--ease-out),
          color var(--dur-fast) var(--ease-out),
          transform var(--dur-fast) var(--ease-out);
      }
      @media (hover: hover) {
        .toast__close:hover { background: var(--c-surface-3); color: var(--c-text); }
      }
      @media (prefers-reduced-motion: no-preference) {
        .toast__close:active { transform: scale(var(--press-scale)); }
      }
      @media (pointer: coarse) {
        .toast__close { width: var(--control-h); height: var(--control-h); }
      }
      @keyframes toast-in {
        from { opacity: 0; transform: translateY(var(--sp-2)); }
        to { opacity: 1; transform: none; }
      }
      @keyframes toast-out {
        to { opacity: 0; transform: translateY(var(--sp-1)); }
      }
    `,
  ],
})
export class ToastComponent {
  private readonly store = inject(NotificationStore);

  /** Read-only queue the template iterates. */
  readonly toasts = this.store.toasts;

  /** 1s wall clock that drives every countdown; one interval for the host. */
  private readonly nowMs = signal(Date.now());

  /** First-seen retry deadlines, keyed by toast id (ms epoch). */
  private readonly retryEndsAt = new Map<number, number>();

  /** Whether the pointer is over the stack, and whether focus is inside it. */
  private hovered = false;
  private focused = false;

  constructor() {
    effect(() => {
      const current = this.toasts();
      const liveIds = new Set(current.map((t) => t.id));
      for (const t of current) {
        if (t.retryAfterSeconds != null && !this.retryEndsAt.has(t.id)) {
          this.retryEndsAt.set(t.id, Date.now() + t.retryAfterSeconds * 1000);
        }
      }
      for (const id of [...this.retryEndsAt.keys()]) {
        if (!liveIds.has(id)) this.retryEndsAt.delete(id);
      }
      if (current.length === 0 && (this.hovered || this.focused)) {
        this.hovered = false;
        this.focused = false;
        this.store.resume();
      }
    });

    const tick = setInterval(() => this.nowMs.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(tick));
  }

  /** Whole seconds left on a toast's retry window, or null if it has none / is done. */
  remainingSeconds(t: Toast): number | null {
    const end = this.retryEndsAt.get(t.id);
    if (end === undefined) return null;
    const remaining = Math.ceil((end - this.nowMs()) / 1000);
    return remaining > 0 ? remaining : null;
  }

  /**
   * Dismiss a toast and forget its countdown. Its close button had focus and is
   * about to go, so focus no longer holds the stack paused.
   */
  dismiss(id: number): void {
    this.store.dismiss(id);
    this.retryEndsAt.delete(id);
    this.setFocused(false);
  }

  setHovered(hovered: boolean): void {
    this.hovered = hovered;
    this.syncPause();
  }

  setFocused(focused: boolean): void {
    this.focused = focused;
    this.syncPause();
  }

  /** Focus moving between toasts keeps the stack paused; leaving the stack resumes. */
  onFocusOut(event: FocusEvent): void {
    const stack = event.currentTarget as HTMLElement;
    const next = event.relatedTarget as Node | null;
    this.setFocused(next !== null && stack.contains(next));
  }

  private syncPause(): void {
    if (this.hovered || this.focused) this.store.pause();
    else this.store.resume();
  }
}
