import { describe, it, expect } from 'vitest';
import {
  parseVariantFromSearch,
  variantToSearch,
  findVariationByVariantId,
  buildVariantUrl,
  VARIANT_PARAM
} from '../variantUrl.js';

// Shareable variant URLs (brief §7.3 / GS-016). The ProductGroup structured
// data advertises an offer URL per variation: /products/<slug>?variant=<sku>.
// Those links must resolve to the correct configuration, and a bad value
// must never break the page.

const variations = [
  { _id: 'v1', sku: 'PIX-10-128GB-OBSIDIAN-B', stockStatus: 'in_stock' },
  { _id: 'v2', sku: 'PIX-10-256GB-LEMONGRASS-B', stockStatus: 'out_of_stock' },
  { _id: '68f0abc', sku: 'PIX-10-256GB-OBSIDIAN-C', stockStatus: 'in_stock' }
];

describe('variantUrl', () => {
  it('uses the documented query parameter', () => {
    expect(VARIANT_PARAM).toBe('variant');
  });

  it('reads the variant id from a search string', () => {
    expect(parseVariantFromSearch('?variant=PIX-10-128GB-OBSIDIAN-B')).toBe('PIX-10-128GB-OBSIDIAN-B');
    expect(parseVariantFromSearch('?utm_source=x&variant=ABC&page=2')).toBe('ABC');
    expect(parseVariantFromSearch('')).toBeNull();
    expect(parseVariantFromSearch('?foo=bar')).toBeNull();
    expect(parseVariantFromSearch(undefined)).toBeNull();
  });

  it('is not confused by encoded or odd values', () => {
    expect(parseVariantFromSearch('?variant=A%2BB')).toBe('A+B');
    expect(parseVariantFromSearch('?variant=%3Cscript%3E')).toBe('<script>');
    expect(parseVariantFromSearch('?variant=')).toBeNull(); // empty = absent
  });

  it('resolves a variation by SKU, falling back to the document _id', () => {
    expect(findVariationByVariantId(variations, 'PIX-10-128GB-OBSIDIAN-B')._id).toBe('v1');
    expect(findVariationByVariantId(variations, '68f0abc')._id).toBe('68f0abc');
  });

  it('returns null for an unknown or unsafe variant id — never a guess', () => {
    expect(findVariationByVariantId(variations, 'NOPE')).toBeNull();
    expect(findVariationByVariantId(variations, '')).toBeNull();
    expect(findVariationByVariantId(variations, null)).toBeNull();
    expect(findVariationByVariantId(variations, { $ne: null })).toBeNull(); // no operator injection
    expect(findVariationByVariantId(undefined, 'x')).toBeNull();
  });

  it('builds a canonical-page URL that keeps other meaningful params', () => {
    expect(variantToSearch('PIX-10-128GB-OBSIDIAN-B')).toBe('?variant=PIX-10-128GB-OBSIDIAN-B');
    expect(buildVariantUrl('/products/grapheneos-pixel-10', 'A B')).toBe(
      '/products/grapheneos-pixel-10?variant=A+B'
    );
    expect(buildVariantUrl('/products/grapheneos-pixel-10', null)).toBe('/products/grapheneos-pixel-10');
    // absolute site URL form for structured data
    expect(buildVariantUrl('https://graphene-security.com/products/x', 'SKU-1')).toBe(
      'https://graphene-security.com/products/x?variant=SKU-1'
    );
  });

  it('a deep link to an out-of-stock variation resolves (page must show it as unavailable, not hide it)', () => {
    const v = findVariationByVariantId(variations, 'PIX-10-256GB-LEMONGRASS-B');
    expect(v.stockStatus).toBe('out_of_stock');
  });
});
