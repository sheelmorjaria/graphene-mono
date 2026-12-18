import { describe, it, expect } from 'vitest';
import { UK_SHIPPING_BANDS, ukShippingBandFor, ukShippingRateFor } from '../shippingBands.js';

// UK (Royal Mail Special Delivery) delivery is priced by the goods value.
// Owner decision 17 Dec 2026: up to £750 £10.85, up to £1,000 £13.85,
// up to £2,500 £20.85; the top band covers anything above £2,500.
describe('UK shipping bands', () => {
  it('holds the agreed band table in ascending order', () => {
    expect(UK_SHIPPING_BANDS).toEqual([
      { upTo: 750, cost: 10.85 },
      { upTo: 1000, cost: 13.85 },
      { upTo: 2500, cost: 20.85 }
    ]);
  });

  it.each([
    [0, 10.85],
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

  it('exposes the band that applied', () => {
    expect(ukShippingBandFor(900)).toEqual({ upTo: 1000, cost: 13.85 });
    expect(ukShippingBandFor(5000)).toEqual({ upTo: 2500, cost: 20.85 });
  });

  it('is frozen so a stray edit cannot move a price silently', () => {
    expect(Object.isFrozen(UK_SHIPPING_BANDS)).toBe(true);
    expect(() => { UK_SHIPPING_BANDS[0].cost = 0; }).toThrow();
  });
});
