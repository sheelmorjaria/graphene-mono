// Google Merchant Center product feed — RSS 2.0 with the g: namespace.
//
// One <item> per PURCHASABLE VARIATION, so the feed's price, availability and
// condition match the product page and checkout exactly (brief: "feed prices
// match product pages and checkout", "feed conditions and availability are
// accurate"). The item id is the variation SKU (stable, unique) and
// item_group_id is the product slug, so Merchant Center groups variants the
// same way the catalogue does.
//
// Honesty rules (Google product data specification + store policy):
//  - handsets are used / refurbished and professionally prepared — condition
//    is "used" for every grade; nothing is ever "new"
//  - no GTIN or MPN is invented. Refurbished, re-locked handsets are not
//    sold under the manufacturer's part identity, so neither is supplied.
//  - only active, published products are listed; inactive and drafts never
//  - services (flashing) and digital products (Aegis) are not included here
//  - no customer data, no tracking parameters
//
// Merchant terms mirror apps/frontend/src/utils/structuredData.js
// MERCHANT_TERMS (same verified business facts: Royal Mail Special Delivery
// insured, priced by goods value per config/shippingBands.js; 3–5 day
// handling, 1 day transit; 28-day returns, customer pays return postage).
// Update both together.

import { ukShippingRateFor } from '../config/shippingBands.js';

export const MERCHANT_TERMS = {
  currency: 'GBP',
  shipping: { handlingMinDays: 3, handlingMaxDays: 5, transitMinDays: 1, transitMaxDays: 1, country: 'GB' },
  returns: { days: 28 }
};

// Google product category: Electronics > Communications > Telephony > Mobile Phones
const GOOGLE_PRODUCT_CATEGORY = '263';
const ORIGIN = 'https://graphene-security.com';

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const label = (s) => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : '');
const money = (n) => `${Number(n).toFixed(2)} ${MERCHANT_TERMS.currency}`;
const bare = (baseModel) => String(baseModel || '').replace(/^.*?\bPixel\s+/i, '').trim();

// Merchant Center availability values. Fail CLOSED: unknown → out_of_stock.
export const mapAvailability = (stockStatus) =>
  stockStatus === 'in_stock' || stockStatus === 'low_stock' ? 'in_stock' : 'out_of_stock';

// Every catalogue grade is a used / refurbished handset.
export const mapCondition = () => 'used';

const isListed = (p) => p && p.isActive !== false && p.status !== 'draft' && p.status !== 'archived';

// The feed describes buying this one item, so its own price picks the UK band.
const shippingBlock = (itemPrice) => `    <g:shipping>
      <g:country>${MERCHANT_TERMS.shipping.country}</g:country>
      <g:service>Royal Mail Special Delivery (insured)</g:service>
      <g:price>${money(ukShippingRateFor(itemPrice))}</g:price>
      <g:min_handling_time>${MERCHANT_TERMS.shipping.handlingMinDays}</g:min_handling_time>
      <g:max_handling_time>${MERCHANT_TERMS.shipping.handlingMaxDays}</g:max_handling_time>
      <g:min_transit_time>${MERCHANT_TERMS.shipping.transitMinDays}</g:min_transit_time>
      <g:max_transit_time>${MERCHANT_TERMS.shipping.transitMaxDays}</g:max_transit_time>
    </g:shipping>`;

const returnsBlock = () => `    <g:return_policy>
      <g:return_policy_country>${MERCHANT_TERMS.shipping.country}</g:return_policy_country>
      <g:return_policy_days>${MERCHANT_TERMS.returns.days}</g:return_policy_days>
      <g:return_shipping_fee responsible_party="buyer"></g:return_shipping_fee>
    </g:return_policy>`;

const item = (product, variation) => {
  const sku = variation.sku || `${product.slug}-${variation._id}`;
  const model = bare(product.baseModel) || product.name.replace(/^GrapheneOS\s+/i, '');
  const title = `${product.name.replace(/^GrapheneOS\s+/i, 'GrapheneOS ')} ${variation.storage || ''} ${variation.color || ''} (${label(variation.condition)})`
    .replace(/\s+/g, ' ').trim();
  const link = `${ORIGIN}/products/${product.slug}?variant=${encodeURIComponent(sku)}`;
  const image = (variation.images && variation.images[0]) || (product.images && product.images[0]) || null;
  const imageUrl = image ? (/^https?:\/\//i.test(image) ? image : `${ORIGIN}${image}`) : null;
  const description = product.shortDescription || product.longDescription || `${product.name} with GrapheneOS pre-installed.`;

  return `  <item>
    <g:id>${esc(sku)}</g:id>
    <g:item_group_id>${esc(product.slug)}</g:item_group_id>
    <title>${esc(title)}</title>
    <description>${esc(description)}</description>
    <link>${esc(link)}</link>
    ${imageUrl ? `<g:image_link>${esc(imageUrl)}</g:image_link>` : ''}
    <g:additional_image_link>${esc(`${ORIGIN}/og-image.jpg`)}</g:additional_image_link>
    <g:brand>Google</g:brand>
    <g:condition>${mapCondition(variation.condition)}</g:condition>
    <g:price>${money(variation.salePrice ?? variation.price)}</g:price>
    <g:availability>${mapAvailability(variation.stockStatus)}</g:availability>
    <g:quantity>${Math.max(0, Number(variation.stockQuantity) || 0)}</g:quantity>
    <g:product_type>${esc(`GrapheneOS Phone > ${model ? `Pixel ${model}` : product.name}`)}</g:product_type>
    <g:google_product_category>${GOOGLE_PRODUCT_CATEGORY}</g:google_product_category>
    ${variation.color ? `<g:color>${esc(variation.color)}</g:color>` : ''}
    <g:adult>no</g:adult>
    ${shippingBlock(variation.salePrice ?? variation.price)}
    ${returnsBlock()}
  </item>`;
};

export const buildMerchantFeedXml = (products, { origin = ORIGIN } = {}) => {
  const listed = (products || []).filter(isListed);
  const items = listed.flatMap((p) =>
    (p.variations || []).filter((v) => v && Number.isFinite(v.price ?? v.salePrice)).map((v) => item(p, v))
  );
  const updated = new Date().toUTCString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Graphene Security — GrapheneOS Phones</title>
    <link>${origin}/products</link>
    <description>Google Pixel phones with GrapheneOS pre-installed, from an independent UK retailer.</description>
    <lastBuildDate>${updated}</lastBuildDate>
${items.join('\n')}
  </channel>
</rss>
`;
};
