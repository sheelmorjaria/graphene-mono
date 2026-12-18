// Structured data baked into prerendered HTML — AI crawlers and Google read
// these. The default domain MUST match production (VITE_SITE_URL overrides in
// unusual environments).
import { ukShippingRateFor } from './shippingBands.js';

const SITE_URL = import.meta.env.VITE_SITE_URL || 'https://graphene-security.com';

// Stable identity for the business, referenced by seller/publisher nodes.
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;

// ---------------------------------------------------------------------------
// Merchant terms used by Offer.shippingDetails / hasMerchantReturnPolicy.
// Source of truth (verified 2026-12-14; UK rate revised 2026-12-17):
//   shipping  — GET /api/shipping/methods: Royal Mail Special Delivery,
//               "1 business day", GB only, insured, priced by the goods
//               value (utils/shippingBands.js — mirror of the backend table)
//   returns   — /refunds: "You may return most products within 28 days from
//               the date of delivery"; customer pays return postage
//   handling  — product.leadTime on every handset: { minDays: 3, maxDays: 5 }
// If a rate changes in the admin, update shippingBands.js here and in the
// backend — or move these to be read from the API when the product page
// fetches it.
// ---------------------------------------------------------------------------
export const MERCHANT_TERMS = {
  currency: 'GBP',
  shipping: {
    name: 'Royal Mail Special Delivery (insured)',
    transitMinDays: 1,
    transitMaxDays: 1,
    handlingMinDays: 3,
    handlingMaxDays: 5,
    country: 'GB'
  },
  returns: {
    days: 28,
    // Customer posts the handset back at their own cost
    returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
    // Refund via original payment method once the item is received/inspected
    refundType: 'https://schema.org/FullRefund',
    returnMethodCategory: 'https://schema.org/ReturnByMail'
  }
};

const IN_STOCK = 'https://schema.org/InStock';
const OUT_OF_STOCK = 'https://schema.org/OutOfStock';

// Every handset sold is used and professionally prepared with GrapheneOS.
// No grade may be advertised as NewCondition (Google Merchant Center
// condition policy) — the store does not sell factory-sealed devices.
export const mapItemCondition = () => 'https://schema.org/UsedCondition';

const absImage = (src) => (/^https?:\/\//i.test(src || '') ? src : `${SITE_URL}${src}`);
const labelCase = (s) => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1).toLowerCase() : s);

// An Offer carries one rate, so it is the UK band for that offer's own price.
const shippingDetails = (offerPrice) => ({
  "@type": "OfferShippingDetails",
  "shippingRate": {
    "@type": "MonetaryAmount",
    "valueAddedTaxIncluded": true,
    "price": ukShippingRateFor(offerPrice),
    "priceCurrency": MERCHANT_TERMS.currency
  },
  "shippingDestination": {
    "@type": "DefinedRegion",
    "addressCountry": MERCHANT_TERMS.shipping.country
  },
  "deliveryTime": {
    "@type": "ShippingDeliveryTime",
    "handlingTime": {
      "@type": "QuantitativeValue",
      "minValue": MERCHANT_TERMS.shipping.handlingMinDays,
      "maxValue": MERCHANT_TERMS.shipping.handlingMaxDays,
      "unitCode": "DAY"
    },
    "transitTime": {
      "@type": "QuantitativeValue",
      "minValue": MERCHANT_TERMS.shipping.transitMinDays,
      "maxValue": MERCHANT_TERMS.shipping.transitMaxDays,
      "unitCode": "DAY"
    }
  }
});

const returnPolicy = () => ({
  "@type": "MerchantReturnPolicy",
  "applicableCountry": MERCHANT_TERMS.shipping.country,
  "merchantReturnDays": MERCHANT_TERMS.returns.days,
  "returnFees": MERCHANT_TERMS.returns.returnFees,
  "returnMethodCategory": MERCHANT_TERMS.returns.returnMethodCategory,
  "refundType": MERCHANT_TERMS.returns.refundType,
  "url": `${SITE_URL}/refunds`
});

// One stable product-node reference (id + minimal naming) for nodes that need
// to point at a product without redefining it.
const organizationSeller = () => ({ "@id": ORGANIZATION_ID });

