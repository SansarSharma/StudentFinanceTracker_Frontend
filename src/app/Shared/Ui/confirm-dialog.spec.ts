/**
 * Shared/Ui/confirm-dialog.spec.ts
 *
 * Proves the confirmation dialog decides nothing itself: the action runs only
 * when Confirm is pressed; Cancel and Escape both report a cancel; opening moves
 * focus into the dialog and closing hands it back to the element that opened it.
 */
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConfirmDialogComponent } from './confirm-dialog';

@Component({
  standalone: true,
  imports: [ConfirmDialogComponent],
  template: `
    <button type="button" id="opener" (click)="open.set(true)">Delete</button>
    <app-confirm-dialog
      [open]="open()"
      message="Delete it?"
      confirmLabel="Delete"
      [danger]="true"
      (confirmed)="onConfirmed()"
      (cancelled)="onCancelled()"
    />
  `,
})
class HostComponent {
  readonly open = signal(false);
  confirms = 0;
  cancels = 0;

  onConfirmed(): void {
    this.confirms++;
    this.open.set(false);
  }

  onCancelled(): void {
    this.cancels++;
    this.open.set(false);
  }
}

describe('ConfirmDialogComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.nativeElement.remove();
  });

  function dialog(): HTMLDialogElement {
    return fixture.nativeElement.querySelector('dialog');
  }

  function button(label: string): HTMLButtonElement {
    const found = Array.from(dialog().querySelectorAll('button')).find((b) => b.textContent?.trim() === label);
    if (!found) throw new Error(`no "${label}" button`);
    return found;
  }

  function openFromOpener(): HTMLButtonElement {
    const opener = fixture.nativeElement.querySelector('#opener') as HTMLButtonElement;
    opener.focus();
    opener.click();
    fixture.detectChanges();
    return opener;
  }

  function closed(): Promise<void> {
    return new Promise((resolve) => dialog().addEventListener('close', () => resolve(), { once: true }));
  }

  it('opens as a modal showing the question, with focus on Cancel', () => {
    openFromOpener();

    expect(dialog().open).toBeTrue();
    expect(dialog().textContent).toContain('Delete it?');
    expect(document.activeElement).toBe(button('Cancel'));
  });

  it('Confirm reports a confirm and nothing else', async () => {
    openFromOpener();
    const done = closed();

    button('Delete').click();
    fixture.detectChanges();
    await done;

    expect(host.confirms).toBe(1);
    expect(host.cancels).toBe(0);
    expect(dialog().open).toBeFalse();
  });

  it('Cancel reports a cancel and never a confirm', async () => {
    openFromOpener();
    const done = closed();

    button('Cancel').click();
    fixture.detectChanges();
    await done;

    expect(host.cancels).toBe(1);
    expect(host.confirms).toBe(0);
  });

  it('Escape cancels', async () => {
    openFromOpener();
    const done = closed();

    dialog().dispatchEvent(new Event('cancel', { cancelable: true }));
    fixture.detectChanges();
    await done;

    expect(host.cancels).toBe(1);
    expect(host.confirms).toBe(0);
    expect(dialog().open).toBeFalse();
  });

  it('closing returns focus to the element that opened it', async () => {
    const opener = openFromOpener();
    const done = closed();

    button('Cancel').click();
    fixture.detectChanges();
    await done;

    expect(document.activeElement).toBe(opener);
  });
});
