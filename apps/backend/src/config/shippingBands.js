// UK delivery (Royal Mail Special Delivery, ShippingMethod code SPECIALDELIVERY)
// is priced by the goods value because the insurance cover depends on it.
// Owner decision 17 Dec 2026. The migration script scripts/setUkShippingBands.js
// writes this table into the ShippingMethod record (the checkout's source of
// truth); the Merchant Center feed reads it here. The frontend mirrors it in
// apps/frontend/src/utils/shippingBands.js for the Product structured data and
// page copy — update both together.
//
// upTo is an inclusive upper bound in pounds; bands are ascending and the last
// band also covers any value above it.
export const UK_SHIPPING_BANDS = Object.freeze([
  Object.freeze({ upTo: 750, cost: 10.85 }),
  Object.freeze({ upTo: 1000, cost: 13.85 }),
  Object.freeze({ upTo: 2500, cost: 20.85 })
]);

export const ukShippingBandFor = (value) =>
  UK_SHIPPING_BANDS.find((band) => value <= band.upTo) || UK_SHIPPING_BANDS[UK_SHIPPING_BANDS.length - 1];

export const ukShippingRateFor = (value) => ukShippingBandFor(value).cost;