// ProductGroup + per-variant Product + Offer for multi-variant handsets
// (Google product-variant structured data). One node per REAL variation from
// the database — nothing is invented, and out-of-stock grades are advertised
// as out of stock.
export const generateProductGroupStructuredData = (product) => {
  const variations = (product.variations || []).filter((v) => v && (v.sku || v._id));
  const productUrl = `${SITE_URL}/products/${product.slug}`;
  const productImages = (product.images || []).map(absImage);

  const hasVariant = variations.map((v) => {
    const variantId = v.sku || v._id;
    const price = v.salePrice ?? v.price;
    const images = (v.images && v.images.length ? v.images : product.images || []).map(absImage);
    return {
      "@type": "Product",
      "@id": `${productUrl}#${variantId}`,
      "sku": variantId,
      "name": `${product.name} — ${v.storage || ''} ${v.color || ''} (${labelCase(v.condition || 'graded')})`.replace(/\s+/g, ' ').trim(),
      "image": images,
      "description": product.description || product.shortDescription,
      "color": v.color || undefined,
      // Storage and grade are not Google grouping dimensions; carry them as
      // additional properties so they stay machine-readable.
      "additionalProperty": [
        v.storage ? { "@type": "PropertyValue", "name": "Storage Capacity", "value": v.storage } : null,
        v.condition ? { "@type": "PropertyValue", "name": "Condition", "value": labelCase(v.condition) } : null
      ].filter(Boolean),
      "offers": {
        "@type": "Offer",
        "url": `${productUrl}?variant=${encodeURIComponent(variantId)}`,
        "priceCurrency": MERCHANT_TERMS.currency,
        "price": price,
        "availability": v.stockStatus === 'out_of_stock' ? OUT_OF_STOCK : IN_STOCK,
        "itemCondition": mapItemCondition(v.condition),
        "seller": organizationSeller(),
        "shippingDetails": shippingDetails(price),
        "hasMerchantReturnPolicy": returnPolicy()
      }
    };
  });

  return {
    "@context": "https://schema.org/",
    "@type": "ProductGroup",
    "@id": `${productUrl}#group`,
    "productGroupID": product.slug,
    "name": product.name,
    "url": productUrl,
    "description": product.description || product.shortDescription,
    "brand": { "@type": "Brand", "name": "Google" },
    "image": productImages,
    // Google's supported grouping dimension for variants
    "variesBy": ["color"],
    "hasVariant": hasVariant
  };
};

// The products API exposes no top-level price: offers live on variations[]
// (salePrice preferred) with a priceRange summary. Derive the advertised
// "from" price for the Offer schema — cheapest BUYABLE variation, skipping
// out-of-stock variants so we never advertise a price that can't be
// purchased; falls back to the full set for entirely sold-out products.
const resolveOfferPrice = (product) => {
  const variations = product.variations || [];
  const buyable = variations.filter((variation) => variation.stockStatus !== 'out_of_stock');
  const pool = buyable.length > 0 ? buyable : variations;
  const variationPrices = pool
    .map((variation) => variation.salePrice ?? variation.price)
    .filter((price) => Number.isFinite(price));
  if (variationPrices.length > 0) {
    return Math.min(...variationPrices);
  }
  return product.priceRange?.min ?? product.price;
};

// Single-node Product for products WITHOUT variations. Multi-variant
// handsets must use generateProductGroupStructuredData — a single collapsed
// Offer cannot represent per-grade price and stock (finding F-08).
export const generateProductStructuredData = (product) => {
  const productUrl = `${SITE_URL}/products/${product.slug}`;
  return {
    "@context": "https://schema.org/",
    "@type": "Product",
    "name": product.name,
    "image": product.images?.map(absImage) || [],
    "description": product.description || product.shortDescription,
    // Stable, human identifier — never the database _id
    "sku": product.sku || product.slug,
    "brand": {
      "@type": "Brand",
      "name": "Google"
    },
    "offers": {
      "@type": "Offer",
      "url": productUrl,
      "priceCurrency": MERCHANT_TERMS.currency,
      "price": resolveOfferPrice(product),
      "availability": product.isInStock ? IN_STOCK : OUT_OF_STOCK,
      "itemCondition": mapItemCondition(product.condition),
      "seller": organizationSeller(),
      "shippingDetails": shippingDetails(resolveOfferPrice(product)),
      "hasMerchantReturnPolicy": returnPolicy()
      // Deliberately NO priceValidUntil: it was baked at build time (+30d)
      // and sat expired in production until the next deploy. Without it,
      // engines fall back to the page date instead of a stale hard deadline.
    }
    // No aggregateRating: the store has no review system. Never fabricate.
  };
};

export const generateOrganizationStructuredData = () => {
  return {
    "@context": "https://schema.org",
    // OnlineStore is a schema.org subtype of Organization — the most specific
    // entity for an e-commerce business.
    "@type": "OnlineStore",
    // Stable identifier so other nodes (WebSite.publisher, Service.provider,
    // BlogPosting.publisher, Offer.seller) can reference the business.
    "@id": ORGANIZATION_ID,
    "name": "Graphene Security",
    // Owner-confirmed 2026-12-14. Never guess a legal entity.
    "legalName": "Privacy Store Ltd",
    // The brand and the company are two names for one entity; say so
    // explicitly so entity resolution does not have to infer it.
    "alternateName": "Privacy Store Ltd",
    "url": SITE_URL,
    // Google renders the knowledge-panel brand logo from this node: square,
    // 512px (minimum 112), crawlable, PNG.
    "logo": {
      "@type": "ImageObject",
      "url": `${SITE_URL}/images/logo-512.png`,
      "width": 512,
      "height": 512
    },
    // States positively who operates the site. The independence line must
    // not use the words "operated by the GrapheneOS project" even negated:
    // extractors drop negations and would read the opposite.
    "description":
      "Graphene Security is the trading name of Privacy Store Ltd, an independent UK retailer that operates this store, selling Google Pixel phones pre-installed with GrapheneOS and providing a professional GrapheneOS installation service. It is not affiliated with or endorsed by the GrapheneOS project.",
    "contactPoint": {
      "@type": "ContactPoint",
      "contactType": "customer service",
      "url": `${SITE_URL}/contact-us`,
      "email": "contact@graphene-security.com",
      "availableLanguage": ["en"]
    },
    // Deliberately NOT linking twitter.com/grapheneos or github.com/GrapheneOS:
    // sameAs asserts identity, and the store is a reseller, not the OS project.
    // Referencing the project's site here would conflate two distinct entities.
    "knowsAbout": [
      "GrapheneOS",
      "Google Pixel",
      "Privacy-focused smartphones",
      "De-googled Android"
    ]
  };
};

