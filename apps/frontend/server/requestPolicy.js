// Pure request-policy for server.js ( CapRover frontend ). Kept free of
// Node imports so vitest can exercise it directly.
//
// Two decisions:
//   1. resolveResponse — what status / file a request maps to. Unknown routes
//      get a real 404 (they used to return the SPA shell with HTTP 200:
//      "soft 404s", audit F-02). Client-only routes that must still boot the
//      app (auth, cart, checkout, account, admin) get the shell with 200.
//   2. securityHeaders — CSP/HSTS/etc. Production sent no security headers
//      at all (audit F-23).

import { INDEXABLE_STATIC_ROUTES, AEGIS_ENABLED, isAegisPath } from '../src/utils/routePolicy.js';

// Routes that exist in the SPA but are not public content. They must serve
// the shell with 200 so the app can boot and then redirect to login etc.
// Mirrors src/App.jsx; anything NOT listed here and NOT a known public route
// is a 404.
export const CLIENT_ONLY_ROUTES = [
  '/cart',
  '/checkout',            // + /checkout/success
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/search',
  '/profile',
  '/orders',              // + /orders/:id
  '/addresses',
  '/account',             // + /account/privacy
  '/change-password',
  '/my-account',          // + nested
  '/admin'                // + everything under it
];
const CLIENT_ONLY_PREFIXES = ['/checkout', '/orders', '/account', '/my-account', '/admin', '/order-confirmation', '/flash-order'];
const CLIENT_ONLY_EXACT = new Set(CLIENT_ONLY_ROUTES);

export const normalisePathname = (url) => {
  const raw = String(url || '/').split('?')[0].split('#')[0];
  const noSlash = raw.length > 1 ? raw.replace(/\/+$/, '') : raw;
  return noSlash.toLowerCase();
};

export const isClientOnlyRoute = (pathname) => {
  const p = normalisePathname(pathname);
  if (CLIENT_ONLY_EXACT.has(p)) return true;
  if (CLIENT_ONLY_PREFIXES.some((prefix) => p.startsWith(`${prefix}/`))) return true;
  return false;
};

// Public content: a known static route, or a nested path under /products,
// /blog, /aegis (the prerenderer emits one HTML file per such route).
// Routes that exist but are not public yet (hidden features) are served as the
// SPA shell so they can be worked on by URL; this header keeps every crawler,
// including ones that never run JavaScript, from indexing that shell.
export const robotsHeaderFor = (pathname) =>
  !AEGIS_ENABLED && isAegisPath(normalisePathname(pathname)) ? { 'X-Robots-Tag': 'noindex, nofollow' } : {};

export const isPublicContentRoute = (pathname) => {
  const p = normalisePathname(pathname);
  if (INDEXABLE_STATIC_ROUTES[p]) return true;
  return ['/products', '/blog', '/aegis'].some((prefix) => p.startsWith(`${prefix}/`));
};

// Extension length is deliberately generous (up to 16) so long ones like
// .webmanifest (11) and .webp are treated as static files, not SPA routes.
export const hasFileExtension = (pathname) => /\.[a-z0-9]{1,16}$/i.test(pathname) && !pathname.endsWith('/');

/**
 * Decide what to serve.
 * @param {object} args
 * @param {string} args.url            raw request URL
 * @param {(p: string) => boolean} args.prerenderedFileExists  dist-relative lookup, e.g. ('/products/x/index.html')
 * @param {(p: string) => boolean} args.staticFileExists
 * @returns {{status:number, kind:'static'|'prerendered'|'shell'|'not-found', file?:string}}
 */
