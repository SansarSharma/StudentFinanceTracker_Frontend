/**
 * Shared/Ui/flash.spec.ts
 *
 * Proves the change highlight: nothing flashes while the token is null (first
 * load), a new token adds the `flash` class, the class goes when its animation
 * ends so the next token plays it again, and an element created with a token
 * already set flashes on arrival.
 */
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FlashDirective } from './flash';

@Component({
  standalone: true,
  imports: [FlashDirective],
  template: `
    @if (shown()) {
      <span class="target" [appFlash]="token()">Saved</span>
    }
  `,
})
class HostComponent {
  readonly token = signal<object | null>(null);
  readonly shown = signal(true);
}

describe('FlashDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  function target(): HTMLElement {
    return fixture.nativeElement.querySelector('.target') as HTMLElement;
  }

  function endAnimation(): void {
    target().dispatchEvent(new Event('animationend'));
  }

  it('does nothing while the token is null, as on first load', () => {
    expect(target().classList).not.toContain('flash');
  });

  it('a new token flashes, and the class goes when the animation ends', () => {
    host.token.set({ id: 1 });
    fixture.detectChanges();
    expect(target().classList).toContain('flash');

    endAnimation();
    expect(target().classList).not.toContain('flash');
  });

  it('each new token plays the highlight again', () => {
    host.token.set({ id: 1 });
    fixture.detectChanges();
    endAnimation();

    host.token.set({ id: 1 });
    fixture.detectChanges();
    expect(target().classList).toContain('flash');
  });

  it('an animation ending on a child leaves the highlight alone', () => {
    host.token.set({ id: 1 });
    fixture.detectChanges();
    const child = document.createElement('i');
    target().appendChild(child);

    child.dispatchEvent(new Event('animationend', { bubbles: true }));

    expect(target().classList).toContain('flash');
  });

  it('an element created while its token is set flashes on arrival', () => {
    host.shown.set(false);
    fixture.detectChanges();
    host.token.set({ id: 2 });
    host.shown.set(true);
    fixture.detectChanges();

    expect(target().classList).toContain('flash');
  });
});
