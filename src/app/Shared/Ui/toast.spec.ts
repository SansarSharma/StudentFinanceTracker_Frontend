/**
 * Shared/Ui/toast.spec.ts
 *
 * Proves the toast host against the real NotificationStore on a fake clock:
 * hovering the stack or focusing inside it holds every toast past its TTL and
 * leaving resumes it, the retry countdown keeps counting the real time while
 * paused, and the close button plays the exit before the toast is removed.
 */
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';

import { NotificationStore, TOAST_LEAVE_MS } from '../../Core/State/notification.store';
import { ToastComponent } from './toast';

describe('ToastComponent', () => {
  let fixture: ComponentFixture<ToastComponent>;
  let store: NotificationStore;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ToastComponent] });
    store = TestBed.inject(NotificationStore);
  });

  function create(): void {
    fixture = TestBed.createComponent(ToastComponent);
    fixture.detectChanges();
  }

  function stack(): HTMLElement {
    return fixture.nativeElement.querySelector('.toast-stack') as HTMLElement;
  }

  function toasts(): HTMLElement[] {
    fixture.detectChanges();
    return Array.from(fixture.nativeElement.querySelectorAll('.toast')) as HTMLElement[];
  }

  it('hovering the stack holds a toast past its TTL, and leaving resumes it', fakeAsync(() => {
    create();
    store.push({ kind: 'info', message: 'Saved.' });
    tick(3000);

    stack().dispatchEvent(new Event('mouseenter'));
    tick(20_000);
    expect(toasts().length).toBe(1);
    expect(toasts()[0].classList).not.toContain('toast--leaving');

    stack().dispatchEvent(new Event('mouseleave'));
    tick(2999);
    expect(toasts()[0].classList).not.toContain('toast--leaving');
    tick(1);
    expect(toasts()[0].classList).toContain('toast--leaving');

    tick(TOAST_LEAVE_MS);
    expect(toasts().length).toBe(0);
    fixture.destroy();
  }));

  it('focus inside the stack holds the toast; focus leaving the stack resumes it', fakeAsync(() => {
    create();
    store.push({ kind: 'info', message: 'Saved.' });
    tick(1000);

    stack().dispatchEvent(new FocusEvent('focusin'));
    tick(20_000);
    expect(toasts().length).toBe(1);

    const close = fixture.nativeElement.querySelector('.toast__close') as HTMLElement;
    stack().dispatchEvent(new FocusEvent('focusout', { relatedTarget: close }));
    tick(20_000);
    expect(toasts()[0].classList).not.toContain('toast--leaving');

    stack().dispatchEvent(new FocusEvent('focusout', { relatedTarget: document.body }));
    tick(5000);
    expect(toasts()[0].classList).toContain('toast--leaving');

    tick(TOAST_LEAVE_MS);
    fixture.destroy();
  }));

  it('the retry countdown keeps counting the real time while the stack is paused', fakeAsync(() => {
    create();
    store.push({ kind: 'error', message: 'Too many requests', retryAfterSeconds: 10 });
    fixture.detectChanges();
    stack().dispatchEvent(new Event('mouseenter'));

    tick(4000);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.toast__retry')?.textContent?.trim()).toBe('Try again in 6s');

    tick(7000);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.toast__retry')?.textContent?.trim()).toBe('You can try again now.');
    expect(toasts().length).toBe(1);

    stack().dispatchEvent(new Event('mouseleave'));
    tick(10_000);
    expect(toasts()[0].classList).toContain('toast--leaving');
    tick(TOAST_LEAVE_MS);
    fixture.destroy();
  }));

  it('the close button plays the exit, then the toast is removed', fakeAsync(() => {
    create();
    store.push({ kind: 'info', message: 'Saved.', ttlMs: 0 });
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.toast__close') as HTMLButtonElement).click();
    const [leaving] = toasts();
    expect(leaving.classList).toContain('toast--leaving');
    expect(leaving.hasAttribute('inert')).toBeTrue();

    tick(TOAST_LEAVE_MS);
    expect(toasts().length).toBe(0);
    fixture.destroy();
  }));
});
