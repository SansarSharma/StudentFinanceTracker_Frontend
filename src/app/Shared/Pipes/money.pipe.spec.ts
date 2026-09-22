/**
 * Shared/Pipes/money.pipe.spec.ts
 *
 * Proves MoneyPipe only formats: backend numbers without trailing zeros get two
 * decimals and a currency symbol, thousands are separated, a negative value
 * puts its sign before the symbol, and a missing or non-numeric value renders
 * as zero instead of failing.
 */
import { MoneyPipe } from './money.pipe';

describe('MoneyPipe', () => {
  const pipe = new MoneyPipe();

  it('adds two decimals to a whole number', () => {
    expect(pipe.transform(600)).toBe('$600.00');
  });

  it('pads a single decimal', () => {
    expect(pipe.transform(25.5)).toBe('$25.50');
  });

  it('keeps two decimals as sent', () => {
    expect(pipe.transform(19.99)).toBe('$19.99');
  });

  it('formats zero', () => {
    expect(pipe.transform(0)).toBe('$0.00');
  });

  it('renders null, undefined and NaN as zero', () => {
    expect(pipe.transform(null)).toBe('$0.00');
    expect(pipe.transform(undefined)).toBe('$0.00');
    expect(pipe.transform(Number.NaN)).toBe('$0.00');
  });

  it('accepts another currency symbol', () => {
    expect(pipe.transform(12, '€')).toBe('€12.00');
  });

  it('separates thousands', () => {
    expect(pipe.transform(1400)).toBe('$1,400.00');
    expect(pipe.transform(1234567.891)).toBe('$1,234,567.89');
    expect(pipe.transform(999.99)).toBe('$999.99');
  });

  it('puts the sign of a negative value before the symbol', () => {
    expect(pipe.transform(-82.4)).toBe('-$82.40');
    expect(pipe.transform(-1400)).toBe('-$1,400.00');
    expect(pipe.transform(-12, '€')).toBe('-€12.00');
  });

  it('never shows a negative zero', () => {
    expect(pipe.transform(-0)).toBe('$0.00');
    expect(pipe.transform(-0.001)).toBe('$0.00');
  });
});
