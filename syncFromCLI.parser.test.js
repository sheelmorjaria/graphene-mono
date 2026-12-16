// Parser regression tests for syncFromCLI.js — run with:
//   node --test syncFromCLI.parser.test.js
//
// Guards extractModelInfo against the numbered Pro Fold gap (prod incident
// 2026-09-15: "Pixel 10 Pro Fold" quotes were parsed as baseModel "Pixel 10
// Pro" with the fold name folded into the color, so fold variations were
// never repriced AND fold prices risked contaminating the non-fold 10 Pro /
// 9 Pro products).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  extractModelInfo,
  extractConditionFromName,
  findVariationImage,
  productImagesFromVariations,
  needsProductImages,
  variationKey,
  buildVariationSku,
  fetchSupplierQuotes,
  DEFAULT_PRICE_QUERIES,
  shouldExcludeProduct
} from './syncFromCLI.js';

// Variation identity is condition × color × storage. Every code path (full
// sync, --no-create backfill, prices-only) must agree on this key or the same
// CeX quote is matched twice / never — the source of past "Obsidian," twins.
const cond = (name) => {
  const c = extractConditionFromName(name);
  return c ? { A: 'excellent', B: 'good', C: 'fair' }[c] : 'excellent';
};
const keyOf = (name) => {
  const m = extractModelInfo(name);
  return variationKey(m.modelName, cond(name), m.color, m.storage);
};

test('Pixel 11 (2026) family: every live CeX row parses to its own base model with storage + color', () => {
  // Rows captured from the CeX CLI on 2026-12-14 ("PIXEL 11" / "PIXEL 11 PRO"
  // / "PIXEL 11 PRO XL" queries). Four models, no 11a yet.
  const rows = {
    'Google Pixel 11 256GB Hibiscus, Unlocked C [Android Phones]': { modelName: 'Pixel 11', storage: '256GB', color: 'Hibiscus' },
    'Google Pixel 11 256GB Pistachio, Unlocked B [Android Phones]': { modelName: 'Pixel 11', storage: '256GB', color: 'Pistachio' },
    'Google Pixel 11 256GB Frost, Unlocked A [Android Phones]': { modelName: 'Pixel 11', storage: '256GB', color: 'Frost' },
    'Google Pixel 11 512GB Obsidian, Unlocked A [Android Phones]': { modelName: 'Pixel 11', storage: '512GB', color: 'Obsidian' },
    'Google Pixel 11 Pro 256GB Obsidian, Unlocked B [Android Phones]': { modelName: 'Pixel 11 Pro', storage: '256GB', color: 'Obsidian' },
    'Google Pixel 11 Pro 512GB Olive, Unlocked A [Android Phones]': { modelName: 'Pixel 11 Pro', storage: '512GB', color: 'Olive' },
    'Google Pixel 11 Pro 512GB Fog, Unlocked B [Android Phones]': { modelName: 'Pixel 11 Pro', storage: '512GB', color: 'Fog' },
    'Google Pixel 11 Pro 512GB Canyon, Unlocked A [Android Phones]': { modelName: 'Pixel 11 Pro', storage: '512GB', color: 'Canyon' },
    'Google Pixel 11 Pro 1TB Obsidian, Unlocked A [Android Phones]': { modelName: 'Pixel 11 Pro', storage: '1TB', color: 'Obsidian' },
    'Google Pixel 11 Pro XL 256GB Fog, Unlocked B [Android Phones]': { modelName: 'Pixel 11 Pro XL', storage: '256GB', color: 'Fog' },
    'Google Pixel 11 Pro XL 512GB Canyon, Unlocked B [Android Phones]': { modelName: 'Pixel 11 Pro XL', storage: '512GB', color: 'Canyon' },
    'Google Pixel 11 Pro XL 1TB Obsidian, Unlocked A [Android Phones]': { modelName: 'Pixel 11 Pro XL', storage: '1TB', color: 'Obsidian' },
    'Google Pixel 11 Pro Fold 256GB Obsidian, Unlocked B [Android Phones]': { modelName: 'Pixel 11 Pro Fold', storage: '256GB', color: 'Obsidian' },
    'Google Pixel 11 Pro Fold 1TB Olive, Unlocked A [Android Phones]': { modelName: 'Pixel 11 Pro Fold', storage: '1TB', color: 'Olive' }
  };
  for (const [name, expected] of Object.entries(rows)) {
    assert.deepEqual(extractModelInfo(name), expected, name);
  }
});

