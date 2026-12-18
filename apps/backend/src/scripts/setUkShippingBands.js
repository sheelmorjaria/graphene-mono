// Set order-value bands on the UK shipping method (Royal Mail Special
// Delivery, code SPECIALDELIVERY). The table lives in config/shippingBands.js.
//
//   cd apps/backend
//   node src/scripts/setUkShippingBands.js          # dry run (default)
//   APPLY=1 node src/scripts/setUkShippingBands.js  # write
//
// baseCost, criteria, delivery days and weight pricing are left untouched:
// once bands exist the checkout prices UK orders from the bands alone, so a
// deploy that predates this script simply keeps charging baseCost until the
// new backend is live (either order is safe).
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import ShippingMethod from '../models/ShippingMethod.js';
import { UK_SHIPPING_BANDS, ukShippingRateFor } from '../config/shippingBands.js';

dotenv.config();

const APPLY = process.env.APPLY === '1' || process.env.APPLY === 'true';
const TARGET_CODE = 'SPECIALDELIVERY';
const SAMPLES = [399.99, 750, 750.01, 1000, 1000.01, 2500];
const GBP = (n) => `£${Number(n).toFixed(2)}`;

const bandsLabel = (bands) =>
  bands?.length ? bands.map((b) => `${GBP(b.upTo)} and under ${GBP(b.cost)}`).join(' | ') : 'none (flat baseCost)';

const describe = (m) =>
  `[${m.code}] ${m.name} | baseCost ${GBP(m.baseCost)} | ${m.estimatedDeliveryDays.min}-${m.estimatedDeliveryDays.max} day(s) | countries ${(m.criteria?.supportedCountries || []).join(',')} | bands: ${bandsLabel(m.pricing?.valueBands)}`;

const run = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('❌ MONGODB_URI is not set.');
    process.exit(1);
  }
  await mongoose.connect(uri);
  console.log('Connected to MongoDB');
  console.log(APPLY ? '⚙️  APPLY mode\n' : '🔍 DRY RUN\n');

  const method = await ShippingMethod.findOne({ code: TARGET_CODE });
  if (!method) {
    console.error(`❌ No shipping method with code ${TARGET_CODE} — nothing to update.`);
    await mongoose.disconnect();
    process.exit(1);
  }

  console.log('=== Before ===');
  console.log(`- ${describe(method)}`);

  const top = UK_SHIPPING_BANDS[UK_SHIPPING_BANDS.length - 1];
  console.log(`\n=== Target for ${TARGET_CODE} ===`);
  console.log(`- bands: ${bandsLabel(UK_SHIPPING_BANDS)}; above ${GBP(top.upTo)}: ${GBP(top.cost)}`);

  // What a UK customer is charged for a single 200 g handset at each value,
  // under the record as it is now vs. with the bands applied.
  console.log('\n=== UK checkout rate by goods value ===');
  for (const value of SAMPLES) {
    const now = method.calculateCost({ items: [{ weight: 200, quantity: 1 }], totalValue: value }, { country: 'GB' });
    console.log(`  goods ${GBP(value).padStart(9)}   now ${now ? GBP(now.cost) : 'not eligible'}   →   ${GBP(ukShippingRateFor(value))}`);
  }

  if (!APPLY) {
    console.log('\nDry run — re-run with APPLY=1 to write the bands.');
  } else {
    method.pricing = method.pricing || {};
    method.pricing.valueBands = UK_SHIPPING_BANDS.map(({ upTo, cost }) => ({ upTo, cost }));
    await method.save(); // runs the schema and pre-save validation
    console.log(`\n✅ ${TARGET_CODE} saved.`);
  }

  const after = await ShippingMethod.findOne({ code: TARGET_CODE });
  console.log('\n=== After ===');
  console.log(`- ${describe(after)}`);

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('❌ Error:', error.message);
  await mongoose.disconnect();
  process.exit(1);
});
