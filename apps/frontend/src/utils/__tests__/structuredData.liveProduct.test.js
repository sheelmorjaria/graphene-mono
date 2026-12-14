import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { generateProductGroupStructuredData } from '../structuredData.js';
import { serialiseJsonLd } from '../../components/SEO/SEOWrapper.jsx';

// A REAL product captured from the production API on 2026-12-14
// (GET /api/products/grapheneos-pixel-10): 18 variations, £424.99–£715,
// 12 in stock / 6 out of stock, with per-variation SKUs. The structured
// data must describe exactly what is for sale.
const product = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), '__fixtures__/pixel-10-api-2026-12-14.json'), 'utf8')
).data;

describe('ProductGroup vs the real Pixel 10 API response', () => {
  const group = generateProductGroupStructuredData(product);

  it('has one Product node per real variation, keyed by real SKU', () => {
    expect(group.hasVariant).toHaveLength(product.variations.length);
    expect(group.hasVariant.map((v) => v.sku).sort()).toEqual(product.variations.map((v) => v.sku).sort());
  });

  it('every offer price and stock state matches the API exactly', () => {
    for (const v of product.variations) {
      const node = group.hasVariant.find((h) => h.sku === v.sku);
      expect(node.offers.price, v.sku).toBe(v.salePrice ?? v.price);
      expect(node.offers.availability, v.sku).toBe(
        v.stockStatus === 'out_of_stock' ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock'
      );
    }
    const out = group.hasVariant.filter((h) => h.offers.availability.includes('OutOfStock')).length;
    expect(out).toBe(6);
  });

  it('serialises to valid, injectable-safe JSON-LD of a sane size', () => {
    const json = serialiseJsonLd(group);
    expect(json).not.toContain('</script>');
    const parsed = JSON.parse(json);
    expect(parsed['@type']).toBe('ProductGroup');
    expect(json.length).toBeLessThan(60 * 1024);
    expect(json).not.toContain(product._id);
  });
});
