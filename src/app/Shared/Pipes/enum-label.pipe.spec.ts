/**
 * Shared/Pipes/enum-label.pipe.spec.ts
 *
 * Proves EnumLabelPipe only relabels: every value of every vocabulary gets a
 * friendly label, anything else passes through untouched, and a missing value
 * renders as empty text instead of failing.
 */
import {
  ACCOUNT_STATES,
  CATEGORIES,
  GROUP_BY_OPTIONS,
  TRANSACTION_TYPES,
  WORKSHEET_SOURCES,
  WORKSHEET_STATUSES,
} from '../../Enums/enums';
import { EnumLabelPipe, enumLabel } from './enum-label.pipe';

describe('EnumLabelPipe', () => {
  const pipe = new EnumLabelPipe();

  it('labels worksheet statuses and sources', () => {
    expect(pipe.transform('SAVED')).toBe('Saved');
    expect(pipe.transform('DRAFT')).toBe('Draft');
    expect(pipe.transform('FRESH')).toBe('Fresh');
    expect(pipe.transform('LOADED')).toBe('Loaded');
    expect(pipe.transform('CSV_UPLOAD')).toBe('CSV upload');
  });

  it('labels account states', () => {
    expect(pipe.transform('ACTIVE')).toBe('Active');
    expect(pipe.transform('SUSPENDED')).toBe('Suspended');
    expect(pipe.transform('BANNED')).toBe('Banned');
    expect(pipe.transform('DELETED')).toBe('Deleted');
  });

  it('labels categories and transaction types', () => {
    expect(pipe.transform('FOOD')).toBe('Food');
    expect(pipe.transform('SCHOOL')).toBe('School');
    expect(pipe.transform('RENT')).toBe('Rent');
    expect(pipe.transform('MISCELLANEOUS')).toBe('Miscellaneous');
    expect(pipe.transform('EXPENSE')).toBe('Expense');
    expect(pipe.transform('GAIN')).toBe('Gain');
    expect(pipe.transform('NET_ZERO')).toBe('Net-zero');
  });

  it('labels groupings', () => {
    expect(pipe.transform('DAY')).toBe('Day');
    expect(pipe.transform('MONTH')).toBe('Month');
    expect(pipe.transform('FIVE_YEARS')).toBe('5 years');
    expect(pipe.transform('DECADE')).toBe('Decade');
  });

  it('gives every vocabulary value a label that differs from the raw value', () => {
    const all = [
      ...WORKSHEET_STATUSES,
      ...WORKSHEET_SOURCES,
      ...ACCOUNT_STATES,
      ...CATEGORIES,
      ...TRANSACTION_TYPES,
      ...GROUP_BY_OPTIONS,
    ];
    for (const value of all) {
      expect(pipe.transform(value)).not.toBe(value);
    }
  });

  it('passes any other text through unchanged', () => {
    expect(pipe.transform('2026-09')).toBe('2026-09');
    expect(pipe.transform('Expenses')).toBe('Expenses');
    expect(pipe.transform('toString')).toBe('toString');
  });

  it('renders null and undefined as empty text', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });

  it('the plain function gives the same labels', () => {
    expect(enumLabel('CSV_UPLOAD')).toBe('CSV upload');
    expect(enumLabel('2026-W37')).toBe('2026-W37');
  });
});
