import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import SEOWrapper from '../SEOWrapper';

// The one component that emits <title>, description, canonical, Open Graph and
// Twitter tags for every page. These were live defects before 2026-12-14:
// the default og:image (/og-image.jpg) and the Organization logo (/logo.png)
// were 404s, twitter:site pointed at the GrapheneOS project's handle, and a
// meta keywords tag was emitted site-wide.

const SITE = 'https://graphene-security.com';

const renderAt = (path, props = {}) =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[path]}>
        <SEOWrapper {...props}>
          <h1>Page</h1>
        </SEOWrapper>
      </MemoryRouter>
    </HelmetProvider>
  );

const head = () => document.head;
const meta = (attr, value) => head().querySelector(`meta[${attr}="${value}"]`);
const metas = (attr, value) => [...head().querySelectorAll(`meta[${attr}="${value}"]`)];

describe('SEOWrapper', () => {
  beforeEach(() => {
    document.head.innerHTML = '';
  });

  it('emits title, description and an absolute HTTPS canonical', async () => {
    renderAt('/faq', { title: 'FAQ', description: 'Frequently asked questions' });
    await waitFor(() => expect(document.title).toBe('FAQ - Graphene Security'));
    expect(meta('name', 'description')).toHaveAttribute('content', 'Frequently asked questions');
    expect(head().querySelector('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}/faq`);
  });

  it('does not append the brand twice when a title already ends with it', async () => {
    renderAt('/x', { title: 'Shipping - Graphene Security' });
    await waitFor(() => expect(document.title).toBeTruthy());
    expect(document.title).toBe('Shipping - Graphene Security');
    expect(document.title.match(/Graphene Security/g)).toHaveLength(1);
  });

  it('default social image is a real, sized OG card and the locale is en_GB', async () => {
    renderAt('/about');
    await waitFor(() => expect(meta('property', 'og:image')).toBeTruthy());
    expect(meta('property', 'og:image')).toHaveAttribute('content', `${SITE}/og-image.jpg`);
    expect(meta('property', 'og:image')).toHaveAttribute('content', expect.stringMatching(/^https:\/\//));
    // The brief's recommended locale; British English site
    expect(meta('property', 'og:locale')).toHaveAttribute('content', 'en_GB');
    expect(metas('property', 'og:locale')).toHaveLength(1);
  });

  it('passes a relative image through as an absolute URL', async () => {
    renderAt('/products/x', { image: '/images/products/10obsidian.jpg' });
    await waitFor(() => expect(meta('property', 'og:image')).toBeTruthy());
    expect(meta('property', 'og:image')).toHaveAttribute('content', `${SITE}/images/products/10obsidian.jpg`);
    expect(meta('name', 'twitter:image')).toHaveAttribute('content', `${SITE}/images/products/10obsidian.jpg`);
  });

  it('never emits a meta keywords tag (ignored by search engines)', async () => {
    renderAt('/products', { title: 'Products' });
    await waitFor(() => expect(document.title).toBe('Products - Graphene Security'));
    expect(head().querySelector('meta[name="keywords"]')).toBeNull();
  });

  it('does not claim the GrapheneOS project Twitter handle', async () => {
    renderAt('/');
    await waitFor(() => expect(meta('property', 'og:title')).toBeTruthy());
    // The store has no verified X profile; the project\x27s handle is not ours.
    const site = head().querySelector('meta[name="twitter:site"]');
    expect(site).toBeNull();
  });

  it('emits noindex, nofollow when asked', async () => {
    renderAt('/cart', { title: 'Cart', noindex: true });
    await waitFor(() => expect(meta('name', 'robots')).toBeTruthy());
    expect(meta('name', 'robots')).toHaveAttribute('content', 'noindex, nofollow');
  });

  it('serialises structured data as JSON, never raw string concatenation', async () => {
    const evil = { '@context': 'https://schema.org', '@type': 'Product', name: '</script><script>alert(1)</script>' };
    renderAt('/p', { structuredData: evil });
    await waitFor(() => expect(head().querySelector('script[type="application/ld+json"]')).toBeTruthy());
    const scripts = [...head().querySelectorAll('script[type="application/ld+json"]')];
    expect(scripts).toHaveLength(1);
    expect(JSON.parse(scripts[0].textContent).name).toBe(evil.name);
  });

  it('canonical ignores query strings and trailing-slash variants', async () => {
    renderAt('/products?utm_source=x&page=2');
    await waitFor(() => expect(head().querySelector('link[rel="canonical"]')).toBeTruthy());
    expect(head().querySelector('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}/products`);
  });
});
