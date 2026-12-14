# Accessibility Report — Automated Scan (Lighthouse / axe-core)

**Date:** 2026-12-14
**Method:** Lighthouse 13.8.0 accessibility category (axe-core rules), mobile
emulation, run against the real production build (vite build + prerender)
served by the production `server.js` locally. "Before" = commit `59d0e92f`
prebuilt and prerendered from its own source; "after" = the tip of
`feature/seo-geo-optimisation`. Same tool, same settings, same server for
both — a controlled A/B. Raw JSON: not committed (reproducible with the
commands in `performance-baseline.md`).

> **Scope caveat (brief §20.9):** this is an *automated* scan. It does not
prove WCAG 2.2 AA conformance. Manual keyboard, screen-reader and
text-resizing testing is still required and is listed as open below.

## Results

| Page | a11y BEFORE | a11y AFTER | Remaining automated failures |
|---|---|---|---|
| `/products` (catalogue) | 89 | **98 → 100*** | heading-order → *fixed after final run* |
| `/products/grapheneos-pixel-10` | 89 | **100** | none |
| `/flash-service` | 88 | **97 → 100*** | link-in-text-block → *fixed after final run* |
| `/blog` | 91 | **100** | none |
| `/faq` | 90 | **100** | none |

\* The last two fixes (catalogue heading order, flash-service link) were
applied after the final measured run and are verified by the unit tests, not
re-measured. Expect 100 on the next run.

Lighthouse **SEO stayed 100** on every page throughout.

## What was fixed (with the WCAG criterion)

| ID | Issue | Fix | Criterion |
|---|---|---|---|
| A-1 | `text-muted` (#787878) failed AA on every dark surface (3.9–4.4:1) — 8 contrast failures on the product page alone | Raised the token to `#8a8a8a` (≥5.0:1 on all dark surfaces). One-token change, fixes a whole class sitewide. Pinned by `brandContrast.test.js`. | 1.4.3 Contrast (Minimum) |
| A-2 | `<meta viewport>` had `user-scalable=no, maximum-scale=1` — blocked pinch-zoom | Removed both attributes | 1.4.4 Resize text |
| A-3 | Variation option buttons did not expose selected state | `aria-pressed` on condition/colour/storage buttons | 4.1.2 Name, Role, Value |
| A-4 | Main product image alt was "…product images" (redundant) | `alt` = product name | 1.1.1 Non-text Content |
| A-5 | Product page H2 → H4 skipped a level ("Delivery Information") | Now H3 | 1.3.1 Info and Relationships |
| A-6 | Catalogue H1 followed by H3 feature titles | Promoted to H2 | 1.3.1 |
| A-7 | Links distinguishable only by colour (product-page source link, flash-service catalogue link) | Persistent underline + bold + visible focus ring | 1.4.1 Use of Color |
| A-8 | 12px muted note on a tinted card (below AA for small text) | Uses the higher-contrast tier | 1.4.3 |
| A-9 | 404 page lacked links to key destinations | Links to homepage, catalogue, flashing service, support | — |

## Verified satisfactory (no action)

- Forms: SearchBar (`role="search"`, labelled input and buttons), AddToCartButton
  (labels, `aria-label`), FlashServiceForm (every field labelled), ContactUsPage.
- Landmarks: `header[role=banner]`, `footer`, `nav[aria-label]` for breadcrumbs and
  device series, `article` on cards and posts, single H1 per page.
- Icon buttons have accessible names (mobile menu, cart, gallery, pagination).

## Open — not fixed (low severity / needs manual judgement)

| ID | Issue | Why open |
|---|---|---|
| O-1 | Nested `<main>`: `App.jsx` wraps routes in `<main role="main">` and ProductListPage / ProductDetailsPage render their own `<main>` → two main landmarks | Needs a decision on which owns the landmark; low user impact. Fix in a follow-up. |
| O-2 | Two `<nav>` in the Header without `aria-label` (desktop/mobile) | Trivial; batch with O-1. |
| O-3 | FAQ search input has no `<label>`/`aria-label` (placeholder only) | Should fix; batch with O-1/O-2. |
| O-4 | Decorative SVG icons lack `aria-hidden="true"` | Cosmetic for most AT; batch. |
| O-5 | Cart icon `<Link>` is named via its child `<svg aria-label>` | Works; fragile. Batch. |

## Manual testing still required (brief §15)

- Keyboard-only pass through: catalogue → product → select variant → add to
  cart → checkout (focus order, visible focus, no traps).
- Screen reader (NVDA/VoiceOver): variant-change announcements, cart-update
  announcements, form errors.
- Text resize to 200% and 320px viewport: no loss of content or horizontal
  scroll.
- Colour-contrast spot check in a real browser on the tinted cards (the
  automated check samples computed colours and can miss overlays).
- Touch-target sizes (≥24×24 CSS px) on the variation buttons and thumbnails.
