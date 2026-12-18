import { describe, it, expect } from 'vitest';
import {
  generateProductStructuredData,
  generateProductGroupStructuredData,
  mapItemCondition
} from '../structuredData.js';
import { serialiseJsonLd } from '../../components/SEO/SEOWrapper.jsx';

// Product structured data for MULTI-VARIANT products (brief §7.3, finding
// F-08). Before 2026-12-14 the live page for a Pixel 10 with 18 variants
// (£425–£715, 6 out of stock) emitted ONE Offer at the minimum price with
// InStock, sku = the Mongo _id, and a priceValidUntil already in the past.

const SITE = 'https://graphene-security.com';

// Shape mirrors the real /api/products/:slug response (captured 2026-12-14).
const buildVariation = (o = {}) => ({
  _id: 'var',
  sku: 'SKU',
  condition: 'good',
  color: 'Obsidian',
  storage: '128GB',
  price: 500,
  salePrice: null,
  stockStatus: 'in_stock',
  stockQuantity: 10,
  images: ['/images/products/10obsidian.jpg'],
  ...o
});

const pixel10 = {
  _id: '69768caa87a0c7ade0019a07',
  name: 'GrapheneOS Pixel 10',
  slug: 'grapheneos-pixel-10',
  shortDescription: 'Pixel 10 with GrapheneOS pre-installed',
  longDescription: 'The Pixel 10 with GrapheneOS pre-installed. Hardware identical to Google Pixel 10.',
  baseModel: '10',
  images: ['/images/products/10obsidian.jpg', '/images/products/10lemongrass.jpg'],
  priceRange: { min: 424.99, max: 715 },
  isInStock: true,
  updatedAt: '2026-11-03T05:17:18.263Z',
  variations: [
    buildVariation({ _id: 'v1', sku: 'PIX-10-128GB-OBSIDIAN-B', price: 424.99, condition: 'good', color: 'Obsidian', storage: '128GB' }),
    buildVariation({ _id: 'v2', sku: 'PIX-10-128GB-OBSIDIAN-A', price: 450, condition: 'excellent', color: 'Obsidian', storage: '128GB', stockStatus: 'out_of_stock', stockQuantity: 0 }),
    buildVariation({ _id: 'v3', sku: 'PIX-10-256GB-LEMONGRASS-B', price: 480, condition: 'good', color: 'Lemongrass', storage: '256GB', salePrice: 455 }),
    buildVariation({ _id: 'v4', sku: 'PIX-10-256GB-OBSIDIAN-C', price: 715, condition: 'fair', color: 'Obsidian', storage: '256GB', images: ['/images/products/10frost.jpg'] })
  ]
};

describe('generateProductGroupStructuredData', () => {
  it('is a ProductGroup with one Product per real variation', () => {
    const g = generateProductGroupStructuredData(pixel10);
    expect(g['@type']).toBe('ProductGroup');
    expect(g.productGroupID).toBe('grapheneos-pixel-10');
    expect(g.url).toBe(`${SITE}/products/grapheneos-pixel-10`);
    expect(g.hasVariant).toHaveLength(4);
    expect(g.hasVariant.every((v) => v['@type'] === 'Product')).toBe(true);
  });

  it('each variant has a stable identifier = its real SKU, never the Mongo _id', () => {
    const g = generateProductGroupStructuredData(pixel10);
    expect(g.hasVariant.map((v) => v.sku).sort()).toEqual(
      ['PIX-10-128GB-OBSIDIAN-A', 'PIX-10-128GB-OBSIDIAN-B', 'PIX-10-256GB-LEMONGRASS-B', 'PIX-10-256GB-OBSIDIAN-C']
    );
    expect(JSON.stringify(g.hasVariant)).not.toContain('69768caa87a0c7ade0019a07');
    expect(JSON.stringify(g.hasVariant)).not.toContain('"_id"');
  });

  it('each variant carries its own price, sale price and availability', () => {
    const g = generateProductGroupStructuredData(pixel10);
    const bySku = Object.fromEntries(g.hasVariant.map((v) => [v.sku, v]));
    expect(bySku['PIX-10-128GB-OBSIDIAN-B'].offers.price).toBe(424.99);
    expect(bySku['PIX-10-128GB-OBSIDIAN-B'].offers.availability).toBe('https://schema.org/InStock');
    // The out-of-stock grade is advertised as out of stock — never InStock
    expect(bySku['PIX-10-128GB-OBSIDIAN-A'].offers.availability).toBe('https://schema.org/OutOfStock');
    // Sale price is what the customer pays
    expect(bySku['PIX-10-256GB-LEMONGRASS-B'].offers.price).toBe(455);
    expect(bySku['PIX-10-256GB-LEMONGRASS-B'].offers.priceCurrency).toBe('GBP');
  });

  it('uses the variant dimensions Google supports (color) and valid properties for the rest', () => {
    const g = generateProductGroupStructuredData(pixel10);
    const v = g.hasVariant[0];
    expect(v.color).toBe('Obsidian');
    expect(v.additionalProperty).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'Storage Capacity', value: '128GB' }),
        expect.objectContaining({ name: 'Condition', value: 'Good' })
      ])
    );
    // Google's grouping dimension is color; storage/condition must not be invented as variesBy
    expect(g.variesBy).toEqual(['color']);
  });

  it('describes every handset as used/remarketed — never new', () => {
    const g = generateProductGroupStructuredData(pixel10);
    for (const v of g.hasVariant) {
      expect(v.offers.itemCondition).toBe('https://schema.org/UsedCondition');
    }
  });

  it('attaches shipping and returns policy from the verified business terms', () => {
    const g = generateProductGroupStructuredData(pixel10);
    const o = g.hasVariant[0].offers;
    expect(o.shippingDetails['@type']).toBe('OfferShippingDetails');
    expect(o.shippingDetails.shippingRate.price).toBe(10.85); // £424.99 handset → "up to £750" band
    expect(o.shippingDetails.shippingRate.priceCurrency).toBe('GBP');
    expect(o.shippingDetails.deliveryTime.transitTime).toEqual(
      expect.objectContaining({ '@type': 'QuantitativeValue', minValue: 1, maxValue: 1, unitCode: 'DAY' })
    );
    expect(o.hasMerchantReturnPolicy['@type']).toBe('MerchantReturnPolicy');
    expect(o.hasMerchantReturnPolicy.merchantReturnDays).toBe(28);
    expect(o.hasMerchantReturnPolicy.returnFees).toBe('https://schema.org/ReturnFeesCustomerResponsibility');
  });

  it('seller references the one organization node; no expired priceValidUntil', () => {
    const g = generateProductGroupStructuredData(pixel10);
    expect(g.hasVariant[0].offers.seller).toEqual({ '@id': `${SITE}/#organization` });
    expect(g.hasVariant[0].offers.url).toBe(`${SITE}/products/grapheneos-pixel-10?variant=PIX-10-128GB-OBSIDIAN-B`);
    expect(g.hasVariant[0].offers.priceValidUntil).toBeUndefined();
  });

  it('uses each variant own image where it has one, else the product images', () => {
    const g = generateProductGroupStructuredData(pixel10);
    const bySku = Object.fromEntries(g.hasVariant.map((v) => [v.sku, v]));
    expect(bySku['PIX-10-256GB-OBSIDIAN-C'].image).toEqual([`${SITE}/images/products/10frost.jpg`]);
    expect(bySku['PIX-10-128GB-OBSIDIAN-B'].image[0]).toBe(`${SITE}/images/products/10obsidian.jpg`);
  });

  it('never emits ratings — there is no review system', () => {
    const g = generateProductGroupStructuredData({ ...pixel10, averageRating: 4.9, numReviews: 300 });
    expect(JSON.stringify(g)).not.toContain('aggregateRating');
    expect(JSON.stringify(g)).not.toContain('review');
  });

  it('is safe against script injection through editable fields', () => {
    const evil = { ...pixel10, name: '</script><script>alert(1)</script>', variations: [buildVariation({ sku: 'X', color: '"}</script>' })] };
    // Assert through the REAL serialiser used by SEOWrapper: JSON.stringify
    // alone leaves a literal "</script>" which closes the element.
    const json = serialiseJsonLd(generateProductGroupStructuredData(evil));
    expect(json).not.toContain('</script>');
    expect(JSON.parse(json)['@type']).toBe('ProductGroup'); // still valid JSON
  });
});

