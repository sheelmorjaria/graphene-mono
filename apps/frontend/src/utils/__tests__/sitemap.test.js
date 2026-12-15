import { describe, it, expect } from 'vitest';
import { buildSitemapXml, lastmodFor } from '../sitemap.js';

// Sitemap lastmod must reflect meaningful content changes. Before 2026-12-15
// every URL carried the deploy date (1 distinct value for all 34), which
// tells search engines nothing about what actually changed. Dates are now
// derived from the product detail payload (updatedAt) and the blog post
// registry (dateModified); static pages fall back to the build date.

const DAY = /^\d{4}-\d{2}-\d{2}$/;

describe('lastmodFor', () => {
  const productDates = new Map([['grapheneos-pixel-10', '2026-11-03T05:17:18.263Z']]);
  const blogDates = new Map([['why-choose-grapheneos', '2026-11-20']]);
  const buildDate = '2026-12-15';

  it('uses the product updatedAt (date part) for a product URL', () => {
    expect(lastmodFor('/products/grapheneos-pixel-10', { productDates, blogDates, buildDate })).toBe('2026-11-03');
  });
  it('uses the blog post dateModified for an article', () => {
    expect(lastmodFor('/blog/why-choose-grapheneos', { productDates, blogDates, buildDate })).toBe('2026-11-20');
  });
  it('falls back to the build date for static pages and unknown products', () => {
    expect(lastmodFor('/faq', { productDates, blogDates, buildDate })).toBe(buildDate);
    expect(lastmodFor('/products/unknown', { productDates, blogDates, buildDate })).toBe(buildDate);
  });
  it('always returns a plain YYYY-MM-DD', () => {
    for (const r of ['/products/grapheneos-pixel-10', '/blog/why-choose-grapheneos', '/faq']) {
      expect(lastmodFor(r, { productDates, blogDates, buildDate })).toMatch(DAY);
    }
  });
});

describe('buildSitemapXml', () => {
  const routes = ['/products', '/products/grapheneos-pixel-10', '/blog/why-choose-grapheneos', '/faq'];
  const dates = { productDates: new Map([['grapheneos-pixel-10', '2026-11-03T05:17:18.263Z']]), blogDates: new Map([['why-choose-grapheneos', '2026-11-20']]), buildDate: '2026-12-15' };
  const xml = buildSitemapXml(routes, { ...dates, origin: 'https://graphene-security.com' });

  it('is a valid urlset with absolute HTTPS canonical URLs and one entry per route', () => {
    expect(xml).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>/);
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toEqual([
      'https://graphene-security.com/products',
      'https://graphene-security.com/products/grapheneos-pixel-10',
      'https://graphene-security.com/blog/why-choose-grapheneos',
      'https://graphene-security.com/faq'
    ]);
  });
  it('carries a distinct, data-derived lastmod per URL', () => {
    const lm = [...xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]);
    expect(lm).toEqual(['2026-12-15', '2026-11-03', '2026-11-20', '2026-12-15']);
  });
  it('omits priority and changefreq (Google ignores them)', () => {
    expect(xml).not.toContain('<priority>');
    expect(xml).not.toContain('<changefreq>');
  });
  it('never lists a private or transactional route', () => {
    const xml2 = buildSitemapXml(['/products', '/cart', '/admin', '/checkout', '/login'], { ...dates, origin: 'https://x.test' });
    expect(xml2).not.toContain('/cart'); expect(xml2).not.toContain('/admin'); expect(xml2).not.toContain('/checkout'); expect(xml2).not.toContain('/login');
    expect((xml2.match(/<loc>/g) || []).length).toBe(1);
  });
  it('XML-escapes URLs', () => {
    expect(buildSitemapXml(['/products/a&b'], { ...dates, origin: 'https://x.test' })).toContain('/products/a&amp;b');
  });
});
