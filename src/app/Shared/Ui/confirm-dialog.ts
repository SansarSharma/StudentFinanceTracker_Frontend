/**
 * Shared/Ui/confirm-dialog.ts
 *
 * A presentational yes/no confirmation, shown as a modal over the page. The
 * parent owns the decision: it sets `open` and the question text, and runs its
 * action only when `confirmed` fires. Cancel, Escape and any other way the
 * dialog closes all emit `cancelled`, so the action never runs by accident.
 *
 * Built on the native <dialog> element, which makes the rest of the page inert
 * while it is open. Opening moves focus to Cancel (the safe choice); closing
 * returns focus to whatever had it before. The `danger` variant styles the
 * confirm button as destructive.
 *
 * The dialog and its backdrop fade in, and fade out a little faster on close,
 * with CSS transitions only; a browser that can't keep a closing dialog on
 * screen simply closes it at once.
 */
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  output,
  viewChild,
} from '@angular/core';

let nextId = 0;

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      #dialog
      class="cd"
      [class.cd--danger]="danger()"
      role="alertdialog"
      [attr.aria-labelledby]="messageId"
      (cancel)="onEscape($event)"
      (close)="onClosed()"
    >
      <p class="cd__message" [id]="messageId">{{ message() }}</p>
      <div class="cd__actions">
        <button #cancelButton type="button" class="btn btn--ghost" (click)="cancelled.emit()">
          {{ cancelLabel() }}
        </button>
        <button
          type="button"
          class="btn"
          [class.btn--danger]="danger()"
          [class.btn--primary]="!danger()"
          (click)="confirmed.emit()"
        >
          {{ confirmLabel() }}
        </button>
      </div>
    </dialog>
  `,
  styles: [
    `
      .cd {
        width: min(var(--dialog-w), calc(100vw - 2 * var(--sp-5)));
        max-width: none;
        margin: auto;
        padding: var(--sp-5);
        border: var(--hairline) solid var(--c-border);
        border-top: var(--edge) solid var(--c-blue);
        border-radius: var(--radius-panel);
        background: var(--c-surface-1);
        color: var(--c-text);
        box-shadow: var(--shadow-pop);
        opacity: 0;
        transform: translateY(var(--sp-2)) scale(0.98);
        transition:
          opacity var(--dur-fast) var(--ease-out),
          transform var(--dur-fast) var(--ease-out),
          overlay var(--dur-fast) allow-discrete,
          display var(--dur-fast) allow-discrete;
      }
      .cd--danger { border-top-color: var(--c-danger-solid); }
      .cd[open] { opacity: 1; transform: none; transition-duration: var(--dur-base); }
      .cd::backdrop {
        background: transparent;
        transition:
          background-color var(--dur-fast) var(--ease-out),
          overlay var(--dur-fast) allow-discrete,
          display var(--dur-fast) allow-discrete;
      }
      .cd[open]::backdrop { background: var(--c-scrim); transition-duration: var(--dur-base); }
      @starting-style {
        .cd[open] { opacity: 0; transform: translateY(var(--sp-2)) scale(0.98); }
        .cd[open]::backdrop { background: transparent; }
      }
      .cd__message { margin: 0 0 var(--sp-5); font-size: var(--fs-md); line-height: var(--lh-snug); overflow-wrap: anywhere; }
      .cd__actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--sp-2); }
    `,
  ],
})
export class ConfirmDialogComponent {
  /** Whether the dialog is showing. The parent sets it back to false after either output. */
  readonly open = input(false);
  /** The question, shown as plain text. */
  readonly message = input('');
  readonly confirmLabel = input('Confirm');
  readonly cancelLabel = input('Cancel');
  /** Styles the confirm button as destructive. */
  readonly danger = input(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  readonly messageId = `confirm-dialog-${nextId++}`;

  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly cancelButton = viewChild<ElementRef<HTMLButtonElement>>('cancelButton');

  /** The element that had focus when the dialog opened; focus goes back to it on close. */
  private opener: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const el = this.dialog()?.nativeElement;
      if (!el) return;
      if (this.open() && !el.open) {
        this.opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        el.showModal();
        this.cancelButton()?.nativeElement.focus();
      } else if (!this.open() && el.open) {
        el.close();
      }
    });
  }

  /** Escape: keep the dialog under the parent's control and report a cancel. */
  onEscape(event: Event): void {
    event.preventDefault();
    this.cancelled.emit();
  }

  /**
   * The dialog has closed. If the parent still thinks it is open, the browser
   * closed it on its own (a repeated Escape), which counts as a cancel. Focus
   * then returns to the opener, when it is still on the page.
   */
  onClosed(): void {
    if (this.open()) this.cancelled.emit();
    const opener = this.opener;
    this.opener = null;
    if (opener?.isConnected) opener.focus();
  }
}