export const generateBreadcrumbStructuredData = (breadcrumbs) => {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": breadcrumbs.map((crumb, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": crumb.name,
      "item": crumb.url ? `${SITE_URL}${crumb.url}` : undefined
    }))
  };
};

export const generateSearchActionStructuredData = () => {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}#website`,
    "name": "Graphene Security",
    "url": SITE_URL,
    // Who runs the site, on the site node itself.
    "publisher": { "@id": ORGANIZATION_ID },
    "potentialAction": {
      "@type": "SearchAction",
      "target": {
        "@type": "EntryPoint",
        "urlTemplate": `${SITE_URL}/search?q={search_term_string}`
      },
      "query-input": "required name=search_term_string"
    }
  };
};

// FAQPage schema for AI citation. Answers MUST be plain text — the visible
// FAQ renders JSX, so callers maintain a parallel plain-text list.
export const generateFAQStructuredData = (faqs) => {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "publisher": { "@id": ORGANIZATION_ID },
    "mainEntity": (faqs || []).map((faq) => ({
      "@type": "Question",
      "name": faq.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": faq.answer
      }
    }))
  };
};

// ItemList for catalog/list pages: tells engines this page enumerates these
// products, in this order, at these URLs.
export const generateItemListStructuredData = (products) => {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "itemListElement": (products || []).map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${SITE_URL}/products/${product.slug}`,
      name: product.name
    }))
  };
};

// WebPage (or a subtype like ContactPage) tying every content page into the
// site graph: canonical URL, the site it belongs to, and its breadcrumb
// position — the "sections of the site" structure engines read.
export const generateWebPageStructuredData = ({ name, description, path, type = 'WebPage', breadcrumbs, mainEntity }) => {
  return {
    "@context": "https://schema.org",
    "@type": type,
    "@id": `${SITE_URL}${path}#${type.toLowerCase()}`,
    name,
    ...(description ? { description } : {}),
    url: `${SITE_URL}${path}`,
    // Every page says who publishes it, by reference to the one org node.
    "publisher": { "@id": ORGANIZATION_ID },
    isPartOf: {
      "@type": "WebSite",
      url: SITE_URL,
      name: "Graphene Security"
    },
    ...(mainEntity ? { mainEntity } : {}),
    ...(breadcrumbs ? { breadcrumb: generateBreadcrumbStructuredData(breadcrumbs) } : {})
  };
};

// The /products catalogue: a CollectionPage whose mainEntity is the ItemList
// of every product. This is Google's type for a category/listing page.
export const generateCollectionPageStructuredData = ({ name, description, path, breadcrumbs, products }) => {
  const list = generateItemListStructuredData(products);
  list["@id"] = `${SITE_URL}${path}#products`;
  return generateWebPageStructuredData({
    name,
    description,
    path,
    type: 'CollectionPage',
    breadcrumbs,
    mainEntity: { "@id": list["@id"] }
  });
};

// Minimal reference to the canonical business node so every page expresses
// ONE organization entity (defined in full by generateOrganizationStructuredData).
const organizationRef = () => ({ "@id": ORGANIZATION_ID, name: "Graphene Security", url: SITE_URL });

// BlogPosting for articles from the static registry (src/data/blogPosts.js).
// Author and reviewer are the named people in the registry (post.author /
// post.reviewer); publisher is the store. Nothing here ever attributes an
// article to the GrapheneOS project.
export const generateBlogPostingStructuredData = (post) => {
  const author = post.author ? { "@type": "Person", name: post.author } : organizationRef();
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    url: `${SITE_URL}/blog/${post.slug}`,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${SITE_URL}/blog/${post.slug}`
    },
    datePublished: post.datePublished,
    dateModified: post.dateModified || post.datePublished,
    image: [`${SITE_URL}/og-image.jpg`],
    author,
    ...(post.reviewer ? { reviewedBy: { "@type": "Person", name: post.reviewer } } : {}),
    publisher: {
      ...organizationRef(),
      "logo": {
        "@type": "ImageObject",
        "url": `${SITE_URL}/images/logo-512.png`
      }
    },
    ...(post.keywords?.length ? { keywords: post.keywords.join(', ') } : {}),
    isPartOf: {
      "@type": "WebSite",
      url: SITE_URL,
      name: "Graphene Security"
    }
  };
};
