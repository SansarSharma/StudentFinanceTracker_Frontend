/**
 * Shared/Ui/flash.ts
 *
 * A one-time highlight for something the server has just changed. Bind it to a
 * token that a facade sets from a successful response (`[appFlash]="token"`):
 * whenever the token becomes a new non-null value, the host gets the global
 * `flash` class, whose CSS animation fades a brief wash out; the class is
 * removed once that animation ends, so the next change can play it again. An
 * element created while its token is already set (a row that was just swapped
 * back in after editing) plays it on arrival. A null token does nothing, so
 * nothing highlights when a page first loads.
 *
 * Display only: the token is never read or compared beyond "is it new".
 */
import { Directive, ElementRef, effect, inject, input } from '@angular/core';

@Directive({
  selector: '[appFlash]',
  standalone: true,
  host: { '(animationend)': 'onAnimationEnd($event)' },
})
export class FlashDirective {
  /** The latest change token for this element, or null when it has none. */
  readonly appFlash = input<unknown>(null);

  private readonly el: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;

  constructor() {
    effect(() => {
      if (this.appFlash() != null) this.play();
    });
  }

  /** Restart the animation: drop the class, let the browser notice, add it back. */
  private play(): void {
    this.el.classList.remove('flash');
    void this.el.offsetWidth;
    this.el.classList.add('flash');
  }

  onAnimationEnd(event: AnimationEvent): void {
    if (event.target === this.el) this.el.classList.remove('flash');
  }
}
