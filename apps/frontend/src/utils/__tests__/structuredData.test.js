import { describe, it, expect } from 'vitest';
import {
  generateProductStructuredData,
  generateOrganizationStructuredData,
  generateBlogPostingStructuredData,
  generateFAQStructuredData,
  generateItemListStructuredData,
  generateWebPageStructuredData,
  generateSearchActionStructuredData,
  generateCollectionPageStructuredData
} from '../structuredData.js';

// These schemas are baked into the prerendered HTML that AI crawlers read —
// wrong domains, missing prices or entity conflation ship straight to prod.

const buildProduct = (overrides = {}) => ({
  _id: 'prod1',
  name: 'GrapheneOS Pixel 7A',
  slug: 'grapheneos-pixel-7a',
  description: 'Privacy phone',
  images: ['/images/7a.jpg'],
  // The REAL API shape: price lives on variations, plus priceRange/isInStock.
  variations: [
    { price: 265, salePrice: null, stockStatus: 'in_stock' },
    { price: 300, salePrice: 280, stockStatus: 'in_stock' }
  ],
  priceRange: { min: 265, max: 300 },
  isInStock: true,
  ...overrides
});

describe('generateProductStructuredData', () => {
  it('derives the offer price from variations (API has no product.price)', () => {
    const schema = generateProductStructuredData(buildProduct());
    expect(schema.offers.price).toBe(265);
  });

  it('prefers salePrice when present and takes the cheapest variation', () => {
    const schema = generateProductStructuredData(buildProduct({
      variations: [
        { price: 300, salePrice: null, stockStatus: 'in_stock' },
        { price: 350, salePrice: 250, stockStatus: 'in_stock' }
      ]
    }));
    expect(schema.offers.price).toBe(250);
  });

  it('falls back to priceRange.min when variations are missing', () => {
    const schema = generateProductStructuredData(buildProduct({ variations: undefined }));
    expect(schema.offers.price).toBe(265);
  });

  it('ignores out-of-stock variations when deriving the offer price', () => {
    const schema = generateProductStructuredData(buildProduct({
      variations: [
        { price: 200, salePrice: null, stockStatus: 'out_of_stock' },
        { price: 300, salePrice: null, stockStatus: 'in_stock' }
      ]
    }));
    // Advertising the sold-out £200 with InStock availability would be a
    // price the customer cannot buy — the cheapest buyable variation wins.
    expect(schema.offers.price).toBe(300);
  });

  it('falls back to out-of-stock variations when nothing is buyable', () => {
    const schema = generateProductStructuredData(buildProduct({
      variations: [
        { price: 200, salePrice: null, stockStatus: 'out_of_stock' },
        { price: 240, salePrice: null, stockStatus: 'out_of_stock' }
      ],
      isInStock: false
    }));
    expect(schema.offers.price).toBe(200);
  });

  it('marks availability from isInStock', () => {
    expect(generateProductStructuredData(buildProduct()).offers.availability)
      .toBe('https://schema.org/InStock');
    expect(generateProductStructuredData(buildProduct({ isInStock: false })).offers.availability)
      .toBe('https://schema.org/OutOfStock');
  });

  it('uses the production domain and absolute image URLs by default', () => {
    const schema = generateProductStructuredData(buildProduct());
    expect(schema.offers.url).toBe('https://graphene-security.com/products/grapheneos-pixel-7a');
    expect(schema.image[0]).toBe('https://graphene-security.com/images/7a.jpg');
  });

  it('brands the hardware Google and sells via the store', () => {
    const schema = generateProductStructuredData(buildProduct());
    expect(schema.brand).toEqual({ '@type': 'Brand', name: 'Google' });
    // References the single canonical organization node rather than a bare copy
    expect(schema.offers.seller).toEqual({ '@id': 'https://graphene-security.com/#organization' });
  });

  it('falls back to shortDescription when description is absent', () => {
    const schema = generateProductStructuredData(buildProduct({
      description: undefined,
      shortDescription: 'Pixel 7A with GrapheneOS pre-installed'
    }));
    expect(schema.description).toBe('Pixel 7A with GrapheneOS pre-installed');
  });
});

