import { describe, it, expect } from 'vitest';
import {
  buildCatalogueModel,
  buildComparisonTable,
  summarizeModel,
  splitBudgetPremium,
  catalogFacts,
  CATALOGUE_COPY,
  buildProductMeta
} from '../catalogueData.js';

// The catalogue page, its comparison table, its GEO content and its
// structured data must all derive from the SAME product data. These helpers
// are that single derivation. Prices, support dates and availability come
// from the API + deviceSupport.js — nothing here is hard-coded per model.

const variation = (o = {}) => ({
  sku: 'SKU', condition: 'good', color: 'Obsidian', storage: '128GB',
  price: 300, salePrice: null, stockStatus: 'in_stock', ...o
});

const pixel10 = {
  _id: 'p10', name: 'GrapheneOS Pixel 10', slug: 'grapheneos-pixel-10', baseModel: '10',
  shortDescription: 'GrapheneOS Pixel 10 with GrapheneOS Pre-installed - Privacy-Focused Android Alternative',
  variations: [
    variation({ sku: 'A', condition: 'good', color: 'Obsidian', storage: '128GB', price: 410 }),
    variation({ sku: 'B', condition: 'excellent', color: 'Frost', storage: '256GB', price: 520, salePrice: 500 }),
    variation({ sku: 'C', condition: 'fair', color: 'Indigo', storage: '256GB', price: 430, stockStatus: 'out_of_stock' })
  ]
};
const pixel11 = {
  _id: 'p11', name: 'GrapheneOS Pixel 11', slug: 'pixel-11', baseModel: 'Pixel 11', // prefixed, as created
  shortDescription: 'Pixel 11 with GrapheneOS Pre-installed',
  variations: [
    variation({ sku: 'D', condition: 'good', color: 'Hibiscus', storage: '256GB', price: 585 }),
    variation({ sku: 'E', condition: 'excellent', color: 'Obsidian', storage: '512GB', price: 785 })
  ]
};
const pixel7 = {
  _id: 'p7', name: 'GrapheneOS Pixel 7', slug: 'grapheneos-pixel-7', baseModel: '7',
  variations: [variation({ sku: 'F', price: 230 }), variation({ sku: 'G', price: 295, stockStatus: 'out_of_stock' })]
};
const soldOut = {
  _id: 'sx', name: 'GrapheneOS Pixel 9 Pro Fold', slug: 'grapheneos-pixel-9-pro-fold', baseModel: '9 Pro Fold',
  variations: [variation({ sku: 'H', price: 550, stockStatus: 'out_of_stock' })]
};

describe('buildCatalogueModel', () => {
  it('derives price from BUYABLE variants only, and reports sold-out separately', () => {
    const m = buildCatalogueModel(pixel10);
    expect(m.priceMin).toBe(410);
    expect(m.priceMax).toBe(500);          // sale price on the 256GB wins over 520
    expect(m.inStock).toBe(true);
    expect(m.inStockCount).toBe(2);
    expect(m.soldOut).toBe(false);
  });

  it('a product with every variant out of stock is soldOut, with no buyable price range', () => {
    const m = buildCatalogueModel(soldOut);
    expect(m.soldOut).toBe(true);
    expect(m.inStock).toBe(false);
    expect(m.buyablePrice).toBeNull();
    expect(m.priceMin).toBe(550);          // advertised price still shown (cheapest variant)
    expect(m.priceMax).toBe(550);
  });

  it('lists storage tiers and colours actually on offer, ordered', () => {
    const m = buildCatalogueModel(pixel10);
    expect(m.storage).toEqual(['128GB', '256GB']);
    expect(m.colours.sort()).toEqual(['Frost', 'Indigo', 'Obsidian']);
    expect(m.conditions.sort()).toEqual(['excellent', 'fair', 'good']);
  });

  it('normalises a prefixed baseModel ("Pixel 11") to the canonical key', () => {
    expect(buildCatalogueModel(pixel11).baseModel).toBe('11');
    expect(buildCatalogueModel(pixel10).baseModel).toBe('10');
  });

  it('carries the manufacturer support window and the stable/experimental status', () => {
    const m11 = buildCatalogueModel(pixel11);
    expect(m11.supportEnd).toBe('August 2033');
    expect(m11.supportStatus).toBe('experimental');
    expect(m11.experimental).toBe(true);
    const m10 = buildCatalogueModel(pixel10);
    expect(m10.supportEnd).toBe('August 2032');
    expect(m10.supportStatus).toBe('stable');
    expect(m10.experimental).toBe(false);
  });

  it('exposes a descriptive link text and keeps the existing slug as the URL', () => {
    const m = buildCatalogueModel(pixel11);
    expect(m.url).toBe('/products/pixel-11');          // existing URL retained
    expect(m.linkText).toMatch(/^GrapheneOS Pixel 11/);
    expect(buildCatalogueModel(pixel10).url).toBe('/products/grapheneos-pixel-10');
  });

  it('handles a product with no variations without throwing', () => {
    const m = buildCatalogueModel({ _id: 'z', name: 'X', slug: 'x', baseModel: 'x', variations: [] });
    expect(m.soldOut).toBe(true);
    expect(m.storage).toEqual([]);
  });
});

