// Sitemap generation for the build-time prerender (scripts/prerender.mjs).
//
// Every URL gets a lastmod that reflects a MEANINGFUL content change:
//   - /products/<slug>  → the product's updatedAt from the detail API
//   - /blog/<slug>      → the post's dateModified from the blog registry
//   - everything else   → the build date (static pages change on deploy)
// Before 2026-12-15 all 34 URLs carried the deploy date (1 distinct value),
// which tells search engines nothing about what changed. priority and
// changefreq are omitted: Google ignores them.

// Private / transactional routes must never be listed.
const BLOCKED = ['^/admin', '^/cart', '^/checkout', '^/login', '^/register', '^/orders', '^/account', '^/my-account', '^/search', '^/profile', '^/addresses', '^/order-confirmation', '^/flash-order', '^/reset-password', '^/forgot-password', '^/verify-email', '^/change-password'];
const BLOCKED_RE = new RegExp(BLOCKED.join('|'));

export const isSitemapEligible = (route) =>
  typeof route === 'string' && route.startsWith('/') && !route.includes('//') && !BLOCKED_RE.test(route);

// YYYY-MM-DD from an ISO string, or null.
const dayOf = (iso) => {
  if (!iso) return null;
  const m = String(iso).match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
};

export const lastmodFor = (route, { productDates = new Map(), blogDates = new Map(), buildDate }) => {
  const product = route.match(/^\/products\/([^/]+)$/);
  if (product && productDates.has(product[1])) {
    const d = dayOf(productDates.get(product[1]));
    if (d) return d;
  }
  const blog = route.match(/^\/blog\/([^/]+)$/);
  if (blog && blogDates.has(blog[1])) {
    const d = dayOf(blogDates.get(blog[1]));
    if (d) return d;
  }
  return buildDate;
};

const escapeXml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const buildSitemapXml = (routes, { productDates, blogDates, buildDate, origin }) => {
  const eligible = [...new Set(routes)].filter(isSitemapEligible);
  const entries = eligible
    .map((route) => {
      const loc = route === '/' ? origin : `${origin}${route}`;
      return `  <url><loc>${escapeXml(loc)}</loc><lastmod>${lastmodFor(route, { productDates, blogDates, buildDate })}</lastmod></url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
};
