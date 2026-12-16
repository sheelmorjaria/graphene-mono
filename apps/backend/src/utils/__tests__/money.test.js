import { describe, it, expect } from 'vitest';
import {
  CURRENCY,
  toPence,
  fromPence,
  sumPence,
  assertPositivePence,
  assertIntegerPence,
  assertSupportedCurrency
} from '../money.js';

// Plan §6 "Money and quote rules": integer pence internally, exact decimal
// strings at the PayPal boundary, no floating-point arithmetic for totals.
// Fixture from the plan: 8,499p + 2,045p = 10,544p → "105.44".

describe('money', () => {
  it('converts decimal values to integer pence exactly (MONEY-03)', () => {
    expect(toPence(84.99)).toBe(8499);
    expect(toPence('20.45')).toBe(2045);
    expect(toPence('105.44')).toBe(10544);
    expect(toPence(0)).toBe(0);
    expect(toPence('0.1')).toBe(10);
    // float inputs are fine when they land on a whole penny
    expect(toPence(0.1 + 0.2)).toBe(30);
  });

  it('rejects values that are not exact to the penny rather than rounding silently', () => {
    expect(() => toPence('1.005')).toThrow(/precision/i);
    expect(() => toPence(1.005)).toThrow(/precision/i);
    expect(() => toPence(1.999)).toThrow(/precision/i);
  });

  it('rejects non-numeric and non-finite input', () => {
    for (const bad of ['', 'abc', null, undefined, NaN, Infinity, {}, []]) {
      expect(() => toPence(bad), String(bad)).toThrow(/amount/i);
    }
  });

  it('serialises pence as an exact decimal string for PayPal', () => {
    expect(fromPence(10544)).toBe('105.44');
    expect(fromPence(5)).toBe('0.05');
    expect(fromPence(100)).toBe('1.00');
    expect(fromPence(123456)).toBe('1234.56');
    expect(() => fromPence(1.5)).toThrow(/integer/i);
  });

  it('sums pence without floating point', () => {
    expect(sumPence([8499, 2045])).toBe(10544);
    expect(sumPence([])).toBe(0);
    expect(fromPence(sumPence([toPence(84.99), toPence(20.45)]))).toBe('105.44');
    expect(() => sumPence([100, 1.5])).toThrow(/integer/i);
  });

  it('asserts positive quantities and integer pence', () => {
    expect(() => assertPositivePence(1)).not.toThrow();
    for (const bad of [0, -1, 1.5, NaN]) expect(() => assertPositivePence(bad), String(bad)).toThrow(/positive/i);
    expect(() => assertIntegerPence(0)).not.toThrow();
    expect(() => assertIntegerPence(-5)).not.toThrow();
    expect(() => assertIntegerPence(5.5)).toThrow(/integer/i);
  });

  it('supports only GBP (the store sells in GBP; other currencies are rejected)', () => {
    expect(CURRENCY).toBe('GBP');
    expect(assertSupportedCurrency('GBP')).toBe('GBP');
    expect(assertSupportedCurrency('gbp')).toBe('GBP');
    expect(() => assertSupportedCurrency('USD')).toThrow(/GBP/i);
    expect(() => assertSupportedCurrency(undefined)).toThrow(/currency/i);
  });
});