export const resolveResponse = ({ url, prerenderedFileExists, staticFileExists, knownSlugs = null }) => {
  const pathname = url.split('?')[0].split('#')[0] || '/';
  const normal = normalisePathname(pathname);

  // Static asset (has an extension): serve the file or a hard 404
  if (hasFileExtension(pathname)) {
    if (staticFileExists(pathname)) return { status: 200, kind: 'static', file: pathname };
    return { status: 404, kind: 'not-found' };
  }

  // Homepage
  if (normal === '/') {
    if (prerenderedFileExists('/index.html')) return { status: 200, kind: 'prerendered', file: '/index.html' };
    return { status: 200, kind: 'shell', file: '/index.html' };
  }

  // Prerendered public page
  if (prerenderedFileExists(`${normal}/index.html`)) {
    return { status: 200, kind: 'prerendered', file: `${normal}/index.html` };
  }

  // A real app route that only exists client-side (auth, cart, admin, …)
  if (isClientOnlyRoute(normal)) return { status: 200, kind: 'shell', file: '/index.html' };

  // A public route that simply wasn't prerendered this build still needs the
  // app to render it client-side (e.g. a brand-new blog post). But when the
  // prerenderer has published the list of slugs it verified from the API,
  // anything NOT on that list does not exist → real 404 (not a soft-404 that
  // serves the shell with 200 for e.g. /products/does-not-exist).
  if (isPublicContentRoute(normal)) {
    if (knownSlugs && knownSlugs.size > 0) {
      const m = normal.match(/^\/(products|blog)\/([^/]+)$/);
      if (m && !knownSlugs.has(m[2])) return { status: 404, kind: 'not-found' };
    }
    return { status: 200, kind: 'shell', file: '/index.html' };
  }

  // Everything else does not exist → genuine 404
  return { status: 404, kind: 'not-found' };
};

// ---------------------------------------------------------------------------
// Security headers
// ---------------------------------------------------------------------------
const SITE = 'https://graphene-security.com';
const API = 'https://api.graphene-security.com';

// Only what the app demonstrably uses: its own API, PayPal's JS SDK + popup
// and iframe flows (checkout), and Google Fonts (stylesheet + font files).
// Verified against the production bundle 2026-12-14 — no analytics or ad
// origins, deliberately. PayPal's SDK needs inline/eval script in its
// components, hence those two flags in script-src only.
const CSP = [
  "default-src 'self'",
  // PayPal injects its SDK script and uses inline styles/eval in its components
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.paypal.com https://www.sandbox.paypal.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  // product photos are same-origin; PayPal may load images from its CDN
  "img-src 'self' data: https://www.paypal.com https://www.sandbox.paypal.com",
  "connect-src 'self' https://api.graphene-security.com https://www.paypal.com https://www.sandbox.paypal.com",
  "frame-src 'self' https://www.paypal.com https://www.sandbox.paypal.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'"
].join('; ');

// Hosts the Expanded Checkout needs beyond the v5 button (plan §10.F, ADR
// A13): the v6 web SDK's asset host, Google Pay's SDK and Apple's Apple Pay
// SDK. Added ONLY on checkout responses, never sitewide.
export const EXPANDED_CHECKOUT_HOSTS = Object.freeze({
  style: ['https://www.paypalobjects.com'],
  script: ['https://www.paypalobjects.com', 'https://pay.google.com', 'https://applepay.cdn-apple.com'],
  frame: ['https://www.paypalobjects.com', 'https://pay.google.com'],
  connect: ['https://www.paypalobjects.com', 'https://pay.google.com'],
  img: ['https://www.paypalobjects.com']
});

export const isCheckoutPath = (pathname) => {
  const p = normalisePathname(pathname);
  return p === '/checkout' || p.startsWith('/checkout/');
};

// Checkout-only CSP: the same policy plus the documented hosts, with the
// Payment Request API enabled for same-origin wallet code (blocked elsewhere).
const withHosts = (csp, directive, hosts) => csp.replace(`${directive} `, `${directive} ${hosts.join(' ')} `);
export const CSP_EXPANDED_CHECKOUT = ['script', 'style', 'img', 'connect', 'frame']
  .reduce((csp, kind) => withHosts(csp, `${kind}-src`, EXPANDED_CHECKOUT_HOSTS[kind]), CSP);

export const securityHeaders = ({ isHtml = false, expandedCheckout = false } = {}) => {
  const headers = {
    'Content-Security-Policy': expandedCheckout ? CSP_EXPANDED_CHECKOUT : CSP,
    // 2 years; keep for subdomains once confident none are served over HTTP
    'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': expandedCheckout ? 'camera=(), microphone=(), geolocation=(), payment=(self)' : 'camera=(), microphone=(), geolocation=(), payment=()',
    'Cross-Origin-Opener-Policy': 'same-origin'
  };
  if (isHtml) {
    headers['X-Robots-Tag'] = 'index, follow, max-image-preview:large';
  }
  return headers;
};
