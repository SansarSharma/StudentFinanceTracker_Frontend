/**
 * Shared/Pipes/enum-label.pipe.ts
 *
 * Display-only labels for the backend's vocabulary values: `SAVED` → "Saved",
 * `CSV_UPLOAD` → "CSV upload", `NET_ZERO` → "Net-zero". The wire values never
 * change; only what the user reads does. The map is typed against every
 * vocabulary in Enums, so a value added there without a label fails to compile.
 * Anything not in the map (a period label, a dataset name) is shown as it is.
 *
 * `enumLabel()` is the same mapping as a plain function, for places outside a
 * template such as chart legends and tooltips.
 */
import { Pipe, PipeTransform } from '@angular/core';

import {
  AccountState,
  Category,
  GroupBy,
  TransactionType,
  WorksheetSource,
  WorksheetStatus,
} from '../../Enums/enums';

type Vocabulary = WorksheetStatus | WorksheetSource | AccountState | Category | TransactionType | GroupBy;

const LABELS: Record<Vocabulary, string> = {
  DRAFT: 'Draft',
  SAVED: 'Saved',
  FRESH: 'Fresh',
  LOADED: 'Loaded',
  CSV_UPLOAD: 'CSV upload',
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
  BANNED: 'Banned',
  DELETED: 'Deleted',
  FOOD: 'Food',
  SCHOOL: 'School',
  RENT: 'Rent',
  MISCELLANEOUS: 'Miscellaneous',
  EXPENSE: 'Expense',
  GAIN: 'Gain',
  NET_ZERO: 'Net-zero',
  DAY: 'Day',
  WEEK: 'Week',
  MONTH: 'Month',
  YEAR: 'Year',
  FIVE_YEARS: '5 years',
  DECADE: 'Decade',
};

/** The friendly label for a vocabulary value; any other text comes back unchanged. */
export function enumLabel(value: string | null | undefined): string {
  if (value === null || value === undefined) return '';
  return Object.prototype.hasOwnProperty.call(LABELS, value) ? LABELS[value as Vocabulary] : value;
}

@Pipe({ name: 'enumLabel' })
export class EnumLabelPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return enumLabel(value);
  }
}