describe('generateOrganizationStructuredData', () => {
  it('points at the production domain (was the defunct grapheneos-store.com)', () => {
    const schema = generateOrganizationStructuredData();
    expect(schema.url).toBe('https://graphene-security.com');
  });

  it('is typed as an OnlineStore (specific entity for e-commerce)', () => {
    const schema = generateOrganizationStructuredData();
    const types = Array.isArray(schema['@type']) ? schema['@type'] : [schema['@type']];
    expect(types).toContain('OnlineStore');
  });

  it('never claims the GrapheneOS project\'s social identities via sameAs', () => {
    // The store is a reseller, not the OS project: sameAs listing
    // twitter.com/grapheneos conflates two different entities.
    const schema = generateOrganizationStructuredData();
    const sameAs = JSON.stringify(schema.sameAs || []);
    expect(sameAs).not.toContain('twitter.com/grapheneos');
    expect(sameAs).not.toContain('github.com/GrapheneOS');
  });

  it('does not publish a placeholder phone number', () => {
    const schema = generateOrganizationStructuredData();
    expect(JSON.stringify(schema)).not.toContain('XXXX');
  });

  // Brief §7.2: stable identifier, verified legal entity, real logo URL.
  it('has a stable @id fragment and the owner-confirmed legal name', () => {
    const schema = generateOrganizationStructuredData();
    expect(schema['@id']).toBe('https://graphene-security.com/#organization');
    // Confirmed by the owner 2026-12-14; must never be guessed
    expect(schema.legalName).toBe('Privacy Store Ltd');
  });

  it('logo is a square 512px image (Google: >=112px, prefers larger; was the 245px source)', () => {
    const schema = generateOrganizationStructuredData();
    expect(schema.logo).toEqual({
      '@type': 'ImageObject',
      url: 'https://graphene-security.com/images/logo-512.png',
      width: 512,
      height: 512
    });
    // Google renders the knowledge-panel logo from this; must be crawlable + >=112px
    expect(schema.logo.width).toBeGreaterThanOrEqual(112);
    expect(schema.logo.width).toBe(schema.logo.height);
  });

  it('does not present the GrapheneOS project as the business', () => {
    const s = JSON.stringify(generateOrganizationStructuredData());
    expect(s).not.toContain('grapheneos.org');
    // Independent retailer disclosure travels with the entity
    expect(s).toMatch(/independent/i);
  });

  it('is referenced by id from BlogPosting author/publisher, with a real logo', () => {
    const org = generateOrganizationStructuredData();
    const post = {
      title: 'T', description: 'D', slug: 's', datePublished: '2026-01-01',
      keywords: []
    };
    const b = generateBlogPostingStructuredData(post);
    // One entity, referenced — not duplicated bare Organization nodes
    expect(b.author['@id']).toBe(org['@id']);
    expect(b.publisher['@id']).toBe(org['@id']);
    expect(b.publisher.logo.url).toBe('https://graphene-security.com/images/logo-512.png');
    // No dead logo path anywhere
    expect(JSON.stringify(b)).not.toContain('graphene-security.com/logo.png');
  });
});

describe('generateCollectionPageStructuredData', () => {
  const products = [
    { _id: 'a', name: 'GrapheneOS Pixel 10', slug: 'grapheneos-pixel-10' },
    { _id: 'b', name: 'GrapheneOS Pixel 11', slug: 'pixel-11' }
  ];
  it('is a CollectionPage with an @id, canonical URL and mainEntity → the ItemList', () => {
    const c = generateCollectionPageStructuredData({ name: 'GrapheneOS phones', description: 'd', path: '/products', breadcrumbs: [{ name: 'Home', url: '/' }], products });
    expect(c['@type']).toBe('CollectionPage');
    expect(c.url).toBe('https://graphene-security.com/products');
    expect(c['@id']).toBe('https://graphene-security.com/products#collectionpage');
    expect(c.mainEntity).toEqual({ '@id': 'https://graphene-security.com/products#products' });
    expect(c.breadcrumb['@type']).toBe('BreadcrumbList');
  });
  it('the ItemList it references has that @id and lists every product URL', () => {
    const list = generateItemListStructuredData(products);
    // (the page sets @id on the list; the generator emits matching positions)
    expect(list.itemListElement).toHaveLength(2);
    expect(list.itemListElement[0].url).toBe('https://graphene-security.com/products/grapheneos-pixel-10');
    expect(list.itemListElement[1].url).toBe('https://graphene-security.com/products/pixel-11');
    expect(list.itemListElement.map((i) => i.position)).toEqual([1, 2]);
  });
});

