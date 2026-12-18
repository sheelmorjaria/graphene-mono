import { describe, it, expect } from 'vitest';
import { buildMerchantFeedXml, mapAvailability, mapCondition, MERCHANT_TERMS } from '../merchantFeed.js';
import { ukShippingRateFor } from '../../config/shippingBands.js';

// Google Merchant Center product feed (brief Priority 4 "feed compatibility"
// and GS-019). One <item> per PURCHASABLE variation, so feed price,
// availability and condition match the product page and checkout exactly.
// Rules: never invent GTIN/MPN; handsets are used/refurbished (never "new");
// XML-escape everything; no customer data; no services or digital products.

const v = (o = {}) => ({ _id: 'x', sku: 'SKU', condition: 'good', color: 'Obsidian', storage: '128GB', price: 300, salePrice: null, stockStatus: 'in_stock', images: ['/images/products/x.jpg'], ...o });
const pixel10 = {
  _id: 'p10', name: 'GrapheneOS Pixel 10', slug: 'grapheneos-pixel-10', baseModel: '10', isActive: true, status: 'active',
  shortDescription: 'Pixel 10 with GrapheneOS', images: ['/images/products/10obsidian.jpg'],
  variations: [
    v({ _id: 'a', sku: 'PIX-10-128GB-OBSIDIAN-B', price: 410 }),
    v({ _id: 'b', sku: 'PIX-10-256GB-FROST-A', price: 520, salePrice: 480, color: 'Frost', storage: '256GB', condition: 'excellent' }),
    v({ _id: 'c', sku: 'PIX-10-256GB-INDIGO-C', price: 430, color: 'Indigo', storage: '256GB', condition: 'fair', stockStatus: 'out_of_stock' })
  ]
};
const pixel11 = { _id: 'p11', name: 'GrapheneOS Pixel 11', slug: 'pixel-11', baseModel: 'Pixel 11', isActive: true, variations: [v({ _id: 'd', sku: 'PIX-11-256GB-HIBISCUS-B', price: 585, color: 'Hibiscus', storage: '256GB' })] };
const inactive = { _id: 'off', name: 'GrapheneOS Pixel 9', slug: 'grapheneos-pixel-9', baseModel: '9', isActive: false, variations: [v({ _id: 'e', price: 300 })] };
const draft = { _id: 'dr', name: 'GrapheneOS Pixel 9a', slug: 'x', baseModel: '9a', status: 'draft', variations: [v({ _id: 'f' })] };

