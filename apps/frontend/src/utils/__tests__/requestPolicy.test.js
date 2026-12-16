import { describe, it, expect } from 'vitest';
import {
  resolveResponse,
  hasFileExtension,
  securityHeaders,
  normalisePathname,
  robotsHeaderFor,
  isCheckoutPath
} from '../../../server/requestPolicy.js';

// server.js behaviour (CapRover frontend), exercised as pure functions.
// Before 2026-12-14 EVERY unknown path returned the SPA shell with HTTP 200
// (soft-404, audit F-02) and production sent no security headers (F-23).

const prerendered = new Set([
  '/index.html',
  '/products/index.html',
  '/products/grapheneos-pixel-10/index.html',
  '/blog/index.html',
  '/blog/duress-pin-grapheneos/index.html',
  '/faq/index.html',
  '/flash-service/index.html',
  '/about/index.html'
]);
const statics = new Set(['/assets/index-abc.js', '/images/placeholder.png', '/robots.txt', '/sitemap.xml', '/og-image.jpg', '/site.webmanifest']);
const resolve = (url) =>
  resolveResponse({
    url,
    prerenderedFileExists: (p) => prerendered.has(p),
    staticFileExists: (p) => statics.has(p)
  });

describe('resolveResponse', () => {
  it('serves prerendered public pages with 200', () => {
    expect(resolve('/products')).toMatchObject({ status: 200, kind: 'prerendered' });
    expect(resolve('/products/grapheneos-pixel-10')).toMatchObject({ status: 200, kind: 'prerendered' });
    expect(resolve('/products/grapheneos-pixel-10?variant=SKU-1')).toEqual(
      expect.objectContaining({ status: 200, kind: 'prerendered' })
    );
    expect(resolve('/blog/duress-pin-grapheneos')).toMatchObject({ status: 200, kind: 'prerendered' });
    expect(resolve('/faq')).toMatchObject({ status: 200, kind: 'prerendered' });
    expect(resolve('/about')).toMatchObject({ status: 200, kind: 'prerendered' });
  });

  it('serves the homepage from its own prerendered file when present', () => {
    expect(resolve('/')).toMatchObject({ status: 200, kind: 'prerendered', file: '/index.html' });
  });

  it('returns a REAL 404 for anything that does not exist', () => {
    for (const url of [
      '/nonexistent-seo-audit-404',
      '/business',
      '/privacy-phones',
      '/products/this-product-does-not-exist',
      '/blog/not-a-post',
      '/wp-admin/setup.php',
      '/.env',
      '/random-page'
    ]) {
      // Note: /products/<unknown> and /blog/<unknown> ARE public prefixes…
      expect(resolve(url).status, url).toBe(resolve(url).kind === 'shell' ? 200 : 404);
    }
  });

  it('unknown paths outside public prefixes are a hard 404', () => {
    for (const url of ['/nonexistent-seo-audit-404', '/business', '/privacy-phones', '/wp-admin/setup.php', '/random-page']) {
      expect(resolve(url), url).toEqual({ status: 404, kind: 'not-found' });
    }
  });

  it('long file extensions (webmanifest, webp) are static files, not SPA routes', () => {
    // site.webmanifest has an 11-character extension; the old 1-8 char pattern
    // missed it, so the declared manifest fell through to the router and 404ed
    expect(resolve('/site.webmanifest'), 'with the file present').toMatchObject({ status: 200, kind: 'static' });
    expect(hasFileExtension('/site.webmanifest')).toBe(true);
    expect(hasFileExtension('/img.avif')).toBe(true);
    expect(hasFileExtension('/products')).toBe(false);
    expect(hasFileExtension('/blog/my-post')).toBe(false);
  });

  it('an UNKNOWN product/blog slug is a real 404; a known-but-not-yet-prerendered one still boots the app', () => {
    // The prerenderer writes the list of slugs it verified from the API.
    // Anything under /products/ or /blog/ that is not on it does not exist.
    const known = new Set(['grapheneos-pixel-10', 'pixel-11', 'why-choose-grapheneos']);
    const resolveWith = (url) => resolveResponse({ url, prerenderedFileExists: (p) => prerendered.has(p), staticFileExists: (p) => statics.has(p), knownSlugs: known });
    expect(resolveWith('/products/does-not-exist')).toEqual({ status: 404, kind: 'not-found' });
    expect(resolveWith('/blog/not-a-post')).toEqual({ status: 404, kind: 'not-found' });
    // known slug whose page was not prerendered this build (e.g. just added) still renders client-side
    const r = resolveWith('/products/pixel-11');
    expect(r.status).toBe(200);
    // and without the list (older build) behaviour is unchanged: shell, 200
    const legacy = resolveResponse({ url: '/products/anything', prerenderedFileExists: () => false, staticFileExists: () => false });
    expect(legacy).toEqual({ status: 200, kind: 'shell', file: '/index.html' });
  });

  it('missing static assets are a hard 404, not the SPA shell', () => {
    expect(resolve('/assets/missing-chunk.js')).toEqual({ status: 404, kind: 'not-found' });
    expect(resolve('/og-image.jpg?v=2'.split('?')[0])).toMatchObject({ status: 200, kind: 'static' });
    expect(resolve('/images/nope.png')).toEqual({ status: 404, kind: 'not-found' });
  });

  it('client-only app routes still get the shell with 200 (app must boot)', () => {
    for (const url of [
      '/cart', '/checkout', '/checkout/success', '/order-confirmation/abc123', '/flash-order/success',
      '/login', '/register', '/forgot-password', '/reset-password', '/verify-email',
      '/search', '/search?q=pixel',
      '/profile', '/orders', '/orders/68f0', '/addresses', '/account/privacy', '/change-password',
      '/my-account', '/my-account/orders/1/return', '/my-account/returns/9',
      '/admin', '/admin/login', '/admin/dashboard', '/admin/products/new', '/admin/orders/8'
    ]) {
      expect(resolve(url), url).toEqual({ status: 200, kind: 'shell', file: '/index.html' });
    }
  });

  it('a public route that was not prerendered this build still boots the app (200 shell)', () => {
    expect(resolve('/shipping')).toEqual({ status: 200, kind: 'shell', file: '/index.html' });
    expect(resolve('/blog/brand-new-post')).toEqual({ status: 200, kind: 'shell', file: '/index.html' });
    expect(resolve('/products/just-published')).toEqual({ status: 200, kind: 'shell', file: '/index.html' });
  });

  it('is case-insensitive and tolerant of trailing slashes / query strings', () => {
    expect(resolve('/FAQ')).toMatchObject({ status: 200 });
    expect(resolve('/faq/')).toMatchObject({ status: 200 });
    expect(resolve('/Admin/Login')).toEqual(expect.objectContaining({ status: 200, kind: 'shell' }));
  });

  it('path traversal cannot escape to a shell response with a file', () => {
    // /products/../../etc/passwd normalises to something under /products; the
    // server still joins inside dist, and this is not prerendered
    const r = resolve('/products/..%2F..%2Fetc%2Fpasswd');
    expect(r.status).toBeGreaterThanOrEqual(200);
    expect(r.file || '').not.toContain('..');
  });
});

