# Performance Baseline — Lab Data (BEFORE)

- **Date:** 2026-12-14, ~18:45 UTC
- **Tool:** Lighthouse 13.8.0, Chrome for Testing 143.0.7499.4 (headless), local run
- **Conditions:** mobile form factor, simulated throttling (Lighthouse default 4x CPU / slow 4G), single run per page
- **Site state:** production at commit `59d0e92f`, including the 4 Pixel 11 products with 1.9 MB placeholder images

> These are **laboratory** numbers, not real-user CrUX field data (no field data was available). PSI API quota was exhausted, so a local Lighthouse run was used; same engine, repeatable conditions for before/after.

| Page | Perf | SEO | A11y | Best practices | LCP (ms) | CLS | TBT (ms) | Transfer (KB) |
|---|---|---|---|---|---|---|---|---|
| `/products` | 92 | 100 | 89 | 100 | 2905 | 0.000 | 21 | 2211 |
| `/products/grapheneos-pixel-10` | 93 | 100 | 89 | 100 | 2646 | 0.078 | 0 | 359 |
| `/flash-service` | 96 | 100 | 88 | 100 | 2266 | 0.000 | 10 | 296 |
| `/blog` | 96 | 100 | 91 | 100 | 2281 | 0.000 | 34 | 294 |
| `/faq` | 96 | 100 | 90 | 100 | 2278 | 0.000 | 2 | 299 |

## Key culprits identified

- `/products`: **`/images/placeholder.png` is 1.9 MB (1024×1536 PNG)** and is referenced 49× by the four Pixel 11 products — 85% of the page weight; LCP 2.9 s exceeds the 2.5 s CWV threshold.
- `/products/pixel-10`: main product image has `loading="lazy"` and no dimensions (LCP candidate is lazy-loaded); CLS 0.078.
- Single JS bundle 909 KB raw (~180 KB gz main + 62 KB react-vendor); ~88% unused on product pages. Route-level splitting (admin, Aegis installer/WebUSB, PayPal) is the main lever.
- `font-display` audit fails on every page.
- `vite-plugin-compression` emits `.gz` files but `server.js` never serves them (no compression from the frontend server).

## Targets

- LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 (CWV, 75th percentile — lab proxy here).
- Lighthouse SEO ≥ 95: **already met (100)**. Perf ≥ 90: **already met**, catalogue LCP is the exception to fix.

---

# AFTER — controlled A/B (same tool, same local server, same API data)

**Date:** 2026-12-14 · **Base:** `59d0e92f` · **Head:** tip of `feature/seo-geo-optimisation`
**Method:** both commits built and prerendered from their own source in
separate worktrees, each served by the same `server.js` on localhost
(**uncompressed** — production adds gzip via CapRover nginx, so absolute
numbers here are not comparable to the production baseline above; the
base/head *delta* is what matters). Mobile, simulated throttling, best of 2.

| Page | Metric | BASE | HEAD | Δ |
|---|---|---|---|---|
| `/products` | **Transfer** | **3294 KB** | **1449 KB** | **−56%** |
| `/products` | LCP | 11341 ms | 9168 ms | −2173 ms |
| `/products/grapheneos-pixel-10` | Transfer | 1332 KB | 1379 KB | +3.5% (ProductGroup JSON-LD, ~30 KB raw / ~5 KB gz) |
| `/faq` | Transfer / LCP | 1285 KB / 7803 ms | 1302 KB / 7804 ms | unchanged |

**What moved and why**
- Catalogue weight halved: the 1.9 MB `placeholder.png` × 49 references from
  the Pixel 11 products is now a ~10 KB image.
- Product-page LCP in this A/B is dominated by the uncompressed 917 KB JS
  bundle on localhost, not by the image changes; the LCP-image fix (eager +
  `fetchpriority=high` + dimensions) shows up in the element's discovery
  (`lcp-discovery-insight` 0 → 1) and should improve real-production LCP.
- Accessibility on the same build: see `accessibility-report.md`
  (catalogue 89 → 98, product page 89 → 100, FAQ 90 → 100).

**Still to do (performance):** `server.js` does not serve the `.gz` files
that `vite-plugin-compression` already generates (production relies on
CapRover nginx for compression); route-level code splitting of the 917 KB
bundle (admin, Aegis installer/WebUSB, PayPal); `font-display`.
