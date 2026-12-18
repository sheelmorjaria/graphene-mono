import { describe, it, expect } from 'vitest';
import { UK_SHIPPING_BANDS, UK_SHIPPING_RANGE, ukShippingBandFor, ukShippingRateFor, formatUkShippingBands } from '../shippingBands.js';

// UK delivery (Royal Mail Special Delivery) is priced by the goods value. This
// mirrors apps/backend/src/config/shippingBands.js (owner decision 17 Dec 2026):
// up to £750 £10.85, up to £1,000 £13.85, up to £2,500 £20.85.
describe('UK shipping bands (frontend mirror)', () => {
  it('holds the agreed band table in ascending order', () => {
    expect(UK_SHIPPING_BANDS).toEqual([
      { upTo: 750, cost: 10.85 },
      { upTo: 1000, cost: 13.85 },
      { upTo: 2500, cost: 20.85 }
    ]);
  });

  it.each([
    [399.99, 10.85],
    [750, 10.85],
    [750.01, 13.85],
    [1000, 13.85],
    [1000.01, 20.85],
    [2500, 20.85],
    [2999, 20.85]
  ])('prices a £%s item at £%s', (value, rate) => {
    expect(ukShippingRateFor(value)).toBe(rate);
  });

  it('exposes the band that applied and a human-readable table', () => {
    expect(ukShippingBandFor(900)).toEqual({ upTo: 1000, cost: 13.85 });
    expect(UK_SHIPPING_RANGE).toBe('£10.85 – £20.85');
    expect(formatUkShippingBands()).toEqual([
      'Up to £750.00: £10.85',
      'Up to £1,000.00: £13.85',
      'Up to £2,500.00: £20.85'
    ]);
  });
});
