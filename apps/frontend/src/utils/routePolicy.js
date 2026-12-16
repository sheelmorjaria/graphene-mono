// Route classification for indexing (brief §4.5/§4.6, §10) and default
// metadata for static routes. Pure functions — used by App.jsx (noindex +
// fallback titles), tests, and by the build/prerender tooling.

// Public routes that should be in search indexes and the sitemap, with their
// default metadata (brief §6.2). Titles must NOT end with the brand —
// SEOWrapper appends " - Graphene Security" exactly once.
export const INDEXABLE_STATIC_ROUTES = {
  '/': {
    title: 'GrapheneOS Phones UK - Privacy Phones',
    description:
      'Buy Google Pixel phones with GrapheneOS pre-installed. Professionally prepared privacy smartphones with specialist UK support, from an independent UK retailer.'
  },
  '/products': {
    title: 'Buy GrapheneOS Phones & De-Googled Pixels UK',
    description:
      'Buy Google Pixel phones with GrapheneOS pre-installed. Choose storage, colour and condition; Royal Mail Special Delivery across the UK and international shipping.'
  },
  '/flash-service': {
    title: 'GrapheneOS Installation & Flashing Service UK',
    description:
      'Professional GrapheneOS installation on your own Google Pixel. Post your handset, we flash and verify it, and return it by insured Royal Mail Special Delivery.'
  },
  '/aegis': {
    title: 'Aegis Mobile Security Suite',
    description:
      'Aegis Hardening Suite for GrapheneOS Pixels: duress wipe, automated wipe timers and anti-seizure countermeasures, installed with no root and no OS modification.'
  },
  '/blog': {
    title: 'GrapheneOS & Mobile Privacy Guides',
    description:
      'Guides on GrapheneOS, mobile privacy and security: choosing a Pixel, app compatibility, duress protection and how long your device receives security updates.'
  },
  '/faq': {
    title: 'GrapheneOS Phones FAQ - Apps, Security & Delivery',
    description:
      'Frequently asked questions about GrapheneOS phones: apps and banking, security updates, delivery, returns, warranty and payment, answered by a UK specialist retailer.'
  },
  '/contact-us': {
    title: 'Contact Graphene Security - UK Customer Support',
    description:
      'Contact Graphene Security for help with GrapheneOS phones, the flashing service, delivery or returns. UK-based customer support by email.'
  },
  '/shipping': {
    title: 'UK & International Delivery',
    description:
      'Delivery options for GrapheneOS phones: Royal Mail Special Delivery next working day in the UK, plus European and international shipping with tracked delivery.'
  },
  '/about': {
    title: 'About Graphene Security - Independent UK Retailer',
    description:
      'Graphene Security is an independent UK retailer of Google Pixel phones with GrapheneOS pre-installed, and provider of a professional GrapheneOS installation service.'
  },
  '/device-verification': {
    title: 'Our GrapheneOS Device Verification Process',
    description:
      'How every GrapheneOS phone is prepared and verified before dispatch: installation, bootloader re-locking, verified boot, update status and functional testing.'
  },
  '/refunds': {
    title: 'Returns & Refunds',
    description:
      'Returns policy for GrapheneOS phones and services: 28-day returns from delivery, how to request one, refund timing and exclusions.'
  },
  '/privacy': {
    title: 'Privacy Policy',
    description:
      'How Graphene Security handles personal data, in line with UK GDPR: what we collect for orders, how long we keep it, and your rights.'
  },
  '/terms': {
    title: 'Terms of Service',
    description:
      'Terms and conditions for buying GrapheneOS phones, the flashing service and digital products from Graphene Security, a UK retailer.'
  }
};

// Feature flag: the Aegis Hardening Suite is HIDDEN from visitors while it is
// being debugged (owner request, 16 Dec 2026). Hidden means no nav, footer or
// product-page links, not prerendered, noindex and absent from the sitemap.
// The route itself still renders for anyone who has the URL, and the server
// still serves it (it stays in INDEXABLE_STATIC_ROUTES for that reason), so it
// can be worked on in place. To unhide: set VITE_ENABLE_AEGIS=true at build
// time (CapRover app env; the Dockerfile forwards it) or change the default.
// Read in the browser (import.meta.env, injected by Vite) and in Node for the
// prerenderer and server (process.env) — hence the guards.
const envFlag =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_ENABLE_AEGIS) ||
  (typeof globalThis !== 'undefined' && globalThis.process?.env?.VITE_ENABLE_AEGIS);
export const AEGIS_ENABLED = envFlag === 'true';
export const isAegisPath = (p) => p === '/aegis' || p.startsWith('/aegis/');

// Prefixes that are public content. Nested paths under them are indexable
// (e.g. /products/<slug>, /blog/<slug>, /aegis/installer).
const INDEXABLE_PREFIXES = ['/products', '/blog', '/aegis'];

// Everything else that is a real app route is NOT for indexing: transactional,
// auth, customer account, admin, and internal search results.
const NOINDEX_EXACT = new Set([
  '/cart',
  '/checkout',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/search',
  '/profile',
  '/orders',
  '/addresses',
  '/account',
  '/change-password',
  '/my-account',
  '/nonexistent'
]);
const NOINDEX_PREFIXES = [
  '/checkout',
  '/order-confirmation',
  '/flash-order',
  '/reset-password',
  '/orders',
  '/my-account',
  '/account'
];

const PRIVATE_PREFIXES = ['/admin'];

// Strip query/hash, collapse trailing slashes, lower-case the path segment.
export const normalisePath = (path) => {
  if (typeof path !== 'string' || !path.startsWith('/')) return '/';
  const clean = path.split('?')[0].split('#')[0];
  const trimmed = clean.length > 1 ? clean.replace(/\/+$/, '') : clean;
  return trimmed.toLowerCase();
};

export const isPrivateRoute = (path) => {
  const p = normalisePath(path);
  return PRIVATE_PREFIXES.some((prefix) => p === prefix || p.startsWith(`${prefix}/`));
};

// May appear in search results and the sitemap.
export const isIndexableRoute = (path) => {
  const p = normalisePath(path);
  if (isPrivateRoute(p)) return false;
  if (!AEGIS_ENABLED && isAegisPath(p)) return false;
  if (INDEXABLE_STATIC_ROUTES[p]) return true;
  return INDEXABLE_PREFIXES.some((prefix) => p.startsWith(`${prefix}/`));
};

// Must carry <meta name="robots" content="noindex, nofollow">.
// Everything that is not indexable (private, transactional, auth, search,
// unknown/404) is noindex — safe by default.
export const shouldNoindex = (path) => !isIndexableRoute(path);

const DEFAULT_TITLE = 'GrapheneOS Phones UK - Privacy Phones';
const DEFAULT_DESCRIPTION =
  'Buy Google Pixel phones pre-installed with GrapheneOS. Secure, private, and anonymous shopping with PayPal payment options.';

export const routeTitle = (path) =>
  INDEXABLE_STATIC_ROUTES[normalisePath(path)]?.title || DEFAULT_TITLE;

export const routeDescription = (path) =>
  INDEXABLE_STATIC_ROUTES[normalisePath(path)]?.description || DEFAULT_DESCRIPTION;
