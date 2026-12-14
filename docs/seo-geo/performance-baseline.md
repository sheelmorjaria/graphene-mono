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
