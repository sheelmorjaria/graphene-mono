# Phase Two — Catalogue Optimisation: Implementation Report

**Scope:** `/products` at graphene-security.com (plus the product pages it links to)
**Branch:** `feature/catalogue-phase-two` (7 commits off `main` @ `8638a8b9`)
**Date:** 2026-12-15
**Status:** complete on the branch, verified on the real production image. **Not deployed — awaiting authorisation.**

Nothing was rebuilt or replaced. Design, series grouping, filters, sorting,
search, pagination, product URLs, variant selection, pricing, stock, cart,
checkout, payment verification and admin are unchanged; the pre-existing
`ProductListPage` regression suite (filters / sorting / pagination /
structure) runs unmodified except for two assertions that pinned the old H1.

---

## Before → After

| Area | Before | After |
|---|---|---|
| **H1** | "GrapheneOS Smartphones" | **"Buy GrapheneOS Phones in the UK"** |
| **Meta description** | Site default + page description **both** shipped (two competing tags) | **Exactly one**, unique, 154 chars |
| **Product descriptions (cards + 21 pages)** | One template for every model ("…Privacy-Focused Android Alternative") | **Unique per model**, generated from real variants (price band, sizes, colours, grades, support end, experimental flag) |
| **Product titles** | `Buy GrapheneOS Pixel 9 Pro \| De-Googled & UK Delivery \| Graphene Security` | **`Buy GrapheneOS Pixel 9 Pro UK \| Graphene Security`** (brief format) |
| **Product-name links** | Plain `<h3>` text; 21 identical "View Details" anchors | **Product name is the link** (descriptive anchor text); buttons gain an accessible name |
| **Benefit statements** | "Plug-and-play", "Escape Google's surveillance ecosystem", … | Four technically accurate statements (sandboxed Play, re-locked bootloader / verified boot, hardened malloc + Network/Sensors toggles, app sources) |
| **Catalogue intro** | One tagline | Concise 3-sentence intro |
| **GEO content below grid** | None | Comparison table (21 rows), per-model summaries, budget/premium, support explanation, 7 FAQs, retailer disclosure, contextual links |
| **Pixel 11 disclosure** | **None** on catalogue or product page (only a flash-service footnote) | Badge on every card + unmissable notice + **required consent** before Add to Cart; "experimental" also in the meta description and comparison table |
| **Structured data on /products** | Anonymous `WebPage` + ItemList | **`CollectionPage`** with `@id`, breadcrumb and `mainEntity → ItemList` |
| **Sitemap `lastmod`** | 1 date for all 34 URLs (deploy date); priority/changefreq present | **3 data-derived dates** (product `updatedAt`, blog `dateModified`, build date); priority/changefreq removed |
| **Unknown product/blog slug** | **HTTP 200** (soft-404) | **HTTP 404** with branded noindex page; just-published products still render |
| **Merchant Center feed** | **Did not exist** | `/api/feeds/google-products.xml` (+ same-origin proxy): 314 items from the live catalogue, one per variation |
| **Accessibility (/products)** | 97 | **100** (SEO 100 throughout) |

---

## Priority 1 — Product accuracy

