// UK delivery (Royal Mail Special Delivery) is priced by the goods value.
// Mirror of apps/backend/src/config/shippingBands.js, which the checkout's
// ShippingMethod record is populated from (scripts/setUkShippingBands.js).
// Update both together. Used for the Product structured data (an Offer's
// shippingDetails carries one rate, picked from the item's own price) and for
// page copy. Bounds are inclusive and ascending; the top band also covers any
// value above it.
export const UK_SHIPPING_BANDS = Object.freeze([
  Object.freeze({ upTo: 750, cost: 10.85 }),
  Object.freeze({ upTo: 1000, cost: 13.85 }),
  Object.freeze({ upTo: 2500, cost: 20.85 })
]);

export const ukShippingBandFor = (value) =>
  UK_SHIPPING_BANDS.find((band) => value <= band.upTo) || UK_SHIPPING_BANDS[UK_SHIPPING_BANDS.length - 1];

export const ukShippingRateFor = (value) => ukShippingBandFor(value).cost;

const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });

export const formatGbp = (amount) => gbp.format(amount);

/** "£10.85 – £20.85": the span of the bands, for headlines and summaries. */
export const UK_SHIPPING_RANGE = `${formatGbp(UK_SHIPPING_BANDS[0].cost)} – ${formatGbp(
  UK_SHIPPING_BANDS[UK_SHIPPING_BANDS.length - 1].cost
)}`;

/** "Up to £750.00: £10.85" per band, for the shipping page and FAQ. */
export const formatUkShippingBands = () =>
  UK_SHIPPING_BANDS.map((band) => `Up to ${formatGbp(band.upTo)}: ${formatGbp(band.cost)}`);
