# Baseline Audit — SEO / GEO / Website Optimisation

**Site:** https://graphene-security.com
**Audit date:** 2026-12-14 (evidence captured 18:30–18:55 UTC)
**Branch:** `feature/seo-geo-optimisation` (from `main` @ `59d0e92f`)
**Method:** source inspection of the monorepo, read-only HTTP probes against
production, local Lighthouse 13.8.0 (mobile, simulated throttling, Chrome for
Testing 143), the official GrapheneOS FAQ, and the PageSpeed Insights quota
having been exhausted, local Lighthouse was used instead (lab data, not field).

Every finding is classified as **CONFIRMED ISSUE**, **SATISFACTORY**,
**NEEDS VERIFICATION** or **OPTIONAL ENHANCEMENT**. Where the master prompt's
"previous audit" differs from verified current evidence, this document follows
the evidence and says so.

---

## 0. Executive summary

The site is in far better shape than the master prompt assumes. It is **not**
a client-rendered-only SPA: public pages are **pre-rendered at build time**
with real HTML, titles, canonicals and JSON-LD, served by a small Node server
on **CapRover** (not Coolify, Vercel or Render — those configs are stale).
Lighthouse **SEO scores 100 on every tested page**, performance is 92–96, and
there is no tracking of any kind.

The real problems are narrower and specific:

| # | Severity | Finding | Evidence |
|---|---|---|---|
| 1 | **High** | `/` 301-redirects to `/products`; there is no homepage | live probe; `server.js:112-116` |
| 2 | **High** | Every unknown URL returns **HTTP 200** (soft 404) | `/nonexistent-seo-audit-404` → 200 |
| 3 | **High** | Product JSON-LD advertises a **single £424.99 InStock offer** for a product with 18 variants (£425–£715, 6 out of stock); `priceValidUntil` is **in the past** (2026-12-10); `sku` is the Mongo `_id` | live JSON-LD on `/products/grapheneos-pixel-10` |
| 4 | **High** | `/og-image.jpg` and `/logo.png` are referenced site-wide and are **live 404s** → no social previews anywhere | live probe |
| 5 | **High** | **No security headers at all** on production (no CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy) | live response headers |
| 6 | **High** | Catalogue mobile **LCP 2.9 s** (target ≤ 2.5 s) — caused by a **1.9 MB placeholder image** × 49 references on the Pixel 11 products | Lighthouse baseline |
| 7 | **High** | Customer-facing **support dates are wrong** for 5 models (10a, 10, 10 Pro, 10 Pro XL, 9a) | `deviceSupport.js` vs official FAQ |
| 8 | Medium | `noindex` is never used; cart/search/auth/admin pages emit a self-canonical and an indexable default title | `SEOWrapper.jsx`; 0 usages |
| 9 | Medium | All product links read "View Details"; no descriptive anchor text | `ProductCard.jsx:188` |
| 10 | Medium | Sitemap `lastmod` = deploy date for every URL | live sitemap: 1 distinct value |
| 11 | Medium | No `shippingDetails` / `hasMerchantReturnPolicy`; no Merchant Center feed | `structuredData.js`; 404 on feed paths |
| 12 | Medium | `/about` and `/device-verification` **do not exist** (return the empty SPA shell with 200) | live probe |
| 13 | Medium | HTTP→HTTPS is a **302** (CapRover nginx default), not a 301 | live probe |

---

## 1. Architecture (verified)

