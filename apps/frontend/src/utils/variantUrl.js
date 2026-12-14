// Shareable, crawlable variant deep links: /products/<slug>?variant=<sku>
//
// The product page is a single-URL variant architecture: the canonical is the
// parent product URL (query strings are dropped from canonicals and Open
// Graph URLs by SEOWrapper), and ?variant= only preselects a configuration.
// The ProductGroup structured data advertises one such URL per variation.

export const VARIANT_PARAM = 'variant';

// Read the variant id from a location.search string. Returns a string or null.
export const parseVariantFromSearch = (search) => {
  if (!search || typeof search !== 'string') return null;
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const value = params.get(VARIANT_PARAM);
  return value ? value : null;
};

// Resolve a variant id (SKU preferred, document _id accepted) to a variation.
// Strict equality on strings only — anything else (objects, arrays, unknown
// ids) resolves to nothing rather than a guessed match.
export const findVariationByVariantId = (variations, variantId) => {
  if (!Array.isArray(variations) || typeof variantId !== 'string' || !variantId) return null;
  return variations.find((v) => v && v.sku === variantId)
    || variations.find((v) => v && v._id === variantId)
    || null;
};

// Build the query string with URLSearchParams so it round-trips exactly with
// parseVariantFromSearch (spaces become "+", etc.).
export const variantToSearch = (variantId) => {
  if (!variantId) return '';
  const params = new URLSearchParams();
  params.set(VARIANT_PARAM, variantId);
  return `?${params.toString()}`;
};

export const buildVariantUrl = (pageUrl, variantId) => `${pageUrl}${variantToSearch(variantId)}`;
