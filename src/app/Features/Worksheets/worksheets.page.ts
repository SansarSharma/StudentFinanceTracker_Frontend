/**
 * Features/Worksheets/worksheets.page.ts
 *
 * The worksheets list — the app's authenticated landing ('' route). Create a new
 * worksheet, import one from a CSV, open an existing one, or delete one. The
 * student shell above it holds Profile and Log out. Each row shows the
 * backend's own status/source/updatedAt; nothing is computed. Guarded by
 * authGuard. Opening a worksheet = navigating to /worksheet/:id. Deleting asks
 * first in the confirmation dialog and runs only on confirm. If the list fails
 * to load, the error shows with a Retry button in place of the list.
 */
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { WorksheetsFacade } from './worksheets.facade';
import { CsvFacade } from '../Csv/csv.facade';
import { StudentShellComponent } from '../../Shared/Ui/student-shell';
import { ConfirmDialogComponent } from '../../Shared/Ui/confirm-dialog';
import { EnumLabelPipe } from '../../Shared/Pipes/enum-label.pipe';

@Component({
  selector: 'app-worksheets-page',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, EnumLabelPipe, StudentShellComponent, ConfirmDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-student-shell />
    <main class="page ws">
      <header class="page-head">
        <h1 class="page-title">Your worksheets</h1>
      </header>

      <section class="panel ws__compose">
        <form class="ws__create" [formGroup]="form" (ngSubmit)="create()">
          <input
            type="text"
            class="input"
            formControlName="name"
            placeholder="New worksheet name"
            maxlength="100"
            aria-label="New worksheet name"
          />
          <button type="submit" class="btn btn--primary" [disabled]="facade.creating()">
            {{ facade.creating() ? 'Creating…' : 'Create' }}
          </button>
        </form>

        <div class="ws__import">
          <input type="file" class="file" accept=".csv,text/csv" aria-label="CSV file" (change)="onFile($event)" />
          <button
            type="button"
            class="btn btn--secondary btn--sm ws__importbtn"
            (click)="importCsv()"
            [disabled]="!selectedFile() || csv.importing()"
          >
            {{ csv.importing() ? 'Importing…' : 'Import CSV' }}
          </button>
          @if (selectedFile(); as f) { <span class="ws__filename">{{ f.name }}</span> }
        </div>
      </section>

      @if (facade.error(); as err) {
        <div class="alert alert--error ws__alert" [class.alert--action]="facade.loadFailed()" role="alert">
          <div class="alert__body">
            <p>{{ err.message }}</p>
            @if (err.details.length) {
              <ul>@for (d of err.details; track d) { <li>{{ d }}</li> }</ul>
            }
          </div>
          @if (facade.loadFailed()) {
            <button type="button" class="btn btn--secondary btn--sm" (click)="facade.load()">Retry</button>
          }
        </div>
      }

      @if (csv.error(); as cerr) {
        <div class="alert alert--error ws__alert" role="alert">
          <p>{{ cerr.message }}</p>
          @if (cerr.details.length) {
            <ul>@for (d of cerr.details; track d) { <li>{{ d }}</li> }</ul>
          }
        </div>
      }

      @if (facade.loading()) {
        <p class="loading">Loading…</p>
      } @else if (!facade.loadFailed()) {
        @if (facade.worksheets().length === 0) {
          <p class="empty">No worksheets yet. Create your first one above, or import a CSV.</p>
        } @else {
          <ul class="panel ws__list">
            @for (ws of facade.worksheets(); track ws.id) {
              <li class="ws__item ws__item--{{ ws.status }}">
                <button type="button" class="ws__open" (click)="facade.open(ws.id)">
                  <span class="ws__name">{{ ws.name }}</span>
                  <span class="ws__meta">
                    <span class="badge badge--{{ ws.status }}">{{ ws.status | enumLabel }}</span>
                    <span>{{ ws.source | enumLabel }}</span>
                    <span>updated {{ ws.updatedAt | date: 'short' }}</span>
                  </span>
                </button>
                <button
                  type="button"
                  class="icon-btn icon-btn--danger"
                  (click)="confirmRemove(ws.id, ws.name)"
                  aria-label="Delete worksheet"
                >
                  ✕
                </button>
              </li>
            }
          </ul>
        }
      }
    </main>

    <app-confirm-dialog
      [open]="pendingDelete() !== null"
      [message]="pendingDelete()?.message ?? ''"
      confirmLabel="Delete"
      [danger]="true"
      (confirmed)="runPendingDelete()"
      (cancelled)="pendingDelete.set(null)"
    />
  `,
  styles: [
    `
      .ws__compose { display: flex; flex-direction: column; gap: var(--sp-3); padding: var(--sp-4); margin-bottom: var(--sp-5); }
      .ws__create { display: flex; gap: var(--sp-2); }
      .ws__import {
        display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-2) var(--sp-3);
        padding-top: var(--sp-3); border-top: var(--hairline) dashed var(--c-border);
      }
      .ws__importbtn { order: 2; margin-left: auto; }
      .ws__filename { order: 1; min-width: 0; color: var(--c-text-2); font-size: var(--fs-sm); overflow-wrap: anywhere; }
      .ws__alert { margin-bottom: var(--sp-4); }
      .ws__list { list-style: none; margin: 0; padding: 0; overflow: hidden; }
      .ws__item {
        position: relative; display: flex; align-items: center; gap: var(--sp-2);
        padding-right: var(--sp-2); border-top: var(--hairline) solid var(--c-border);
        transition: background-color var(--dur-fast) var(--ease-out), transform var(--dur-fast) var(--ease-out);
      }
      .ws__item:first-child { border-top: 0; }
      @media (prefers-reduced-motion: no-preference) {
        .ws__item:has(> .ws__open:active) { transform: scale(var(--press-scale-row)); }
      }
      @media (hover: hover) {
        .ws__item:hover { background: var(--c-surface-2); }
      }
      .ws__item::before {
        content: ''; position: absolute; left: 0; top: var(--sp-3); bottom: var(--sp-3);
        width: var(--edge); border-radius: 0 var(--radius-stamp) var(--radius-stamp) 0; background: var(--c-neutral);
      }
      .ws__item--SAVED::before { background: var(--c-blue); }
      .ws__item--DRAFT::before { background: var(--c-orange); }
      .ws__open {
        flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--sp-2);
        padding: var(--sp-4) var(--sp-3) var(--sp-4) var(--sp-5);
        border: 0; background: transparent; text-align: left;
      }
      .ws__open:focus-visible { outline-offset: calc(var(--focus-width) * -1); }
      .ws__name {
        font-size: var(--fs-md); font-weight: var(--fw-semibold); line-height: var(--lh-snug);
        overflow-wrap: anywhere; transition: color var(--dur-fast) var(--ease-out);
      }
      @media (hover: hover) {
        .ws__open:hover .ws__name { color: var(--c-blue-ink); }
      }
      .ws__meta { display: flex; flex-wrap: wrap; align-items: center; gap: var(--sp-1) var(--sp-3); color: var(--c-text-3); font-size: var(--fs-sm); }
    `,
  ],
})
export class WorksheetsPage {
  private readonly fb = inject(FormBuilder);
  readonly facade = inject(WorksheetsFacade);
  readonly csv = inject(CsvFacade);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
  });

  readonly selectedFile = signal<File | null>(null);

  /** The deletion waiting for the confirmation dialog, with its question. */
  readonly pendingDelete = signal<{ id: number; message: string } | null>(null);

  constructor() {
    this.facade.load();
    this.csv.clearError();
  }

  create(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.facade.create(this.form.getRawValue().name);
    this.form.reset({ name: '' });
  }

  onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile.set(input.files?.[0] ?? null);
    this.csv.clearError();
  }

  importCsv(): void {
    const file = this.selectedFile();
    if (file) this.csv.import(file);
  }

  confirmRemove(id: number, name: string): void {
    this.pendingDelete.set({ id, message: `Delete "${name}"? This also removes its transactions.` });
  }

  runPendingDelete(): void {
    const pending = this.pendingDelete();
    this.pendingDelete.set(null);
    if (pending) this.facade.remove(pending.id);
  }
}