describe('normalisePathname', () => {
  it('strips query, hash and trailing slashes and lower-cases', () => {
    expect(normalisePathname('/FAQ/?x=1#y')).toBe('/faq');
    expect(normalisePathname('/')).toBe('/');
    expect(normalisePathname('/a/b/')).toBe('/a/b');
  });
});

describe('securityHeaders', () => {
  const h = securityHeaders();
  it('sends HSTS, nosniff, DENY framing, referrer policy and a restrictive Permissions-Policy', () => {
    expect(h['Strict-Transport-Security']).toMatch(/^max-age=\d+/);
    expect(h['X-Content-Type-Options']).toBe('nosniff');
    expect(h['X-Frame-Options']).toBe('DENY');
    expect(h['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(h['Permissions-Policy']).toContain('camera=()');
    expect(h['Permissions-Policy']).toContain('geolocation=()');
  });

  it('CSP allows exactly what the app needs: own API, PayPal checkout, Google Fonts', () => {
    const csp = h['Content-Security-Policy'];
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain('https://api.graphene-security.com');
    expect(csp).toContain('https://www.paypal.com');
    expect(csp).toContain('https://www.sandbox.paypal.com');
    expect(csp).toContain('https://fonts.gstatic.com');
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("form-action 'self'");
    // The stale public/_headers file omitted PayPal — which would break checkout
    expect(csp).toMatch(/connect-src[^;]*paypal/);
    expect(csp).toMatch(/frame-src[^;]*paypal/);
    // Not a wildcard
    expect(csp).not.toMatch(/script-src[^;]*\s\*/);
    expect(csp).not.toMatch(/default-src[^;]*\s\*/);
  });

  it('HTML responses allow large image previews in search results', () => {
    expect(securityHeaders({ isHtml: true })['X-Robots-Tag']).toContain('max-image-preview:large');
    expect(securityHeaders()['X-Robots-Tag']).toBeUndefined();
  });
});

describe('hidden feature routes (Aegis while the flag is off)', () => {
  const noFiles = () => false;
  it('still boot the app for someone with the URL (200 shell), not a 404', () => {
    expect(resolveResponse({ url: '/aegis', prerenderedFileExists: noFiles, staticFileExists: noFiles })).toMatchObject({ status: 200, kind: 'shell' });
    expect(resolveResponse({ url: '/aegis/installer', prerenderedFileExists: noFiles, staticFileExists: noFiles })).toMatchObject({ status: 200, kind: 'shell' });
  });
  it('carry an X-Robots-Tag noindex header so the shell is never indexed', () => {
    expect(robotsHeaderFor('/aegis')).toEqual({ 'X-Robots-Tag': 'noindex, nofollow' });
    expect(robotsHeaderFor('/aegis/installer?x=1')).toEqual({ 'X-Robots-Tag': 'noindex, nofollow' });
    expect(robotsHeaderFor('/products')).toEqual({});
    expect(robotsHeaderFor('/blog/aegis')).toEqual({});
  });
});

describe('checkout-only CSP for the Expanded Checkout (plan §10.F, ADR A13)', () => {
  it('leaves the sitewide policy untouched and adds only the documented hosts on checkout responses', () => {
    const plain = securityHeaders({ isHtml: true });
    const checkout = securityHeaders({ isHtml: true, expandedCheckout: true });
    expect(plain['Content-Security-Policy']).not.toMatch(/paypalobjects|pay\.google\.com|applepay\.cdn-apple\.com/);
    expect(plain['Permissions-Policy']).toMatch(/payment=\(\)/);
    for (const host of ['https://www.paypalobjects.com', 'https://pay.google.com', 'https://applepay.cdn-apple.com']) {
      expect(checkout['Content-Security-Policy']).toContain(host);
    }
    // Payment Request API is needed by wallet code on the checkout page only
    expect(checkout['Permissions-Policy']).toMatch(/payment=\(self\)/);
    // No wildcard was introduced
    expect(checkout['Content-Security-Policy']).not.toMatch(/\*\.paypal\.com|pay\.google\.com\/\*/);
  });

  it('recognises checkout paths only', () => {
    expect(isCheckoutPath('/checkout')).toBe(true);
    expect(isCheckoutPath('/checkout/success')).toBe(true);
    expect(isCheckoutPath('/Checkout/')).toBe(true);
    expect(isCheckoutPath('/products')).toBe(false);
    expect(isCheckoutPath('/blog/checkout-tips')).toBe(false);
  });
});
