// Catalogue derivation layer. Everything the /products page shows — card
// facts, the comparison table, model summaries, budget/premium grouping and
// the structured data — is computed here from the product API payload plus
// deviceSupport.js, so prices, availability and support dates have exactly
// one source of truth and can never drift between the catalogue, the
// product pages and the schema.
//
// Rules:
//  - "from" price is the cheapest BUYABLE variant (sale price wins); sold-out
//    variants are never advertised as a buyable price
//  - support dates come from DEVICE_SUPPORT_TIMELINE; status (stable vs
//    experimental) from getSupportStatus. Nothing per-model is hard-coded.
//  - product URLs are the existing slugs — never rewritten here.

import { getSupportInfo, getSupportStatus, normalizeBaseModel, SUPPORT_STATUS_EXPERIMENTAL } from './deviceSupport.js';

const storageOrder = (s) => {
  const n = parseInt(String(s).replace(/[^0-9]/g, ''), 10) || 0;
  return /TB/i.test(s) ? n * 1024 : n; // 1TB sorts after 512GB
};
const priceOf = (v) => (v && typeof v === 'object' ? (v.salePrice ?? v.price) : null);
const validPrice = (p) => Number.isFinite(p);

// Display name without the store prefix: "GrapheneOS Pixel 10" -> "Pixel 10",
// so comparisons and summaries read naturally. Falls back to baseModel.
export const displayName = (product) => {
  const fromName = String(product?.name || '').replace(/^grapheneos\s+/i, '').trim();
  if (fromName) return fromName;
  const b = normalizeBaseModel(product?.baseModel);
  return b ? `Pixel ${b}` : product?.name || 'Pixel';
};

// "March 2033" -> 2033 * 12 + 2: support windows must compare by END date,
// because launch years collide (Pixel 10a and Pixel 11 both launched 2026)
const SUPPORT_MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const supportEndIndex = (supportEnd) => {
  const match = /^([A-Za-z]+)\s+(\d{4})$/.exec(String(supportEnd || ''));
  if (!match) return null;
  const month = SUPPORT_MONTHS.indexOf(match[1].toLowerCase());
  return month < 0 ? null : Number(match[2]) * 12 + month;
};

// Build the canonical catalogue model for one product.
export const buildCatalogueModel = (product) => {
  const variations = Array.isArray(product?.variations) ? product.variations : [];
  const buyable = variations.filter((v) => v && v.stockStatus !== 'out_of_stock');
  const buyablePrices = buyable.map(priceOf).filter(validPrice);
  const allPrices = variations.map(priceOf).filter(validPrice);

  const baseModel = normalizeBaseModel(product?.baseModel) || displayName(product).replace(/^Pixel\s+/i, '');
  const support = getSupportInfo(baseModel);
  const supportStatus = getSupportStatus(baseModel);

  return {
    id: product?._id || product?.id || product?.slug || '',
    name: product?.name || '',
    display: displayName(product),
    baseModel,
    slug: product?.slug || '',
    url: product?.slug ? `/products/${product.slug}` : '/products',
    // Descriptive, crawlable anchor text (replaces 21 identical "View Details")
    linkText: product?.name || `GrapheneOS ${displayName(product)}`,
    shortDescription: product?.shortDescription || '',

    storage: [...new Set(variations.map((v) => v?.storage).filter(Boolean))].sort((a, b) => storageOrder(a) - storageOrder(b)),
    colours: [...new Set(variations.map((v) => v?.color).filter(Boolean))].sort(),
    conditions: [...new Set(variations.map((v) => v?.condition).filter(Boolean))].sort(),

    priceMin: allPrices.length ? Math.min(...allPrices) : null,
    priceMax: allPrices.length ? Math.max(...allPrices) : null,
    buyablePrice: buyablePrices.length
      ? { min: Math.min(...buyablePrices), max: Math.max(...buyablePrices) }
      : null,
    inStockCount: buyable.length,
    variantCount: variations.length,
    soldOut: buyable.length === 0,
    inStock: buyable.length > 0,
    availability: buyable.length === 0 ? 'out_of_stock' : variations.every((v) => v.stockStatus === 'low_stock') ? 'low_stock' : 'in_stock',

    supportEnd: support?.supportEnd || null,
    // "March 2033" -> 2033 * 12 + 2, so windows compare by END date: launch
    // years collide (Pixel 10a and Pixel 11 both launched 2026)
    supportEndIndex: supportEndIndex(support?.supportEnd),
    launchYear: support?.launch || null,
    supportStatus,
    experimental: supportStatus === SUPPORT_STATUS_EXPERIMENTAL
  };
};

const gbp = (n) => `£${Number(n).toFixed(0)}`;

// One concise, model-specific sentence block for a model card / comparison.
// Generated from data so it cannot repeat the old template for every model.
export const summarizeModel = (m) => {
  if (!m) return '';
  // No variant data at all (legacy / API shape without variations[]): we
  // cannot describe configurations, so say nothing rather than mis-report
  // stock. The card falls back to the product's own shortDescription.
  if (m.variantCount === 0) return '';
  if (m.soldOut) {
    return `${m.display} is listed but every configuration is currently out of stock. Manufacturer security updates are guaranteed until ${m.supportEnd || 'see product page'}.`;
  }
  const sizes = m.storage.length ? m.storage.join(' and ') : 'a single storage tier';
  const colours = `${m.colours.length} colour${m.colours.length === 1 ? '' : 's'}`;
  const grades = m.conditions.map((c) => c).join(', ');
  const price = m.buyablePrice
    ? (m.buyablePrice.min === m.buyablePrice.max ? `£${m.buyablePrice.min.toFixed(0)}`
      : `£${m.buyablePrice.min.toFixed(0)}–£${m.buyablePrice.max.toFixed(0)}`)
    : '';
  const status = m.experimental
    ? ' GrapheneOS support is currently classed as experimental by the GrapheneOS project.'
    : '';
  return (
    `${m.display}: ${sizes}, ${colours}, ${grades} grades, ${m.inStockCount} configuration${m.inStockCount === 1 ? '' : 's'} in stock from ${price}. ` +
    `Manufacturer security updates guaranteed until ${m.supportEnd || 'see product page'}.${status}`
  );
};