**Support data — one source.** `deviceSupport.js` remains the single
authority for the manufacturer window (verified against
grapheneos.org/faq#device-lifetime) and now also for **support status**
(stable vs experimental) and a canonical `normalizeBaseModel`. The catalogue,
cards, product pages, schema, comparison table and feed all derive from it.

**Pixel 11 production status — verified 2026-12-15.** The GrapheneOS FAQ
lists all four Pixel 11 models under *"currently provides experimental
support for the following devices"*, and `/releases` labels each
"(experimental)". The device-lifetime table does carry their OEM window
(August 2033) — a separate fact. **Conclusion: experimental, not production.**

**Should experimental devices remain purchasable?** Reviewed; **owner
decision: keep selling with clear disclosure.** Before this change a
customer could pay £585–£1,285 with no indication anywhere on the sales
pages that support was experimental. Now: a card badge, a notice under the
product H1 linking to grapheneos.org, the status in the meta description and
comparison table, and a consent checkbox that gates Add to Cart.

**Storage / colour specs.** Variant data was already accurate; the
inconsistency was the `baseModel` form (`"Pixel 11 Pro XL"` vs `"9 Pro XL"`).
`normalizeBaseModel` makes them one identity. The comparison table and card
summaries list the storage tiers and colours actually on offer.

**Prices and availability.** "From" prices use **buyable** variants only
(sale price wins); sold-out models say so and quote no price — on cards, in
the table, in summaries and in the feed.

## Priority 2 — On-page SEO

Implemented as specified (see table). Canonical is
`https://graphene-security.com/products`; no robots meta (indexable).
Product URLs unchanged. The **duplicate meta description** was a real
defect: `index.html` carried a static tag that survived prerendering next
to each page's own. Removed; a guard test prevents its return.

## Priority 3 — GEO content

`CatalogueGuide` renders below the grid from the same `products` prop.
Every number is generated. No reviews, ratings, customer counts or
guarantees anywhere (asserted by test). The banking-app FAQ states the
Play Integrity caveat honestly; the "is it anonymous?" FAQ says no.

## Priority 4 — Technical validation (on the real production image)

| Check | Result |
|---|---|
| robots.txt | All private routes disallowed; AI crawlers allowed (owner policy); sitemap declared; JS/CSS/API not blocked |
| XML sitemap | Valid; 34 canonical HTTPS URLs; no private URLs; no dupes; **data-derived lastmod** |
| Search/AI crawler access | Googlebot and favicon fetcher UA → 200 on homepage and assets |
| Canonical tags | One per page, HTTPS, correct on /products, filter/sort URLs all canonicalise to `/products` |
| Meta robots | None on indexable pages; `noindex` on cart/checkout/login/admin/search and on 404s |
| HTTP status | Pages 200; unknown route **404**; unknown product/blog slug **404**; trailing slash 301; `/` 301 → `/products` (homepage is a separate task) |
| Initial HTML | H1, intro, benefits, cards with descriptive links, guide, CollectionPage + ItemList all present in the prerendered HTML |
| Structured data | CollectionPage (with `@id`, breadcrumb, mainEntity) + ItemList (21) on /products; ProductGroup per variant on every product page; JSON parses; `<` escaped |
| Variant URLs | `?variant=<sku>` serves 200 and preselects |
| Merchant Center feed | RSS 2.0 / g: namespace; 314 items; id = SKU; condition `used`; prices == DB (sample verified); shipping + 28-day returns from verified terms |
| Mobile performance (lab, local, uncompressed) | perf 57 / SEO 100 / a11y 100 — same method as the earlier A/B; production adds gzip |
| Accessibility | **/products 100**, product page 100 |

## Priority 5 — Regression testing

| Requirement | Evidence |
|---|---|
| Product links operational | 21/21 product pages prerender; every card name link verified against its existing URL |
| Price / condition filters, sorting, search, categories | `ProductListPage.test.jsx` 19/19 (unchanged logic) |
| Variants selectable | `VariationSelector` 22/22, `ProductDetailsPage` 29/29 |
| Selected price == cart | `testCart.addToCart` called with exact `(productId, qty, variationId)` incl. qty 3 |
| Server-side price validation | `paymentController` derives price from DB ("uses salePrice when present") |
| Checkout / payment verification | integration 933/933, e2e 42/42; `verifyPayPalWebhookSignature` still on both capture paths |
| CSRF / rate limiting / helmet | Mounted in `app.js`, untouched |
| Admin changes propagate | catalogue/schema/feed all read the live API at build/request time |
| No private data exposed | feed and sitemap tested for customer fields; private routes 404/noindex |
| No unauthorised tracking | none added (verified: no analytics in the build) |
| Mobile usable | Lighthouse mobile emulation; layouts unchanged |
| Performance maintained | transfer 1.5 MB local (catalogue grew by the guide, ~+100 KB HTML; gzip in prod) |

**Backend:** unit 1307 · model 468 · integration 933 · security 51 · e2e 42 — all pass.
**Frontend:** 1803 pass / 137 files.

---

## Changed source files (33)

Backend: `utils/merchantFeed.js` (new), `controllers/merchantFeedController.js` (new), `routes/feeds.js` (new), `app.js` (+3 lines), 2 test files.
Frontend: `utils/catalogueData.js` (new), `utils/sitemap.js` (new), `utils/deviceSupport.js`, `utils/structuredData.js`, `components/CatalogueGuide.jsx` (new), `components/ProductCard.jsx`, `pages/ProductListPage.jsx`, `pages/ProductDetailsPage.jsx`, `server.js`, `server/requestPolicy.js`, `scripts/prerender.mjs`, `index.html`, 9 test files, 2 evidence files.

**Database changes:** none. **Configuration:** none.

---

## Known limitations / notes

- A pre-existing timing flake in `AdminLoginPage.test.jsx` (a `setState` after jsdom teardown) surfaces ~1 run in 5 in the full suite. Not touched by this work; passes in isolation and on `main`. Worth a `waitFor` cleanup separately.
- The `lastmod` for a product reflects `updatedAt`, which the nightly price sync bumps on every price change — accurate, but it will move often.
- `google_product_category` is the static Taxonomy ID 263 (Mobile Phones).

## Outstanding manual actions

1. **Deploy** — frontend (CapRover) **and** backend (new `/api/feeds` route). The storefront feed proxy returns 502 until the backend is live. Then: `curl https://graphene-security.com/feeds/google-products.xml` → 200.
2. **Merchant Center** — add a *scheduled feed* with that URL; set shipping (£20.45 Royal Mail Special Delivery, 1 day) and the 28-day return policy in Merchant Center too (feed values must agree). Expect **"Missing GTIN"** warnings for refurbished handsets — set identifier status to "no identifier" per the condition policy; do not invent values.
3. **Search Console** — Request indexing for `/products` and the four Pixel 11 pages; resubmit the sitemap (lastmod now meaningful).
4. **Re-check Pixel 11 status** periodically (both FAQ and /releases); when stable, remove the four keys from `EXPERIMENTAL_MODELS` in `deviceSupport.js` — the badge, notice, consent gate and meta wording all disappear automatically.
5. **Rich Results Test** on `/products` and one product page after deploy to confirm CollectionPage / ProductGroup parse.