test('Pixel 11: size (storage) variants are distinct variations; colour variants are distinct variations', () => {
  // Same colour, different storage → different keys (two sellable sizes)
  assert.notEqual(
    keyOf('Google Pixel 11 Pro 512GB Obsidian, Unlocked A [Android Phones]'),
    keyOf('Google Pixel 11 Pro 1TB Obsidian, Unlocked A [Android Phones]')
  );
  // Same storage, different colour → different keys
  assert.notEqual(
    keyOf('Google Pixel 11 256GB Hibiscus, Unlocked A [Android Phones]'),
    keyOf('Google Pixel 11 256GB Obsidian, Unlocked A [Android Phones]')
  );
  // Same everything → same key regardless of stray whitespace ("Pro XL  256GB")
  assert.equal(
    keyOf('Google Pixel 11 Pro XL 256GB Fog, Unlocked B [Android Phones]'),
    keyOf('Google Pixel 11 Pro XL  256GB Fog, Unlocked B [Android Phones]')
  );
});

test('storage is never taken from RAM: "16GB+256GB" and "12GB+128GB" yield the ROM', () => {
  assert.equal(extractModelInfo('Google Pixel 11 Pro XL 16GB+256GB Fog, Unlocked A [Android Phones]').storage, '256GB');
  assert.equal(extractModelInfo('Google Pixel 7 Pro (12GB+128GB) Obsidian, Unlocked B [Android Phones]').storage, '128GB');
  assert.equal(extractModelInfo('Google Pixel 9 Pro XL 16GB+256GB Obsidian, Unlocked B [Android Phones]').storage, '256GB');
});

test('storage missing from the name falls back to the model\'s base capacity, not a blanket 128GB', () => {
  // The Pixel 11 generation has no 128GB tier on ANY model (CeX catalogue,
  // 2026-12-14); defaulting there would mis-key quotes onto a nonexistent
  // 128GB variation.
  assert.equal(extractModelInfo('Google Pixel 11 Pro XL Fog, Unlocked A [Android Phones]').storage, '256GB');
  assert.equal(extractModelInfo('Google Pixel 11 Pro Fog, Unlocked A [Android Phones]').storage, '256GB');
  assert.equal(extractModelInfo('Google Pixel 11 Pro Fold Obsidian, Unlocked A [Android Phones]').storage, '256GB');
  assert.equal(extractModelInfo('Google Pixel 11 Obsidian, Unlocked A [Android Phones]').storage, '256GB');
  // Earlier generations DO have a 128GB tier and keep the old default.
  assert.equal(extractModelInfo('Google Pixel 10 Pro Obsidian, Unlocked A [Android Phones]').storage, '128GB');
  assert.equal(extractModelInfo('Google Pixel 8 Obsidian, Unlocked A [Android Phones]').storage, '128GB');
});

test('Pixel 11 products are stocked (not excluded) and every family has a dedicated price-sync query', () => {
  for (const name of [
    'Google Pixel 11 256GB Hibiscus, Unlocked C [Android Phones]',
    'Google Pixel 11 Pro 256GB Obsidian, Unlocked B [Android Phones]',
    'Google Pixel 11 Pro XL 1TB Obsidian, Unlocked A [Android Phones]',
    'Google Pixel 11 Pro Fold 512GB Obsidian, Unlocked A [Android Phones]'
  ]) {
    assert.equal(shouldExcludeProduct(name), false, name);
  }
  // One query per model family: CeX returns ~50 rows per query and a combined
  // query truncates nondeterministically (prod incident 2026-09-15).
  assert.ok(DEFAULT_PRICE_QUERIES.includes('PIXEL 11'), 'PIXEL 11 query');
  assert.ok(DEFAULT_PRICE_QUERIES.includes('PIXEL 11 PRO'), 'PIXEL 11 PRO query');
  assert.ok(DEFAULT_PRICE_QUERIES.includes('PIXEL 11 PRO XL'), 'PIXEL 11 PRO XL query');
  assert.ok(DEFAULT_PRICE_QUERIES.includes('PIXEL 11 PRO FOLD'), 'PIXEL 11 PRO FOLD query');
  assert.equal(new Set(DEFAULT_PRICE_QUERIES).size, DEFAULT_PRICE_QUERIES.length, 'queries are unique');
});