| Aspect | Finding | Class |
|---|---|---|
| Framework | React 19.2.3, react-router-dom 7, Vite 6, Tailwind 4, Redux Toolkit, `react-helmet-async` 2 | SATISFACTORY |
| Rendering | Client-rendered SPA **+ build-time prerender** (`apps/frontend/scripts/prerender.mjs`, Puppeteer + system Chromium). Prerendered HTML written to `dist/<route>/index.html`; React `createRoot`s over it. | SATISFACTORY |
| Production host | **CapRover**. `captain-definition-frontend` runs `npm run build` **then** `node scripts/prerender.mjs`; runtime image runs `server.js` on port 3000 behind CapRover's nginx. Backend: `captain-definition-backend`, port 5000, MongoDB, volumes for uploads/logs. | SATISFACTORY |
| Stale deploy configs (not used) | `vercel.json`, `render.yaml`, `render-build.sh`, `Dockerfile`, `Dockerfile.coolify`, `docker-compose.coolify.yml`, `nginx.conf`, `.env.coolify.example`, `deploy-coolify.sh`. **None of these run the prerender step or `server.js`.** CLAUDE.md and README still say "Vercel / AWS". | CONFIRMED ISSUE (hygiene; Low) — risk of a future deploy using a config without prerender/redirects |
| API | Separate origin `https://api.graphene-security.com/api`, baked into the bundle. `/api/*` is **not** proxied through the main domain (`server.js:138-142` returns 404). CORS locked to the storefront origin with credentials. | SATISFACTORY |
| Database | MongoDB via Mongoose; no migration tool (schema changes are additive) | INFO |
| Existing tests | Frontend vitest (540 tests in services/utils/checkout), backend vitest (unit / model / integration / e2e / security configs), root `node --test` parser suite, Playwright e2e config present. CLAUDE.md's "Jest" is stale. | SATISFACTORY |
| Analytics | **None.** No GA, GTM, Plausible, Sentry, pixels. No consent banner needed. | SATISFACTORY (privacy-positive) |

### Route inventory (public / indexable)