describe('summarizeModel', () => {
  it('is model-specific: names the model, its tier sizes, colours, price band and support end', () => {
    const s = summarizeModel(buildCatalogueModel(pixel10));
    expect(s).toContain('Pixel 10');
    expect(s).toContain('128GB');
    expect(s).toContain('256GB');
    expect(s).toContain('£410');
    expect(s).toContain('August 2032');
    expect(s).not.toContain('GrapheneOS Smartphones'); // not the generic template
    expect(s.length).toBeLessThan(260);
  });

  it('flags experimental status explicitly and never calls it stable', () => {
    const s = summarizeModel(buildCatalogueModel(pixel11));
    expect(s).toMatch(/experimental/i);
    expect(s).not.toMatch(/\bstable\b/i);
  });

  it('says so when a model is sold out, instead of quoting a buyable price', () => {
    const s = summarizeModel(buildCatalogueModel(soldOut));
    expect(s).toMatch(/out of stock|sold out/i);
    expect(s).not.toMatch(/from £/);
  });

  it('a product with no variations yields NO summary (never a false sold-out claim)', () => {
    const m = buildCatalogueModel({ _id: 'nv', name: 'GrapheneOS Pixel 7', slug: 'x', baseModel: '7', isInStock: true, variations: undefined });
    expect(m.variantCount).toBe(0);
    expect(summarizeModel(m)).toBe('');
  });

  it('two different models never produce the same sentence', () => {
    const a = summarizeModel(buildCatalogueModel(pixel10));
    const b = summarizeModel(buildCatalogueModel(pixel11));
    const c = summarizeModel(buildCatalogueModel(pixel7));
    expect(new Set([a, b, c]).size).toBe(3);
  });
});

describe('buildComparisonTable', () => {
  const rows = buildComparisonTable([pixel10, pixel11, pixel7, soldOut]);
  it('has one row per product with the columns the table shows, newest generation first', () => {
    expect(rows.map((r) => r.baseModel)).toEqual(['11', '10', '9 Pro Fold', '7']);
    for (const r of rows) {
      expect(r.display).toBeTruthy();
      expect(r.url).toMatch(/^\/products\/[a-z0-9-]+$/);
      expect(Array.isArray(r.storage)).toBe(true);
      expect(Array.isArray(r.conditions)).toBe(true);
      expect(r.colours.length).toBeGreaterThan(0);
      expect(r.supportEnd).toMatch(/^[A-Z][a-z]+ \d{4}$/);
      expect(r.supportStatus).toMatch(/^(stable|experimental)$/);
      expect(r.availability).toMatch(/^(in_stock|out_of_stock|low_stock)$/);
    }
  });
  it('prices and availability are computed from buyable variants, never hard-coded', () => {
    const r10 = rows.find((r) => r.baseModel === '10');
    expect(r10.priceMin).toBe(410); expect(r10.priceMax).toBe(500); expect(r10.availability).toBe('in_stock');
    const rFold = rows.find((r) => r.baseModel === '9 Pro Fold');
    expect(rFold.availability).toBe('out_of_stock'); expect(rFold.buyablePrice).toBeNull();
  });
  it('marks the Pixel 11 row experimental', () => {
    expect(rows.find((r) => r.baseModel === '11').supportStatus).toBe('experimental');
  });
});

describe('splitBudgetPremium', () => {
  it('splits on price relative to the catalogue median buyable price, and leaves out sold-out models', () => {
    const models = [pixel10, pixel11, pixel7, soldOut].map(buildCatalogueModel);
    const { budget, premium } = splitBudgetPremium(models);
    expect(budget.map((m) => m.baseModel)).toContain('7');
    expect(premium.map((m) => m.baseModel)).toContain('11');
    expect(budget.every((m) => !m.soldOut)).toBe(true);
    expect(premium.every((m) => !m.soldOut)).toBe(true);
    // no model in both
    expect(budget.filter((m) => premium.includes(m))).toHaveLength(0);
  });
});