test('Pixel 11 Snap cases and unrelated "Pixel 11" accessories are excluded', () => {
  assert.equal(shouldExcludeProduct('Google PixelSnap Case for Pixel 11 Pro XL - Clear [Phone Accessories]'), true);
  assert.equal(shouldExcludeProduct('Google PixelSnap Case for Pixel 11 Pro Fold - Obsidian [Phone Accessories]'), true);
});

test('variationKey: single canonical identity for condition × colour × storage', () => {
  // Parser-style inputs and DB-style inputs normalise to the same key.
  const fromParser = variationKey('Pixel 11 Pro XL', 'good', 'Fog', '256GB');
  const fromDb = variationKey('11 Pro XL', 'good', 'Fog', '256GB');
  assert.equal(fromParser, fromDb);
  // Legacy DB colours with trailing commas / parenthesised RAM collapse to
  // the clean parser colour ("Obsidian," and "Obsidian" are one variation).
  assert.equal(variationKey('7 Pro', 'good', 'Stormy Black,'), variationKey('Pixel 7 Pro', 'good', 'Stormy Black'));
  assert.equal(variationKey('7 Pro', 'good', '(12GB+128GB) Obsidian,'), variationKey('Pixel 7 Pro', 'good', 'Obsidian'));
  // Case-insensitive on every component (DB baseModels are mixed: "7A", "9 Pro XL")
  assert.equal(variationKey('7A', 'Good', 'Charcoal', '128GB'), variationKey('Pixel 7a', 'good', 'charcoal', '128gb'));
  // Components are separated unambiguously (no delimiter injection through colour names)
  assert.notEqual(variationKey('11', 'good', 'Fog', '256GB'), variationKey('11', 'good', 'Fog|256GB', ''));
  assert.notEqual(variationKey('11', 'excellent', 'Fog', '256GB'), variationKey('11', 'good', 'Fog', '256GB'));
  // Size variants are distinct identities
  assert.notEqual(variationKey('11 Pro XL', 'good', 'Fog', '256GB'), variationKey('11 Pro XL', 'good', 'Fog', '1TB'));
  // CeX data noise: a stray numeric suffix where "Unlocked" normally sits
  // ("Google Pixel 7 128GB Obsidian, 3 B") is not part of the colour.
  assert.equal(variationKey('7', 'good', 'Obsidian, 3', '128GB'), variationKey('Pixel 7', 'good', 'Obsidian', '128GB'));
  assert.equal(
    extractModelInfo('Google Pixel 7 128GB Obsidian, 3 B [Android Phones]').color,
    'Obsidian'
  );
});

test('buildVariationSku: readable, unique across colours that share initials, within the 50-char cap', () => {
  const info = (color, storage) => ({ color, storage });
  // Short form when free
  assert.equal(buildVariationSku('PX-123456-ABCD', 'A', info('Fog', '256GB')), 'PX-123456-ABCD-A-FO-256');
  assert.equal(buildVariationSku('PX-123456-ABCD', 'B', info('Hibiscus', '1TB')), 'PX-123456-ABCD-B-HI-1TB');
  // Same initials as an existing sibling ("Fog" → FO, "Forest" → FO) → full
  // colour instead of a unique-index collision
  const siblings = [{ sku: 'PX-123456-ABCD-A-FO-256' }];
  assert.equal(buildVariationSku('PX-123456-ABCD', 'A', info('Forest', '256GB'), siblings), 'PX-123456-ABCD-A-FOREST-256');
  // Different initials never collide, so the short form is still used
  assert.equal(buildVariationSku('PX-123456-ABCD', 'A', info('Fjord', '256GB'), siblings), 'PX-123456-ABCD-A-FJ-256');
  // The SAME colour/size as a sibling is not a collision of a different variation — but a
  // different grade must not reuse the SKU either (grade letter differs, so it is free)
  assert.equal(buildVariationSku('PX-123456-ABCD', 'B', info('Fog', '256GB'), siblings), 'PX-123456-ABCD-B-FO-256');
  // Never exceeds the schema cap
  const long = buildVariationSku('PX-123456-ABCDEFGH', null, info('A Very Long Colour Name Indeed', '128GB'), [{ sku: 'PX-123456-ABCDEFGH-E-AV-128' }]);
  assert.ok(long.length <= 50, `sku too long (${long.length}): ${long}`);
});