// Per-product <title> and meta description, generated from the real
// variants so every model gets a unique, accurate snippet (all 21 shared one
// template before). SEOWrapper appends " | Graphene Security" to the title.
// Descriptions stay under Google's ~155-char truncation and disclose the
// experimental status in the snippet itself.
export const buildProductMeta = (product) => {
  const m = buildCatalogueModel(product);
  const title = `Buy GrapheneOS ${m.display} UK`;
  const until = m.supportEnd || 'see product page';
  if (m.soldOut) {
    return { title, description: `${m.display} with GrapheneOS — currently out of stock in every configuration. Security updates guaranteed until ${until}.` };
  }
  const sizes = m.storage.length ? m.storage.join(' or ') : '';
  const from = m.buyablePrice ? gbp(m.buyablePrice.min) : '';
  // The experimental disclosure is never dropped to make room — trim elsewhere.
  const experimental = m.experimental ? ' Experimental GrapheneOS build.' : '';
  const description =
    `${m.display} with GrapheneOS installed and verified` +
    (sizes ? `, ${sizes}` : '') +
    (from ? `, from ${from} in ${m.colours.length} colours` : '') +
    `. Security updates until ${until}.${experimental}`;
  // Hard ceiling 160: if a long model name pushes past it, drop the colour clause first
  const trimmed = description.length <= 160 ? description : description.replace(/ in \d+ colours/, '');
  return { title, description: trimmed };
};

// Comparison rows, newest generation first (Folds after their generation's
// slabs). Column values are what the table renders.
const generationOf = (m) => parseInt(m.baseModel, 10) || 0;
const rank = (m) => {
  if (/fold/i.test(m.baseModel)) return generationOf(m) * 10 + 1;
  return generationOf(m) * 10 + (/a$/i.test(m.baseModel) ? 5 : 0) + 2; // "10a" after "10"
};

export const buildComparisonTable = (products) =>
  (products || []).map(buildCatalogueModel).sort((a, b) => rank(b) - rank(a));

// Budget vs premium: relative to the median buyable "from" price of the
// catalogue. Sold-out models are excluded (they are not a choice).
export const splitBudgetPremium = (models) => {
  const buyable = (models || []).filter((m) => !m.soldOut && m.buyablePrice);
  const prices = buyable.map((m) => m.buyablePrice.min).sort((a, b) => a - b);
  if (!prices.length) return { budget: [], premium: [], median: null };
  const mid = Math.floor(prices.length / 2);
  const median = prices.length % 2 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;
  return {
    median,
    budget: buyable.filter((m) => m.buyablePrice.min < median).sort((a, b) => a.buyablePrice.min - b.buyablePrice.min),
    premium: buyable.filter((m) => m.buyablePrice.min >= median).sort((a, b) => a.buyablePrice.min - b.buyablePrice.min)
  };
};

// Aggregate facts for the intro / buying-guide copy. All derived.
export const catalogFacts = (products) => {
  const models = (products || []).map(buildCatalogueModel);
  const buyable = models.filter((m) => m.buyablePrice);
  const mins = buyable.map((m) => m.buyablePrice.min);
  const maxs = buyable.map((m) => m.buyablePrice.max);
  return {
    totalModels: models.length,
    inStockModels: buyable.length,
    experimentalModels: models.filter((m) => m.experimental).map((m) => m.display),
    minPrice: mins.length ? Math.min(...mins) : null,
    maxPrice: maxs.length ? Math.max(...maxs) : null,
    storageTiers: [...new Set(models.flatMap((m) => m.storage))].sort((a, b) => storageOrder(a) - storageOrder(b)),
    formatPrice: gbp
  };
};

// Static on-page copy. Technically accurate; no fabricated reviews, ratings,
// customer counts or guarantees. British English.
export const CATALOGUE_COPY = {
  title: 'Buy GrapheneOS Phones & De-Googled Pixels UK',
  h1: 'Buy GrapheneOS Phones in the UK',
  // 151 chars — Google truncates meta descriptions around 155
  metaDescription:
    'Google Pixels with GrapheneOS pre-installed. Compare models, storage, colours and grades; ' +
    'insured UK delivery and 28-day returns. Independent UK retailer.',
  intro:
    'Every phone here is a genuine Google Pixel with GrapheneOS installed, verified and re-locked before dispatch. ' +
    'Choose the model, storage, colour and condition that suits you; each configuration is a real, separately priced variant, ' +
    'and the price you see is the price you pay at checkout.',

  benefits: [
    {
      title: 'Ready to use out of the box',
      text: 'GrapheneOS is installed, verified and the bootloader is re-locked before shipping, so verified boot stays intact.'
    },
    {
      title: 'No Google apps by default',
      text: 'Ships without Google Play Services. If you need particular apps, the optional sandboxed Google Play runs without special privileges.'
    },
    {
      title: 'Hardened and verified',
      text: 'GrapheneOS adds hardened memory protections, a hardened malloc, per-app Network and Sensors permission toggles, and strict verified boot.'
    },
    {
      title: 'Your apps, your choice',
      text: 'Install from F-Droid or Aurora Store, or use sandboxed Google Play. Most UK banking and messaging apps work; check compatibility before buying.'
    }
  ]
};
