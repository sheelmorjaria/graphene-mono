// Money helpers for the payment core (Expanded Checkout plan §6).
//
// Rule: amounts are integer pence internally; decimal strings exist only at
// the provider boundary. Floating point is never used for arithmetic on
// totals — sums are done on pence. Values that are not exact to the penny
// are rejected rather than rounded silently.

export const CURRENCY = 'GBP';
const SUPPORTED = new Set([CURRENCY]);

const isFiniteNumber = (v) => typeof v === 'number' && Number.isFinite(v);

/**
 * Convert a pound amount (number or decimal string) to integer pence.
 * Throws for non-numeric input (…/amount/i) and for anything that is not
 * exact to the penny (…/precision/i).
 */
export const toPence = (value) => {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^-?\d+(\.\d+)?$/.test(trimmed)) throw new Error(`Invalid amount: ${JSON.stringify(value)}`);
    const [, decimals] = trimmed.split('.');
    if (decimals && decimals.length > 2) throw new Error(`Amount precision: not exact to the penny: ${value}`);
    const negative = trimmed.startsWith('-');
    const [whole, frac = ''] = trimmed.replace('-', '').split('.');
    const pence = Number(whole) * 100 + Number(frac.padEnd(2, '0'));
    return negative ? -pence : pence;
  }
  if (!isFiniteNumber(value)) throw new Error(`Invalid amount: ${JSON.stringify(value)}`);
  const scaled = value * 100;
  const rounded = Math.round(scaled);
  if (Math.abs(scaled - rounded) > 1e-9) throw new Error(`Amount precision: not exact to the penny: ${value}`);
  return rounded;
};

/** Serialise integer pence as the exact decimal string PayPal expects ("105.44"). */
export const fromPence = (pence) => {
  if (!Number.isInteger(pence)) throw new Error(`Expected integer pence, got ${pence}`);
  const negative = pence < 0;
  const abs = Math.abs(pence);
  const text = `${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
  return negative ? `-${text}` : text;
};

/** Sum integer-pence amounts without floating point. */
export const sumPence = (amounts) => {
  let total = 0;
  for (const a of amounts) {
    if (!Number.isInteger(a)) throw new Error(`Expected integer pence, got ${a}`);
    total += a;
  }
  return total;
};

export const assertIntegerPence = (pence) => {
  if (!Number.isInteger(pence)) throw new Error(`Expected integer pence, got ${pence}`);
  return pence;
};

/** Quantities and payable totals must be strictly positive whole pence. */
export const assertPositivePence = (pence) => {
  if (!Number.isInteger(pence) || pence <= 0) throw new Error(`Expected a positive integer amount in pence, got ${pence}`);
  return pence;
};

export const assertSupportedCurrency = (currency) => {
  if (typeof currency !== 'string' || !currency) throw new Error('Currency is required');
  const upper = currency.toUpperCase();
  if (!SUPPORTED.has(upper)) throw new Error(`Unsupported currency ${currency}; only ${CURRENCY} is supported`);
  return upper;
};