test('productImagesFromVariations: catalogue card photo derives from the variations', () => {
  // The catalogue card reads product.images[0], the product page reads the
  // selected variation's images. The `images` command used to update only the
  // variation, so a product created with placeholder images kept a placeholder
  // card even after its variations had real photos.
  const v = (color, images) => ({ color, images });
  // distinct, order-preserving, placeholder-free
  assert.deepEqual(
    productImagesFromVariations([v('Obsidian', ['/images/products/11obsidian.webp']), v('Frost', ['/images/products/11frost.webp']), v('Obsidian', ['/images/products/11obsidian.webp'])]),
    ['/images/products/11obsidian.webp', '/images/products/11frost.webp']
  );
  // placeholders and empties are skipped
  assert.deepEqual(
    productImagesFromVariations([v('A', ['/images/placeholder.png']), v('B', []), v('C', ['/images/products/x.webp'])]),
    ['/images/products/x.webp']
  );
  // nothing real -> null so the caller leaves the product untouched
  assert.equal(productImagesFromVariations([v('A', ['/images/placeholder.png'])]), null);
  assert.equal(productImagesFromVariations([]), null);
  assert.equal(productImagesFromVariations(undefined), null);
});

test('needsProductImages: only products whose card image is a placeholder', () => {
  assert.equal(needsProductImages({ images: ['/images/placeholder.png'] }), true);
  assert.equal(needsProductImages({ images: [] }), true);
  assert.equal(needsProductImages({}), true);
  assert.equal(needsProductImages({ images: ['/images/products/10obsidian.jpg'] }), false);
  // a mix already has a real card photo
  assert.equal(needsProductImages({ images: ['/images/products/10obsidian.jpg', '/images/placeholder.png'] }), false);
});

test('fetchSupplierQuotes: a failed query is retried before being skipped', async () => {
  // The CeX CLI intermittently returns a non-JSON (error page) response and
  // exits 1 — "json reading error invalid character 'e'" — for a second or
  // two at a time. A short retry recovers these instead of leaving a model
  // family unreconciled.
  let attempts = 0;
  const flaky = async () => { attempts++; if (attempts < 3) throw new Error('json reading error'); return '✱ 500 Google Pixel 11 256GB Frost, Unlocked A [Android Phones]'; };
  const r = await fetchSupplierQuotes(['PIXEL 11'], flaky, { retries: 3, retryDelayMs: 0, paceMs: 0, coolDownMs: 0 });
  assert.equal(r.products.length, 1);
  assert.deepEqual(r.failed, []);
  assert.equal(attempts, 3, 'two failures then success on the third attempt');
});

test('fetchSupplierQuotes: a failed query is skipped; the run only fails when every query fails', async () => {
  const text = (rows) => rows.map(([price, name]) => `✱ ${price} ${name}\n`).join('\n');
  const ok = async (q) => text([[650, `Google Pixel 11 Pro 256GB Obsidian, Unlocked B [Android Phones]`]]);
  const flaky = async (q) => { if (q === 'PIXEL 9A') throw new Error('exit 1'); return ok(q); };

  // One failure among many: the others still come through
  const partial = await fetchSupplierQuotes(['PIXEL 11 PRO', 'PIXEL 9A', 'PIXEL 10'], flaky, { retries: 1, retryDelayMs: 0, paceMs: 0, coolDownMs: 0 });
  assert.equal(partial.products.length, 1);
  assert.deepEqual(partial.failed, ['PIXEL 9A']);

  // All queries fail → hard error (don't report a clean "no changes" run)
  await assert.rejects(
    () => fetchSupplierQuotes(['PIXEL 9A', 'PIXEL 10'], async () => { throw new Error('exit 1'); }, { retries: 1, retryDelayMs: 0, paceMs: 0, coolDownMs: 0 }),
    /All 2 price queries failed/
  );

  // Dedupe by listing name across overlapping queries
  const both = await fetchSupplierQuotes(['PIXEL 11', 'PIXEL 11 PRO'], ok, { retries: 0, paceMs: 0, coolDownMs: 0 });
  assert.equal(both.products.length, 1);
});