describe('generateProductStructuredData (legacy single-node)', () => {
  it('still works for a product without variations (single offer)', () => {
    const p = { _id: 'p', name: 'X', slug: 'x', images: [], priceRange: { min: 10, max: 10 }, isInStock: true, variations: [] };
    const s = generateProductStructuredData(p);
    expect(s['@type']).toBe('Product');
    expect(s.offers.price).toBe(10);
    expect(s.offers.availability).toBe('https://schema.org/InStock');
  });

  it('sku is no longer the Mongo _id when variations exist (uses the product slug)', () => {
    const s = generateProductStructuredData(pixel10);
    expect(s.sku).not.toBe('69768caa87a0c7ade0019a07');
  });

  it('prices shipping from the band for the advertised "from" price', () => {
    const cheap = { ...pixel10, variations: [buildVariation({ _id: 'a', sku: 'A', price: 900 }), buildVariation({ _id: 'b', sku: 'B', price: 1400 })] };
    expect(generateProductStructuredData(cheap).offers.shippingDetails.shippingRate.price).toBe(13.85);
    const dear = { ...pixel10, variations: [buildVariation({ _id: 'c', sku: 'C', price: 1400 })] };
    expect(generateProductStructuredData(dear).offers.shippingDetails.shippingRate.price).toBe(20.85);
  });
});

// UK delivery is priced by goods value (utils/shippingBands.js). An Offer's
// shippingDetails carries a single rate, so it must be the band for THAT
// offer's price — a £1,199 handset must not advertise the £10.85 band.
describe('shipping rate follows each offer price (UK value bands)', () => {
  it('ProductGroup: every variant carries the band for its own (sale) price', () => {
    const product = {
      ...pixel10,
      variations: [
        buildVariation({ _id: 'v1', sku: 'PIX-425', price: 424.99 }),
        buildVariation({ _id: 'v2', sku: 'PIX-900', price: 900 }),
        buildVariation({ _id: 'v3', sku: 'PIX-1050', price: 1199, salePrice: 1050 }),
        buildVariation({ _id: 'v4', sku: 'PIX-3000', price: 3000 })
      ]
    };
    const g = generateProductGroupStructuredData(product);
    const rateFor = (sku) => g.hasVariant.find((v) => v.sku === sku).offers.shippingDetails.shippingRate.price;
    expect(rateFor('PIX-425')).toBe(10.85);
    expect(rateFor('PIX-900')).toBe(13.85);
    expect(rateFor('PIX-1050')).toBe(20.85);
    expect(rateFor('PIX-3000')).toBe(20.85);
  });
});

describe('mapItemCondition', () => {
  it('maps every catalogue grade to UsedCondition', () => {
    for (const grade of ['excellent', 'good', 'fair', 'new', undefined, null]) {
      expect(mapItemCondition(grade)).toBe('https://schema.org/UsedCondition');
    }
  });
});