| Route | Page | Prerendered | In sitemap | Notes |
|---|---|---|---|---|
| `/` | `<Navigate to="/products">` | **Never** | No | **301 → /products** on the server |
| `/products` | ProductListPage | Yes | Yes | |
| `/products/:slug` | ProductDetailsPage | Yes (per slug) | Yes | 17 phones + 4 Pixel 11 |
| `/flash-service` | FlashServicePage | Yes | Yes | |
| `/aegis`, `/aegis/installer` | AegisPage / installer | Yes | Yes | |
| `/blog`, `/blog/:slug` | BlogListPage / BlogPostPage | Yes | 2 posts | |
| `/faq` | FAQPage | Yes | Yes | |
| `/shipping`, `/refunds`, `/privacy`, `/terms` | Policy pages | Yes | Yes | |
| `/contact-us` | ContactUsPage | Yes | Yes | |
| `/search` | SearchResultsPage | No (blocked) | No | **Indexable, no noindex** |
| `/cart`, `/checkout`, `/checkout/success`, `/order-confirmation/:id`, `/flash-order/success` | Transactional | No | No | **Indexable, self-canonical** |
| `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | Auth | No | No | **Indexable, self-canonical** |
| `/profile`, `/orders`, `/addresses`, `/account/privacy`, `/my-account/*`, `/change-password` | Private (customer) | No | No | Auth-gated; self-canonical |
| `/admin/*` | Admin | No | No | Auth-gated; self-canonical |
| `*` | NotFoundPage | — | No | **HTTP 200** |
| `/about`, `/device-verification`, `/business`, `/privacy-phones` | **Do not exist** | — | No | Return empty shell with **200** |

Full classification: see `route-inventory.md`.

---

## 2. Findings

Format: **ID** · severity · class · location → observed · evidence · proposed fix · regression risk · validation.

### Technical SEO foundations (§4 of the brief)

**F-01 · High · CONFIRMED ISSUE · `/` — no homepage; root 301s to the catalogue**
Observed: `GET /` → `301 Location: /products` (`Cache-Control: max-age=86400`).
`App.jsx:539-540` renders `<Navigate to="/products" replace />`; there is no
`HomePage` component. The prerenderer deliberately skips `/`
(`prerender.mjs:213-216`).
Evidence: live probe 2026-12-14; `server.js:106-116`; git `64edb8eb` explains
the redirect was added to fix a **duplicate-canonical** problem (the prerender
had saved a second copy of the catalogue at `/`).
Fix: build a real `HomePage` with its own content, prerender `/`, remove the
server 301 and the `<Navigate>`, keep the client-side `<Route path="/">`.
The original duplicate issue cannot recur because `/` and `/products` will
have different content, titles and self-canonicals.
Risk: **Medium** — this reverses a deliberate prior fix; must verify in GSC
after deploy that `/` and `/products` each self-canonicalise.
Validate: `/` → 200, own `<title>`, self-canonical `https://graphene-security.com/`,
single H1, sitemap includes `/`, `/products` still 200 with its own canonical.

**F-02 · High · CONFIRMED ISSUE · `server.js:145-160,189` — soft 404s**
Observed: any unknown path (`/nonexistent-seo-audit-404`, `/about`, `/business`)
returns the 895-byte SPA shell with **HTTP 200**, default title, no canonical.
Risk: crawl-budget waste, "Soft 404" in GSC, and it masks the fact that
required pages (About, Verification) simply don't exist.
Fix: in `server.js`, when a request has no prerendered file and is not a
known SPA route, serve a branded 404 page with a real **404** status. Needs an
authoritative list of client-only routes (auth, cart, checkout, account,
admin) that must still get the shell with 200 — sourced from the router.
Risk: **High** if the allow-list is wrong (a real route would 404). Mitigate
with a test that walks `App.jsx` routes and asserts each gets 200.
Validate: unknown → 404 with branded page; every real route → 200.

**F-03 · Medium · CONFIRMED ISSUE · HTTP→HTTPS is 302**
Observed: `http://graphene-security.com/products` → `302` → https. www→non-www
is a correct 301 (`server.js:94-104`). Trailing slash → 301 (correct).
Uppercase host and query strings pass through unchanged (fine).
Fix: set a permanent redirect in the CapRover app's nginx config (CapRover
supports custom nginx config via the app's "NGINX" settings / a
`nginx-override.conf`), or enable HSTS which makes the first HTTPS hop
sticky. Risk: Low. Validate with `curl -I http://…` → 301.

**F-04 · Medium · CONFIRMED ISSUE · sitemap `lastmod` is the deploy date**
Observed: all 30 URLs have `<lastmod>2026-11-10</lastmod>` (the last deploy).
`prerender.mjs:286` uses `new Date()`. Signals to engines that nothing ever
changes meaningfully. Also: priorities/`changefreq` are static boilerplate,
the sitemap omits `/` (correct today; changes with F-01), and only 2 blog
posts are listed (there are only 2 — correct).
Fix: emit `lastmod` from authoritative data — `product.updatedAt` (already in
the API), blog post `updatedAt` — and the file mtime for static pages; drop
`changefreq`/`priority` (ignored by Google). Risk: Low.
Validate: product URLs carry distinct, data-derived `lastmod` values.

**F-05 · Low · SATISFACTORY (policy) / CONFIRMED ISSUE (gaps) · robots.txt**
Observed (live): permits all crawlers, explicitly **welcomes** every AI crawler
including training bots (`GPTBot`, `ClaudeBot`, `Google-Extended` `Allow: /`).
**Owner decision 2026-12-14: keep the open policy** — the master prompt's
illustrative GPTBot/ClaudeBot/Google-Extended block is **not** to be applied.
Gaps (confirmed): `/cart`, `/search`, `/login`, `/register`, `/verify-email`,
`/account/privacy`, `/flash-order/success` not disallowed; `/admin` (exact)
is not matched by `Disallow: /admin/`. `Crawl-delay` is inside the `CCBot`
group only.
Fix: add the missing `Disallow` lines and `Disallow: /admin`; keep every AI
bot allowed; do **not** disallow `/api/` wholesale (the prerendered pages embed
their data, but the live SPA fetches it). Add `noindex` on those pages too
(F-08) — robots-disallowed pages can't be seen to be noindexed.

### Product data accuracy (§5)

**F-06 · High · CONFIRMED ISSUE · `apps/frontend/src/utils/deviceSupport.js` — wrong support dates**
Verified against the official table at grapheneos.org/faq#device-lifetime
("OEM minimum support end"), fetched 2026-12-14:

| Model | Site shows | Official | |
|---|---|---|---|
| Pixel 10a | October 2032 | **March 2033** | wrong |
| Pixel 10 | October 2032 | **August 2032** | wrong |
| Pixel 10 Pro | October 2032 | **August 2032** | wrong |
| Pixel 10 Pro XL | October 2032 | **August 2032** | wrong |
| Pixel 9a | August 2031 | **April 2032** | wrong |
| Pixel 10 Pro Fold | October 2032 | October 2032 | ✓ |
| Pixel 9 / 9 Pro / 9 Pro XL / 9 Pro Fold | August 2031 | August 2031 | ✓ |
| Pixel 8a | May 2031 | May 2031 | ✓ |
| Pixel 8 / 8 Pro | October 2030 | October 2030 | ✓ |
| Pixel 7 / 7 Pro | October 2027 | October 2027 | ✓ |
| Pixel 7a | May 2028 | May 2028 | ✓ |
| Pixel Fold | June 2028 | June 2028 | ✓ |
| Pixel 11 series | August 2033 | August 2033 | ✓ (on branch `feature/pixel-11-…`) |

The master prompt's corrections table is **confirmed in full**. Also, the
customer-facing wording "GrapheneOS support ends: <month>" over-promises:
GrapheneOS cannot patch after the OEM stops shipping device support code.
Fix: correct the 5 values; rename the label to "Minimum guaranteed manufacturer
security updates until"; keep month precision (no invented day).
Risk: Low. Validate: unit test the table against the official values.

**F-07 · Medium · CONFIRMED ISSUE · product `attributes` are stale single-value seeds**
Observed (live API): Pixel 10a `Available Storage=128GB, Available Colors=Obsidian`
while its variations offer more; Pixel 10 Pro Fold shows `Moonstone` only.
`ProductDetailsPage.jsx:387-407` renders `attributes` verbatim regardless of
the selected variant. This is the master prompt's "specs show only the default
storage/colour" finding — **confirmed**.
Fix: derive the specs shown from `product.variations` (all storage tiers,
colours, conditions) and reflect the selected variant where labelled
"Selected". Treat `attributes` as non-authoritative.
Risk: Low (display only).

**F-08 · High · CONFIRMED ISSUE · `structuredData.js:24-56` — product structured data misrepresents the product**
Observed (live on `/products/grapheneos-pixel-10`, API cross-check):
- 18 variations, £424.99–£715, 12 in stock / 6 out of stock.
- JSON-LD emits **one `Offer` at £424.99, `InStock`** — the minimum price
  presented as *the* price, and no per-variant availability.
- `priceValidUntil: "2026-12-10"` — **already expired** (build date + 30 days,
  `structuredData.js:48`; no deploy since 2026-11-10).
- `sku` = `"69768caa87a0c7ade0019a07"` (Mongo `_id`). `product.sku` is
  `undefined` in the API; real variation SKUs exist (`PIX-10-128GB-OBSIDIAN-B`).
- No `itemCondition`, `shippingDetails`, `hasMerchantReturnPolicy`.
- `product:price:amount` meta is empty and `product:availability` is always
  "out of stock" (`ProductDetailsPage.jsx:164-166` reads `product.price` /
  `product.inStock`, which the API doesn't return).
Fix: emit `ProductGroup` + per-variant `Product` (stable `sku` = variation
SKU) + `Offer` with real price/availability per variant; `itemCondition`
mapped from grade (see F-09); shipping/returns from policy data; drop
`priceValidUntil` or derive it honestly. Fix the product meta tags.
Risk: Medium — must match visible prices exactly. Validate: parse JSON-LD,
compare every offer to the API; Rich Results Test.

**F-09 · Medium · NEEDS VERIFICATION (owner) · condition/grade mapping**
The store grades handsets Excellent / Good / Fair (CeX A/B/C). These are
**used, professionally prepared** handsets — none may be described as `new`
to Merchant Center. The schema must emit `itemCondition` as
`https://schema.org/UsedCondition` (or the approved equivalent) for all
grades. Owner to confirm: whether any grade is marketed as like-new/opened,
battery-health information, and included accessories, so the grading page
can be written accurately. No data exists in the DB for battery health.

**F-10 · High · CONFIRMED ISSUE · `/images/placeholder.png` is 1.9 MB (1024×1536)**
Observed: the four Pixel 11 products (created 2026-12-14 18:40) reference the
placeholder for all 49 images; `placeholder-out-of-stock.png` is the same
file. It is 85% of the catalogue's 2.2 MB payload and pushes mobile LCP to
2.9 s. No Pixel 11 photos exist in `public/images/products/`.
Owner decision 2026-12-14: **keep the Pixel 11 products live and optimise.**
Fix: ship a small (<20 KB) WebP placeholder with explicit dimensions;
optimise the real product photos (most are 10–17 KB JPEG/WebP already — fine).
Risk: Low.

### On-page SEO & structured data (§6–7)

**F-11 · Medium · CONFIRMED ISSUE · `noindex` never used**
`SEOWrapper.jsx:14,47` supports a `noindex` prop; **zero** pages pass it. The
App-level SEOWrapper (`App.jsx:527-534`) runs on every route, so
`/cart`, `/checkout`, `/login`, `/admin/login`, `/search` etc. emit an
indexable default title and a self-canonical. Fix: default `noindex` for
auth/transactional/account/admin/search routes. Risk: Low.

**F-12 · High · CONFIRMED ISSUE · `/og-image.jpg`, `/logo.png` are live 404s**
`SEOWrapper.jsx:23` and `structuredData.js:66,183,195` reference both; the
real logo is `/images/logo.png`. Every non-product page's social preview is
broken (WhatsApp/X/Signal previews show no image). Fix: create a real
1200×630 OG image, point the logo URL at the existing file. Risk: Low.

**F-13 · Medium · CONFIRMED ISSUE · `twitter:site` = `@grapheneos`** (`App.jsx:532`)
That is the GrapheneOS *project's* handle. `structuredData.js:75-77`
deliberately avoids `sameAs` to the project. Fix: remove the tag (the store
has no verified X profile). Do not add GrapheneOS to `sameAs`.

**F-14 · Medium · CONFIRMED ISSUE · generic "View Details" anchor text**
`ProductCard.jsx:188` — every product link has identical, non-descriptive text
and the product name `<h3>` is not inside the `<a>`. Fix: make the card
title (or image) the link with descriptive text. Risk: Low.

**F-15 · Low · CONFIRMED ISSUE · `meta keywords` emitted site-wide** (`SEOWrapper.jsx:44`) — ignored by Google; remove. Also FAQ sets `document.title` imperatively *and* a different Helmet title (`FAQPage.jsx:54` vs `:532`).

**F-16 · Low · CONFIRMED ISSUE · `/flash-service`, `/aegis` emit no page-level structured data** — no `Service`/`Offer`. Flash price is £84.99 base (verify UK return postage £20.45 from `FLASH_ORDER_PRICING`). Add `Service` + `Offer` from the same constants the form uses.

**F-17 · Low · CONFIRMED ISSUE · FAQ JSON-LD covers 9 of 21 visible FAQs** (`FAQPage.jsx:9` vs `:70`) — hand-maintained twins. Fix: generate both from one source.

### Site architecture / GEO (§9–10)

**F-18 · Medium · CONFIRMED ISSUE · `/about` and `/device-verification` do not exist** — both are required by the brief (§9.2, §9.3). `/business`, `/privacy-phones` also absent (optional). Independent-retailer disclosure exists only in `llms.txt`.

**F-19 · Optional · SATISFACTORY · `llms.txt` exists** and is accurate (states Pixel 6a–10 series; should be refreshed for Pixel 11 when that branch merges).

### Performance (§14) — lab baseline, mobile, simulated throttling

| Page | Perf | SEO | A11y | LCP | CLS | TBT | Transfer |
|---|---|---|---|---|---|---|---|
| `/products` | 92 | 100 | 89 | **2905 ms** | 0.000 | 21 ms | 2211 KB |
| `/products/grapheneos-pixel-10` | 93 | 100 | 89 | 2646 ms | 0.078 | 0 ms | 359 KB |
| `/flash-service` | 96 | 100 | 88 | 2266 ms | 0.000 | 10 ms | 296 KB |
| `/blog` | 96 | 100 | 91 | 2281 ms | 0.000 | 34 ms | 294 KB |
| `/faq` | 96 | 100 | 90 | 2278 ms | 0.000 | 2 ms | 299 KB |

Metrics summary: `performance-baseline.md`. **Lighthouse SEO ≥ 95 and Perf ≥ 90 targets are already met**; CWV LCP is not (catalogue 2.9 s, product page 2.6 s).

**F-20 · Medium · CONFIRMED ISSUE · main product image `loading="lazy"`, no width/height** (`ImageGallery.jsx:76-81`) — the LCP candidate is lazy-loaded. Fix: `loading="eager"`, `fetchpriority="high"`, explicit dimensions. Risk: Low.
**F-21 · Low · CONFIRMED ISSUE · single 909 KB JS bundle** (raw; ~180 KB gz + 62 KB react-vendor per Lighthouse), 88% unused on product pages; `font-display` audit fails; `.gz` files are generated by `vite-plugin-compression` but `server.js` never serves them. Route-level code splitting (admin, Aegis installer with WebUSB deps, PayPal) is the biggest lever.

### Accessibility (§15)

**F-22 · Medium · CONFIRMED ISSUE · FAQ search input has no label** (`FAQPage.jsx:566-571`). Low: nested `<main>` (`App.jsx:537` + page-level `<main>`), two `<nav>` without `aria-label` (`App.jsx:274,356`), H2→H4 skip (`ProductDetailsPage.jsx:302`), cart icon link named via child SVG only, decorative SVGs without `aria-hidden`. Forms otherwise well labelled.

### Security (§16)

**F-23 · High · CONFIRMED ISSUE · production sends no security headers.** `server.js:189-193` sets only Content-Type/Cache-Control/Last-Modified. `public/_headers` (CSP etc.) is a Vercel/Netlify convention and is **dead on CapRover**. No HSTS anywhere in the repo. The stale `_headers` CSP **omits PayPal** (would break checkout if ever honoured); a second, contradictory `_headers` exists at the app root.
Fix: set headers in `server.js`: CSP (self + `api.graphene-security.com` + PayPal SDK/frames + Google Fonts), HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`. **Must be tested against the PayPal sandbox flow before release** — a wrong CSP breaks checkout. Risk: **High** if untested.

### Privacy

No analytics, no third-party scripts beyond PayPal and Google Fonts. **SATISFACTORY.** Any analytics addition (brief §16) requires owner approval and a privacy-policy change; recommended to defer.

---

## 3. Master-prompt claims vs verified evidence

| Brief claim | Verified status |
|---|---|
| Root domain redirects to catalogue | **Confirmed** (F-01) |
| Device support-date corrections table | **Confirmed in full** against the official FAQ (F-06) |
| Specs show only default storage/colour | **Confirmed** (F-07) |
| Flash service £84.99 + £20.45 UK return | Base £84.99 confirmed in code; postage to verify from `FLASH_ORDER_PRICING` |
| " robots.txt should block GPTBot / ClaudeBot / Google-Extended" | **Contradicted by owner policy** — open AI-crawler policy stands (F-05) |
| Legal entity "Privacy Store Ltd" | **Owner-confirmed 2026-12-14**; already in `Footer.jsx:161` |
| Hosting "Vercel / AWS" (CLAUDE.md) | **Wrong** — production is CapRover (§1) |
| Lighthouse SEO < 95 / perf targets | **Already met** (perf 92–96, SEO 100) |
| Missing sitemap / robots / structured data / canonicals | **Not missing** — all exist; they have specific defects (F-04, F-08, F-11) |

## 4. Owner decisions recorded (2026-12-14)

1. Pixel 11 products: **keep live, optimise** (not deactivate).
2. AI crawlers: **keep allowing all**, including training bots.
3. Legal entity: **Privacy Store Ltd** is correct — may be published.

## 5. Blocked / needs owner

- **CapRover dashboard access** — permanent HTTP→HTTPS redirect (F-03) and confirming crawler access through any CapRover/nginx bot protection. Owner action.
- **Search Console / Bing Webmaster / Merchant Center** — no account access from the repo. Owner setup; documentation to be provided.
- **Google Photos / brand assets** — a real 1200×630 OG image and Pixel 11 product photos do not exist in the repo. Owner to supply, or I generate a typographic OG card from the existing logo.
- **Grade/condition policy details** (F-09) for the grading page.
- **Any analytics** — not implemented; needs approval + policy change.