describe('catalogFacts', () => {
  it('counts are derived from the products passed in, so copy never goes stale', () => {
    const f = catalogFacts([pixel10, pixel11, pixel7, soldOut]);
    expect(f.totalModels).toBe(4);
    expect(f.inStockModels).toBe(3);
    expect(f.experimentalModels).toEqual(['Pixel 11']);
    expect(f.minPrice).toBe(230);
    expect(f.maxPrice).toBe(785);
    expect(f.storageTiers).toEqual(['128GB', '256GB', '512GB']);
  });
});

describe('buildProductMeta (per-product title + description)', () => {
  it('title follows the brief format: Buy GrapheneOS [Model] UK | Graphene Security (brand added once by SEOWrapper)', () => {
    const m = buildProductMeta(pixel10);
    expect(m.title).toBe('Buy GrapheneOS Pixel 10 UK');
    expect(buildProductMeta(pixel11).title).toBe('Buy GrapheneOS Pixel 11 UK');
  });

  it('description is unique per model, under 160 chars, and accurate to the variants', () => {
    const a = buildProductMeta(pixel10), b = buildProductMeta(pixel11), c = buildProductMeta(pixel7);
    expect(new Set([a.description, b.description, c.description]).size).toBe(3);
    for (const m of [a, b, c]) { expect(m.description.length).toBeGreaterThan(70); expect(m.description.length).toBeLessThanOrEqual(160); }
    expect(a.description).toContain('Pixel 10');
    expect(a.description).toMatch(/£410/);            // real buyable from-price
    expect(a.description).toContain('August 2032'); // manufacturer window
    expect(b.description).toMatch(/experimental/i);     // status disclosed in the meta itself
    expect(b.description).not.toMatch(/\bstable\b/i);
    expect(c.description).not.toMatch(/experimental/i);
  });

  it('a sold-out product says so and quotes no buyable price', () => {
    const d = buildProductMeta(soldOut).description;
    expect(d).toMatch(/out of stock/i);
    expect(d).not.toMatch(/from £/);
  });

  it('no longer uses the shared "…Privacy-Focused Android Alternative" template', () => {
    for (const p of [pixel10, pixel11, pixel7, soldOut]) expect(buildProductMeta(p).description).not.toMatch(/Privacy-Focused Android Alternative/);
  });
});

describe('CATALOGUE_COPY (static on-page text)', () => {
  it('has the required H1, an accurate meta description of the right length, and an intro', () => {
    expect(CATALOGUE_COPY.h1).toBe('Buy GrapheneOS Phones in the UK');
    expect(CATALOGUE_COPY.metaDescription.length).toBeGreaterThanOrEqual(70);
    expect(CATALOGUE_COPY.metaDescription.length).toBeLessThanOrEqual(155);
    expect(CATALOGUE_COPY.intro.length).toBeGreaterThan(80);
    expect(CATALOGUE_COPY.intro.length).toBeLessThan(420);
  });
  it('does not fabricate reviews, ratings, customer numbers or guarantees', () => {
    const all = Object.values(CATALOGUE_COPY).flat().join(' ');
    for (const banned of [/reviews?/i, /rated/i, /\b\d+ customers\b/i, /guarantee[ds]?\b/i, /100% secure/i, /unhackable/i, /cannot be hacked/i]) {
      expect(all, `contains ${banned}`).not.toMatch(banned);
    }
  });
  it('the four benefit statements are technically accurate and specific', () => {
    const benefits = CATALOGUE_COPY.benefits;
    expect(benefits).toHaveLength(4);
    for (const b of benefits) { expect(b.title.length).toBeGreaterThan(2); expect(b.text.length).toBeGreaterThan(40); expect(b.text.length).toBeLessThan(150); }
    const text = benefits.map((b) => b.text).join(' ').toLowerCase();
    // accuracy: no "escape Google" hand-waving; mention the actual mechanisms
    expect(text).toMatch(/sandbox(ed)? (google )?play|sandboxed/);
    expect(text).toMatch(/verified boot|re-?lock/);
    expect(text).not.toMatch(/escape google|100%|anonymous/);
  });
  it('retains the commercial title', () => {
    expect(CATALOGUE_COPY.title).toBe('Buy GrapheneOS Phones & De-Googled Pixels UK');
  });
});
