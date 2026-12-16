import { describe, it, expect, vi } from 'vitest';
import {
  isIndexableRoute,
  isPrivateRoute,
  shouldNoindex,
  INDEXABLE_STATIC_ROUTES,
  routeTitle,
  routeDescription
} from '../routePolicy.js';

// Which routes may be indexed, which must carry noindex, and default
// metadata per route. Before 2026-12-14 nothing used SEOWrapper's noindex
// prop, so /cart, /checkout, /login, /admin/login and /search all emitted an
// indexable default title and a self-canonical (audit F-11).

describe('routePolicy', () => {
  it('public commercial/content routes are indexable', () => {
    for (const p of [
      '/', '/products', '/products/grapheneos-pixel-10', '/flash-service',
      '/blog', '/blog/duress-pin-grapheneos', '/faq', '/shipping',
      '/refunds', '/privacy', '/terms', '/contact-us', '/about', '/device-verification'
    ]) {
      expect(isIndexableRoute(p), p).toBe(true);
      expect(shouldNoindex(p), p).toBe(false);
      expect(isPrivateRoute(p), p).toBe(false);
    }
  });

  it('transactional, auth, account and search routes are noindex', () => {
    for (const p of [
      '/cart', '/checkout', '/checkout/success', '/order-confirmation/123', '/flash-order/success',
      '/login', '/register', '/forgot-password', '/reset-password', '/verify-email',
      '/search', '/search?q=pixel',
      '/profile', '/orders', '/orders/1', '/addresses', '/account/privacy', '/change-password',
      '/my-account', '/my-account/orders/1/return', '/my-account/returns/9'
    ]) {
      expect(shouldNoindex(p), p).toBe(true);
      expect(isIndexableRoute(p), p).toBe(false);
    }
  });

  it('every admin route is private AND noindex, including the exact /admin and the login screen', () => {
    for (const p of ['/admin', '/admin/', '/admin/login', '/admin/dashboard', '/admin/products/new', '/admin/orders/8/edit']) {
      expect(isPrivateRoute(p), p).toBe(true);
      expect(shouldNoindex(p), p).toBe(true);
      expect(isIndexableRoute(p), p).toBe(false);
    }
  });

  it('a product-like path that is not a product is not indexable', () => {
    // /products/<slug> is indexable, but the policy must not make any
    // arbitrary nested path indexable
    expect(isIndexableRoute('/products')).toBe(true);
    expect(isIndexableRoute('/cart/x')).toBe(false);
    expect(isIndexableRoute('/checkout')).toBe(false);
  });

  it('never treats unknown top-level paths as indexable (they are 404s)', () => {
    expect(isIndexableRoute('/nonexistent')).toBe(false);
    expect(isIndexableRoute('/wp-admin')).toBe(false);
    expect(shouldNoindex('/nonexistent')).toBe(true);
  });

  it('is robust to trailing slashes, query strings and case of the leading path', () => {
    expect(shouldNoindex('/cart/')).toBe(true);
    expect(shouldNoindex('/cart?x=1')).toBe(true);
    expect(isIndexableRoute('/faq/')).toBe(true);
    expect(isIndexableRoute('/products/grapheneos-pixel-10?variant=SKU')).toBe(true);
    expect(shouldNoindex('/Admin/Login')).toBe(true);
  });

  it('static indexable routes have distinct, useful titles and descriptions', () => {
    expect(new Set(Object.values(INDEXABLE_STATIC_ROUTES).map((r) => r.title)).size).toBe(
      Object.keys(INDEXABLE_STATIC_ROUTES).length
    );
    for (const [path, meta] of Object.entries(INDEXABLE_STATIC_ROUTES)) {
      expect(meta.title, path).toBeTruthy();
      expect(meta.description.length, path).toBeGreaterThanOrEqual(50);
      expect(meta.description.length, path).toBeLessThanOrEqual(320);
    }
    // Brief §6.2 titles (brand appended once by SEOWrapper)
    expect(INDEXABLE_STATIC_ROUTES['/products'].title).toBe('Buy GrapheneOS Phones & De-Googled Pixels UK');
    expect(INDEXABLE_STATIC_ROUTES['/flash-service'].title).toBe('GrapheneOS Installation & Flashing Service UK');
    expect(INDEXABLE_STATIC_ROUTES['/about'].title).toBe('About Graphene Security - Independent UK Retailer');
    expect(INDEXABLE_STATIC_ROUTES['/device-verification'].title).toBe('Our GrapheneOS Device Verification Process');
    // never duplicates the brand
    for (const meta of Object.values(INDEXABLE_STATIC_ROUTES)) {
      expect(meta.title.endsWith('Graphene Security'), meta.title).toBe(false);
    }
  });

  it('routeTitle/routeDescription fall back sensibly and never return undefined', () => {
    expect(routeTitle('/faq')).toBe(INDEXABLE_STATIC_ROUTES['/faq'].title);
    expect(routeTitle('/nope')).toBeTruthy();
    expect(routeDescription('/nope')).toBeTruthy();
  });
});

describe('Aegis visibility flag', () => {
  it('is hidden by default: /aegis and /aegis/installer are noindex and not indexable', async () => {
    vi.unstubAllEnvs();
    vi.resetModules();
    const mod = await import('../routePolicy.js');
    expect(mod.AEGIS_ENABLED).toBe(false);
    for (const p of ['/aegis', '/aegis/', '/aegis/installer', '/Aegis/Installer']) {
      expect(mod.isIndexableRoute(p), p).toBe(false);
      expect(mod.shouldNoindex(p), p).toBe(true);
    }
    // Everything else is unaffected
    expect(mod.isIndexableRoute('/products')).toBe(true);
    expect(mod.isIndexableRoute('/blog')).toBe(true);
  });

  it('VITE_ENABLE_AEGIS=true makes the Aegis routes public again', async () => {
    vi.stubEnv('VITE_ENABLE_AEGIS', 'true');
    vi.resetModules();
    try {
      const mod = await import('../routePolicy.js');
      expect(mod.AEGIS_ENABLED).toBe(true);
      expect(mod.isIndexableRoute('/aegis')).toBe(true);
      expect(mod.isIndexableRoute('/aegis/installer')).toBe(true);
      expect(mod.shouldNoindex('/aegis')).toBe(false);
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
});
