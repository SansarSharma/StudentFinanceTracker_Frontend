/**
 * MoneyPipe — display-only formatting of a backend number as currency.
 *
 * Money may arrive without trailing zeros (600, 25.5); this renders 600 -> "$600.00",
 * 1400 -> "$1,400.00" (thousands separated) and -82.4 -> "-$82.40" (the sign before the
 * symbol). A value that rounds to zero shows as "$0.00", never "-$0.00".
 * This is FORMATTING, not calculation — it derives no new financial value, it only
 * presents a value the backend already computed.
 */
import { Pipe, PipeTransform } from '@angular/core';

/** Two decimals with thousands separators, independent of the browser's locale. */
const AMOUNT = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform {
  transform(value: number | null | undefined, currencySymbol = '$'): string {
    if (value === null || value === undefined || Number.isNaN(value)) {
      return `${currencySymbol}0.00`;
    }
    const amount = AMOUNT.format(Math.abs(value));
    const sign = value < 0 && amount !== AMOUNT.format(0) ? '-' : '';
    return `${sign}${currencySymbol}${amount}`;
  }
}