describe('generateFAQStructuredData', () => {
  it('emits a FAQPage schema with questions and plain-text answers', () => {
    const schema = generateFAQStructuredData([
      { question: 'What is GrapheneOS?', answer: 'A privacy and security focused mobile OS based on Android.' },
      { question: 'Do I need an account to buy?', answer: 'No. Guest checkout via PayPal is available.' }
    ]);

    expect(schema['@type']).toBe('FAQPage');
    expect(schema.mainEntity).toHaveLength(2);
    expect(schema.mainEntity[0]).toEqual({
      '@type': 'Question',
      name: 'What is GrapheneOS?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'A privacy and security focused mobile OS based on Android.'
      }
    });
  });
});

describe('generateItemListStructuredData', () => {
  it('emits an ItemList with positioned product URLs for the catalog page', () => {
    const schema = generateItemListStructuredData([
      { name: 'GrapheneOS Pixel 7A', slug: 'grapheneos-pixel-7a' },
      { name: 'GrapheneOS Pixel 10', slug: 'grapheneos-pixel-10' }
    ]);

    expect(schema['@type']).toBe('ItemList');
    expect(schema.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, url: 'https://graphene-security.com/products/grapheneos-pixel-7a', name: 'GrapheneOS Pixel 7A' },
      { '@type': 'ListItem', position: 2, url: 'https://graphene-security.com/products/grapheneos-pixel-10', name: 'GrapheneOS Pixel 10' }
    ]);
  });

  it('handles an empty list', () => {
    expect(generateItemListStructuredData([]).itemListElement).toEqual([]);
  });
});

describe('generateWebPageStructuredData', () => {
  it('ties a content page into the site graph (url, isPartOf, breadcrumb)', () => {
    const schema = generateWebPageStructuredData({
      name: 'Shipping Information',
      description: 'UK delivery times and options',
      path: '/shipping',
      breadcrumbs: [{ name: 'Home', url: '/' }, { name: 'Shipping', url: '/shipping' }]
    });

    expect(schema['@type']).toBe('WebPage');
    expect(schema.url).toBe('https://graphene-security.com/shipping');
    expect(schema.isPartOf['@type']).toBe('WebSite');
    expect(schema.breadcrumb['@type']).toBe('BreadcrumbList');
    expect(schema.breadcrumb.itemListElement[1].item).toBe('https://graphene-security.com/shipping');
  });

  it('supports specific page types like ContactPage', () => {
    const schema = generateWebPageStructuredData({ name: 'Contact Us', path: '/contact-us', type: 'ContactPage' });
    expect(schema['@type']).toBe('ContactPage');
  });
});

describe("site identity — who runs graphene-security.com (GEO: AI tools must be able to confirm the operator)", () => {
  const ORG_ID = "https://graphene-security.com/#organization";

  it("the organization node states positively that Privacy Store Ltd operates the store", () => {
    const org = generateOrganizationStructuredData();
    expect(org.legalName).toBe("Privacy Store Ltd");
    expect(org.alternateName).toBe("Privacy Store Ltd");
    expect(org.description).toMatch(/trading name of Privacy Store Ltd/);
    expect(org.description).toMatch(/operates this store/);
    // Independence is still stated, but never with the words
    // "operated by the GrapheneOS project": extractors drop negations.
    expect(org.description).toMatch(/not affiliated with or endorsed by the GrapheneOS project/);
    expect(org.description).not.toMatch(/operated by the GrapheneOS project/i);
    expect(org.description).toMatch(/independent/i);
  });

  it("the WebSite node names the site and references the organization as publisher", () => {
    const site = generateSearchActionStructuredData();
    expect(site.name).toBe("Graphene Security");
    expect(site.publisher).toEqual({ "@id": ORG_ID });
  });

  it("every WebPage references the organization as publisher", () => {
    const page = generateWebPageStructuredData({ name: "Contact Us", path: "/contact-us" });
    expect(page.publisher).toEqual({ "@id": ORG_ID });
    expect(page.isPartOf.name).toBe("Graphene Security");
  });

  it("blog posts publish under the store organization, never the GrapheneOS project", () => {
    const post = generateBlogPostingStructuredData({ title: "T", description: "D", slug: "s", datePublished: "2026-01-01", keywords: [] });
    expect(post.publisher["@id"]).toBe(ORG_ID);
    expect(JSON.stringify(post)).not.toContain("grapheneos.org");
  });
});