test('image matcher: model+color concat matches known naming conventions', () => {
  const files = [
    '10profoldmoonstone.jpg',
    '6Prostormyblack.webp',
    'pixelfoldobsidian.webp',
    '10aberry.webp',
    '9proxlrosequartz.webp',
    '9aobsidian.webp'
  ];
  // numbered fold, lowercase color
  assert.equal(findVariationImage('10 Pro Fold', 'Moonstone', files), '/images/products/10profoldmoonstone.jpg');
  // case-insensitive against mixed-case filenames
  assert.equal(findVariationImage('6 Pro', 'Stormy Black', files), '/images/products/6Prostormyblack.webp');
  // multi-word color collapses
  assert.equal(findVariationImage('9 Pro XL', 'Rose Quartz', files), '/images/products/9proxlrosequartz.webp');
  // a-series model
  assert.equal(findVariationImage('10a', 'Berry', files), '/images/products/10aberry.webp');
  assert.equal(findVariationImage('9A', 'Obsidian', files), '/images/products/9aobsidian.webp');
  // original Fold files carry a "pixel" prefix ("pixelfoldobsidian")
  assert.equal(findVariationImage('Fold', 'Obsidian', files), '/images/products/pixelfoldobsidian.webp');
  // Pixel 11 colours follow the same <model><color> convention
  const pixel11Files = ['11hibiscus.webp', '11proolive.webp', '11proxlfog.jpg', '11profoldolive.webp'];
  assert.equal(findVariationImage('11', 'Hibiscus', pixel11Files), '/images/products/11hibiscus.webp');
  assert.equal(findVariationImage('11 Pro', 'Olive', pixel11Files), '/images/products/11proolive.webp');
  assert.equal(findVariationImage('11 Pro XL', 'Fog', pixel11Files), '/images/products/11proxlfog.jpg');
  assert.equal(findVariationImage('11 Pro Fold', 'Olive', pixel11Files), '/images/products/11profoldolive.webp');
  // The Pixel 11 products were created with a "Pixel " prefix on baseModel
  // ("Pixel 11 Pro XL") unlike every other product ("9 Pro XL"). The same
  // <model><color> file must resolve either way.
  assert.equal(findVariationImage('Pixel 11', 'Hibiscus', pixel11Files), '/images/products/11hibiscus.webp');
  assert.equal(findVariationImage('Pixel 11 Pro XL', 'Fog', pixel11Files), '/images/products/11proxlfog.jpg');
  assert.equal(findVariationImage('Pixel 11 Pro Fold', 'Olive', pixel11Files), '/images/products/11profoldolive.webp');
});

test('image matcher: no match returns null, never a placeholder', () => {
  const files = ['10obsidian.jpg'];
  assert.equal(findVariationImage('10a', 'Berry', files), null);
  assert.equal(findVariationImage('10a', '', files), null);
  assert.equal(findVariationImage('', 'Obsidian', files), null);
});

test('numbered Pro Fold: storage + color extracted, own base model', () => {
  assert.deepEqual(
    extractModelInfo('Google Pixel 10 Pro Fold 256GB Moonstone, Unlocked C [Android Phones]'),
    { modelName: 'Pixel 10 Pro Fold', storage: '256GB', color: 'Moonstone' }
  );
  assert.deepEqual(
    extractModelInfo('Google Pixel 10 Pro Fold 512GB Jade, Unlocked B [Android Phones]'),
    { modelName: 'Pixel 10 Pro Fold', storage: '512GB', color: 'Jade' }
  );
  assert.deepEqual(
    extractModelInfo('Google Pixel 10 Pro Fold 1TB Moonstone, Unlocked B [Android Phones]'),
    { modelName: 'Pixel 10 Pro Fold', storage: '1TB', color: 'Moonstone' }
  );
  assert.deepEqual(
    extractModelInfo('Google Pixel 9 Pro Fold 256GB Obsidian, Unlocked C [Android Phones]'),
    { modelName: 'Pixel 9 Pro Fold', storage: '256GB', color: 'Obsidian' }
  );
  assert.deepEqual(
    extractModelInfo('Google Pixel 9 Pro Fold 512GB Porcelain, Unlocked B [Android Phones]'),
    { modelName: 'Pixel 9 Pro Fold', storage: '512GB', color: 'Porcelain' }
  );
});

test('numbered Pro Fold: defaults when storage is missing from the name', () => {
  assert.deepEqual(
    extractModelInfo('Google Pixel 9 Pro Fold Obsidian, Unlocked C [Android Phones]'),
    { modelName: 'Pixel 9 Pro Fold', storage: '256GB', color: 'Obsidian' }
  );
});