describe('buildMerchantFeedXml', () => {
  const xml = buildMerchantFeedXml([pixel10, pixel11, inactive, draft], { origin: 'https://graphene-security.com' });

  it('is a valid RSS 2.0 feed with the g: namespace and no inactive/draft products', () => {
    expect(xml).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>/);
    expect(xml).toContain('<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"');
    expect(xml.match(/<item>/g)).toHaveLength(4); // 3 Pixel 10 + 1 Pixel 11 (out-of-stock included, honestly labelled)
    expect(xml).not.toContain('grapheneos-pixel-9"');
    expect(xml).not.toContain('Pixel 9a');
  });

  it('each item: stable id = variation SKU, link to the product with ?variant=, title names model/size/colour/grade', () => {
    const first = xml.match(/<item>[\s\S]*?<\/item>/)[0];
    expect(first).toContain('<g:id>PIX-10-128GB-OBSIDIAN-B</g:id>');
    expect(first).toContain('<link>https://graphene-security.com/products/grapheneos-pixel-10?variant=PIX-10-128GB-OBSIDIAN-B</link>');
    expect(first).toMatch(/<title>GrapheneOS Pixel 10 128GB Obsidian \(Good\)/);
    expect(first).toContain('<g:item_group_id>grapheneos-pixel-10</g:item_group_id>');
  });

  it('price is the sale price when present (GBP, VAT-inclusive consumer price), availability and condition are accurate', () => {
    const items = [...xml.matchAll(/<item>[\s\S]*?<\/item>/g)].map((m) => m[0]);
    const sale = items.find((i) => i.includes('PIX-10-256GB-FROST-A'));
    expect(sale).toContain('<g:price>480.00 GBP</g:price>');
    expect(sale).toContain('<g:availability>in_stock</g:availability>');
    const oos = items.find((i) => i.includes('PIX-10-256GB-INDIGO-C'));
    expect(oos).toContain('<g:availability>out_of_stock</g:availability>');
    for (const i of items) expect(i).toContain('<g:condition>used</g:condition>');
    expect(xml).not.toContain('<g:condition>new</g:condition>');
  });

  it('brand Google, product_type, absolute image_link, google_product_category', () => {
    expect(xml).toContain('<g:brand>Google</g:brand>');
    expect(xml).toContain('<g:product_type>GrapheneOS Phone &gt; Pixel 10</g:product_type>');
    // variation image wins when present (matches what the product page shows for that variant)
    expect(xml).toContain('<g:image_link>https://graphene-security.com/images/products/x.jpg</g:image_link>');
    // and falls back to the product image when a variation has none
    const noVarImg = buildMerchantFeedXml([{ ...pixel10, variations: [v({ _id: 'z', sku: 'NOIMG', images: [] })] }], { origin: 'https://graphene-security.com' });
    expect(noVarImg).toContain('<g:image_link>https://graphene-security.com/images/products/10obsidian.jpg</g:image_link>');
    expect(xml).toContain('<g:google_product_category>263</g:google_product_category>'); // Electronics > Communications > Telephony > Mobile Phones
  });

  it('shipping and returns come from the verified merchant terms, on every item', () => {
    const items = [...xml.matchAll(/<item>[\s\S]*?<\/item>/g)].map((m) => m[0]);
    for (const i of items) {
      expect(i).toContain('<g:shipping>\n      <g:country>GB</g:country>');
      expect(i).toContain(`<g:min_handling_time>${MERCHANT_TERMS.shipping.handlingMinDays}</g:min_handling_time>`);
      // RSS form: country lives inside g:shipping (ship_country is the tab-feed name)
      expect(i).toMatch(/<g:shipping>[\s\S]*?<g:country>GB<\/g:country>/);
      expect(i).toContain('<g:return_policy_country>GB</g:return_policy_country>');
      expect(i).toContain(`<g:return_policy_days>${MERCHANT_TERMS.returns.days}</g:return_policy_days>`);
    }
  });

  // UK delivery is priced by goods value (config/shippingBands.js); the feed
  // describes buying that one item, so the item's own price picks the band.
  it('UK shipping price follows the order-value band for the item price', () => {
    const items = [...xml.matchAll(/<item>[\s\S]*?<\/item>/g)].map((m) => m[0]);
    for (const i of items) {
      const itemPrice = Number(i.match(/<g:price>([\d.]+) GBP<\/g:price>/)[1]);
      const shipping = Number(i.match(/<g:shipping>[\s\S]*?<g:price>([\d.]+) GBP<\/g:price>/)[1]);
      expect(shipping).toBe(ukShippingRateFor(itemPrice));
    }
    // the fixtures are all £750 or under
    expect(items.every((i) => /<g:shipping>[\s\S]*?<g:price>10\.85 GBP<\/g:price>/.test(i))).toBe(true);
  });

  it('higher-value handsets carry the higher bands, sale price when present', () => {
    const pricey = {
      ...pixel10,
      variations: [
        v({ _id: 'p1', sku: 'PIX-900', price: 900 }),
        v({ _id: 'p2', sku: 'PIX-1199', price: 1199, salePrice: 1050 }),
        v({ _id: 'p3', sku: 'PIX-3000', price: 3000 })
      ]
    };
    const feed = buildMerchantFeedXml([pricey], { origin: 'https://graphene-security.com' });
    const shippingFor = (sku) =>
      feed.match(new RegExp(`<g:id>${sku}</g:id>[\\s\\S]*?<g:shipping>[\\s\\S]*?<g:price>([\\d.]+) GBP`))[1];
    expect(shippingFor('PIX-900')).toBe('13.85');
    expect(shippingFor('PIX-1199')).toBe('20.85'); // £1,050 sale price is above £1,000
    expect(shippingFor('PIX-3000')).toBe('20.85'); // top band covers anything above £2,500
  });

  it('never invents GTIN or MPN (identifiers are set to FALSE only where genuinely absent)', () => {
    expect(xml).not.toMatch(/<g:gtin>\d+/);
    expect(xml).not.toMatch(/<g:mpn>[A-Z]/);
    // We have real, unique SKUs per variation — those are the merchant ids.
    expect(xml.match(/<g:id>PIX-/g)).toHaveLength(4);
  });

  it('XML-escapes ampersands and quotes in names and descriptions', () => {
    const x = buildMerchantFeedXml([{ ...pixel10, name: 'A & B "Phone" <Pixel>', shortDescription: 'Safe & sound <script>' }], { origin: 'https://x.test' });
    expect(x).toContain('A &amp; B &quot;Phone&quot; &lt;Pixel&gt;');
    expect(x).not.toContain('<script>');
    expect(x).toContain('Safe &amp; sound &lt;script&gt;');
  });

  it('no customer data, no services or digital products, no tracking params in links', () => {
    expect(xml).not.toMatch(/utm_|gclid|fbclid/);
    expect(xml).not.toMatch(/email|@|customer/i);
    expect(xml).not.toMatch(/flash|aegis|licence|license/i);
  });
});

describe('mapAvailability / mapCondition', () => {
  it('maps stock statuses to Merchant Center values', () => {
    expect(mapAvailability('in_stock')).toBe('in_stock');
    expect(mapAvailability('low_stock')).toBe('in_stock');
    expect(mapAvailability('out_of_stock')).toBe('out_of_stock');
    expect(mapAvailability(undefined)).toBe('out_of_stock'); // fail closed
  });
  it('every catalogue grade is used/refurbished — never new', () => {
    for (const c of ['excellent', 'good', 'fair', 'new', undefined]) expect(mapCondition(c)).toBe('used');
  });
});