test('numbered Pro Fold: storage embedded in the color field still splits', () => {
  assert.deepEqual(
    extractModelInfo('Google Pixel 10 Pro Fold Moonstone 512GB, Unlocked B [Android Phones]'),
    { modelName: 'Pixel 10 Pro Fold', storage: '512GB', color: 'Moonstone' }
  );
});

test('original Pixel Fold branch still works (no model number)', () => {
  assert.deepEqual(
    extractModelInfo('Google Pixel Fold 256GB Obsidian, Unlocked C [Android Phones]'),
    { modelName: 'Pixel Fold', storage: '256GB', color: 'Obsidian' }
  );
});

test('regression: non-fold models are unchanged', () => {
  assert.deepEqual(
    extractModelInfo('Google Pixel 9 Pro XL 16GB+256GB Obsidian, Unlocked B [Android Phones]'),
    { modelName: 'Pixel 9 Pro XL', storage: '256GB', color: 'Obsidian' }
  );
  assert.deepEqual(
    extractModelInfo('Google Pixel 10 Pro 128GB Obsidian, Unlocked B [Android Phones]'),
    { modelName: 'Pixel 10 Pro', storage: '128GB', color: 'Obsidian' }
  );
  assert.deepEqual(
    extractModelInfo('Google Pixel 9a 256GB Obsidian, Unlocked C [Android Phones]'),
    { modelName: 'Pixel 9a', storage: '256GB', color: 'Obsidian' }
  );
  assert.deepEqual(
    extractModelInfo('Google Pixel 8 128GB Rose, Unlocked A [Android Phones]'),
    { modelName: 'Pixel 8', storage: '128GB', color: 'Rose' }
  );
});

test('fetchSupplierQuotes: default retry budget absorbs a CeX outage lasting several attempts', async () => {
  // 16 Dec 2026: PIXEL 11 PRO XL and PIXEL 11 PRO FOLD failed all three
  // 1.5s/3s retries in one run. Defaults are now four retries (2s, 4s, 8s,
  // 16s); only the delay is overridden here to keep the test instant.
  let attempts = 0;
  const flaky = async () => { attempts++; if (attempts < 5) throw new Error('json reading error'); return '✱ 500 Google Pixel 11 256GB Frost, Unlocked A [Android Phones]'; };
  const r = await fetchSupplierQuotes(['PIXEL 11'], flaky, { retryDelayMs: 0, paceMs: 0, coolDownMs: 0 });
  assert.equal(attempts, 5, 'four failures then success on the fifth attempt');
  assert.equal(r.products.length, 1);
  assert.deepEqual(r.failed, []);

  let exhaustAttempts = 0;
  const dead = async () => { exhaustAttempts++; throw new Error('json reading error'); };
  // A dead query among live ones is skipped (not fatal) after the full budget.
  const d = await fetchSupplierQuotes(['PIXEL 11', 'PIXEL 9A'], async (q) => { if (q === 'PIXEL 11') { exhaustAttempts++; throw new Error('json reading error'); } return '✱ 300 Google Pixel 9a 128GB Iris, Unlocked B [Android Phones]'; }, { retryDelayMs: 0, paceMs: 0, coolDownMs: 0 });
  assert.equal(exhaustAttempts, 6, 'initial attempt, four retries, one cool-down pass');
  assert.deepEqual(d.failed, ['PIXEL 11']);
  assert.equal(d.products.length, 1, 'the live query still contributes');
});

test('fetchSupplierQuotes: a query throttled for the whole retry budget is recovered by the cool-down pass', async () => {
  // 16 Dec 2026: PIXEL 11 PRO XL failed five straight attempts inside a
  // 22-query burst, then succeeded immediately when run on its own.
  let attempts = 0;
  const throttled = async () => { attempts++; if (attempts < 3) throw new Error('json reading error'); return '✱ 670 Google Pixel 11 Pro XL 256GB Obsidian, Unlocked C [Android Phones]'; };
  const r = await fetchSupplierQuotes(['PIXEL 11 PRO XL'], throttled, { retries: 1, retryDelayMs: 0, paceMs: 0, coolDownMs: 0 });
  assert.equal(attempts, 3, 'initial attempt, one retry, then the cool-down pass');
  assert.deepEqual(r.failed, []);
  assert.equal(r.products.length, 1);
});
