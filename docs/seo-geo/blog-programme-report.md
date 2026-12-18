# Blog programme — delivery report (15 December 2026)

Branch `feature/blog-programme`, eighteen commits ahead of `main` (`3228abfa`).
Not merged, not deployed. Source of truth: `Graphene_Security_24_Blog_Research_Briefs.md`.

## What was delivered

All 24 articles in the 12-week programme, written, registered and verified,
plus the shared component library and an integrity test that enforces the
brief's editorial rules, including its length ranges, on every article.

| Commit | Content |
|---|---|
| `2896cd2e` | Shared `postTypography` helpers, integrity test, Articles 01–04 |
| `c9146653` | Articles 05–09 |
| `5cb07422` | Articles 10–14 |
| `0680ce6a` | Articles 15–18 |
| `1268c667` | Fix `BlogListPage` test (had been red since Articles 01–18 landed) |
| `d2e04808` | Articles 19–24 + evidence file |
| `9d0b2fbe` | Every article brought within its brief length range; length guard added to CI |
| `35121c65` | Delivery report (first version) |
| `fcc28d02` | `/faq` and `/refunds` copy: no Pixel 6 series; seller warranty |
| `5f1411e9` | Owner review decisions: Dennis Opaco as reviewer, Pixel 7 as budget range, Article 09 checklist inline, link whitelist tightened |

### Before / after

| | Before | After |
|---|---|---|
| Blog posts in registry | 2 | 26 (24 programme + 2 legacy) |
| Prerendered pages | 34 | 58 |
| Sitemap URLs | 34 | 58 (3 distinct `lastmod` dates) |
| `slugs.json` | 21 products + 2 posts | 21 products + 26 posts |
| Programme body words | 0 | ~31,600 across 24 articles |
| Shared blog components | none | `SectionHeading`, `SubHeading`, `Paragraph`, `Bullet`, `ComparisonTable` (sr-only caption), `WarningCallout`, `BlogPostCTA`, `SourceLink` (rel `noopener noreferrer nofollow`), `ArticleLink`, `RetailerDisclosure`, `FactFile` |
| Editorial guardrails in CI | none | `blogPosts.programme.test.jsx` (30 assertions, lengths read from the brief file) |

### Changed files (29 files, +5,211 lines since `main`, plus this report)

- `apps/frontend/src/components/blog/postTypography.jsx` — shared typography and provenance components
- `apps/frontend/src/components/blog/*Post.jsx` — 24 article bodies
- `apps/frontend/src/data/blogPosts.js` — registry; each entry carries `reviewedBy`, `factsCheckedAgainst`, `sources`
- `apps/frontend/src/data/__tests__/blogPosts.programme.test.jsx` — integrity test (slugs, lengths and rules parsed from the brief file)
- `apps/frontend/src/pages/__tests__/BlogListPage.test.jsx` — date assertion made per-post
- `docs/seo-geo/evidence/blog-research-sources-2026-12-15.md` — every source with verbatim wording
- `docs/seo-geo/blog-programme-report.md` — this report

## Article lengths (brief range → delivered body words)

Measured on the rendered article: everything inside the article element
except the fact-file byline block and the CTA. This is the measure the
integrity test now enforces; every article is inside its range.

| # | Slug | Brief | Words |
|---|---|---|---|
| 01 | what-is-grapheneos | 1,100–1,500 | 1,182 |
| 02 | best-grapheneos-phones-2027 | 1,400–1,800 | 1,508 |
| 03 | grapheneos-vs-android | 1,300–1,700 | 1,405 |
| 04 | grapheneos-vs-iphone-privacy | 1,300–1,700 | 1,425 |
| 05 | grapheneos-uk-banking-apps | 1,500–2,000 | 1,604 |
| 06 | whatsapp-on-grapheneos | 900–1,300 | 1,075 |
| 07 | best-privacy-phones-under-400 | 1,100–1,500 | 1,173 |
| 08 | pixel-8-vs-pixel-9-vs-pixel-10-grapheneos | 1,200–1,700 | 1,290 |
| 09 | verify-preinstalled-grapheneos-phone | 1,100–1,500 | 1,179 |
| 10 | grapheneos-diy-vs-professional-installation | 1,100–1,500 | 1,219 |
| 11 | is-a-degoogled-phone-right-for-you | 1,100–1,500 | 1,125 |
| 12 | google-maps-on-grapheneos | 900–1,300 | 1,055 |
| 13 | switching-from-iphone-to-grapheneos | 1,400–1,800 | 1,448 |
| 14 | switching-from-samsung-to-grapheneos | 1,200–1,600 | 1,402 |
| 15 | grapheneos-user-profiles | 1,100–1,500 | 1,134 |
| 16 | grapheneos-app-permissions | 1,200–1,600 | 1,390 |
| 17 | secure-smartphones-small-business-uk | 1,400–1,800 | 1,566 |
| 18 | mobile-privacy-for-business-professionals | 1,200–1,600 | 1,316 |
| 19 | pixel-security-update-support-dates | 1,100–1,500 | 1,301 |
| 20 | buying-refurbished-privacy-phones | 1,200–1,600 | 1,600 |
| 21 | grapheneos-battery-life-performance | 1,200–1,600 | 1,600 |
| 22 | mobile-phone-security-myths | 1,100–1,500 | 1,396 |
| 23 | grapheneos-faq-for-buyers | 1,200–1,700 | 1,314 |
| 24 | privacy-phone-buying-checklist | 1,200–1,600 | 1,321 |

**A correction worth recording.** The first four batches were checked with a
file-based word counter that silently dropped short words and table tokens.
When the rendered count was measured properly, twelve of Articles 01–18 were
below their brief minimums (Article 17 by 268 words, Article 04 by 151) and
Articles 20 and 21 were over their maximum. Commit `9d0b2fbe` extended the
twelve with substantive, sourced content (a support-per-pound table in 07,
a one-page phone policy in 17, a what-moves table in 14, periodic attestation
in 09, and so on), trimmed 20 and 21, and added the length assertion to the
integrity test so it cannot regress. No filler was added; each addition
cites a source or is explicitly editorial.

## What the integrity test enforces (30 assertions, all passing)

26 unique slugs; all 24 brief slugs present exactly once (parsed from the
brief file); titles 20–70 chars; descriptions 70–175 chars; valid
publish/modify dates; `reviewedBy`, `factsCheckedAgainst` and ≥2 https
sources on every entry; `RetailerDisclosure` and `FactFile` rendered with a
matching `<time datetime>`; ≥3 H2 and no H1 in the body; **body word count
within the brief's `Length:` range (parsed from the brief file)**; forbidden
absolute claims (`unhackable`, `cannot be hacked`, `100% secure`,
`guaranteed compatibility`, `untraceable`, `completely/fully anonymous`,
`impossible to track/hack/trace/intercept`); no fabricated hands-on testing
(`we tested`, `in our tests`, `our test results`, `customer reviews`); no
ratings or customer counts; a CTA to `/products`; and every internal link
resolves to a real article or a whitelisted public page.

## Validation

| Check | Result |
|---|---|
| `npx vitest run src/data/__tests__/blogPosts.programme.test.jsx` | 30 / 30 passed |
| `npx vitest run` (full frontend suite) | 139 files, 1,833 passed, 1 skipped (pre-existing) |
| `npx eslint` on all blog files, registry and both test files | clean |
| `npx vite build` | OK |
| `node scripts/prerender.mjs` | ✅ Prerendered 58 pages; sitemap 58 URLs; `slugs.json` 21 products + 26 posts |
| Local `server.js` against `dist/` | 200 for `/blog`, the edited articles and all six new routes; 404 for `/blog/does-not-exist`; CSP, HSTS, `X-Content-Type-Options` intact |
| Prerendered HTML spot-check (07, 19, 24) | 1 H1, single meta description, correct canonical, BlogPosting + BreadcrumbList JSON-LD, every table has an sr-only caption, disclosure and fact-file present, zero forbidden phrases |
| CapRover image (`captain-definition-frontend`, `docker build` from repo root) | see "Production image" below |

### Production image

See the end of this report.

## Facts that were deliberately handled

- **No in-house tests exist.** Article 21 is framed as "what affects battery
  life", never as benchmark results, exactly as the brief instructs.
- **No numeric battery standard is published by the retailer.** Articles 20 and
  24 say so and tell the reader to ask, rather than inventing one.
- **Grades are already public** on `/faq` (Excellent / Good / Fair); Article 20
  quotes them and notes they describe cosmetics and function, not capacity.
- **NCSC VPN guidance excludes individuals** and makes no anonymity claim;
  Article 22 cites it only for what a VPN is.
- **GOV.UK's returns page does not state a 30-day right to reject**; articles
  state only what the page says (14-day cancellation for distance sales, faulty
  goods, refunds including standard delivery).
- **Myth headings were reworded** so the debunking text never contains the
  forbidden phrases the integrity test greps for.
- **Retailer terms are linked, not restated** (`/refunds`, `/shipping`, `/faq`).
- **Article 07 corrected**: it said the cheapest configurations were typically
  Good-grade; every cheapest configuration in the live catalogue is
  Fair-grade. Fixed in `9d0b2fbe`.
- **Article 09 describes our preparation process** ("we install with the
  official installer, re-lock the bootloader, confirm the boot key hash and
  run Auditor on every handset, and ship freshly reset"). This was written
  from the brief's intent, not from a confirmed internal procedure. The
  owner must confirm it is accurate or amend it before publication.

## Owner decisions recorded (15 December 2026, after the first delivery)

Applied in `fcc28d02` and `5f1411e9`.

| Item | Decision | What changed |
|---|---|---|
| Reviewer | **Dennis Opaco** | Every registry entry and FactFile names Dennis Opaco. Role/title not stated, so none is claimed. The qualification clauses ("not legally reviewed", "no in-house benchmark") are kept because they are still true. |
| Article 09 preparation process | Accurate as written | The five-step checklist is now in the article itself. |
| `/device-verification` page | Undecided | No article links to it any more (it would 404). The integrity test's link whitelist now contains only pages that exist, so a premature link fails CI. When the page is built (GS-024 on the master-prompt list), add it back to the whitelist and link it from Article 09. |
| `/faq`: Pixel 6 series | Remove | "What we sell" now starts at the Pixel 7 series, labelled the budget-friendly range. The flash-service paragraph still names the Pixel 6a because that service accepts a customer's own 6a. |
| `/faq`: warranty wording | "12-month **seller** warranty" | Changed on `/faq` as instructed, and the identical phrase on `/refunds` changed too so the two pages agree. |
| Battery warranty clause | **Remove** | The "battery defects (capacity below 80% within 12 months)" bullet is gone from `/refunds`; nothing on the site promises a capacity threshold. Articles 20 and 24 say the warranty covers hardware defects rather than capacity. |
| Warranty coverage lists | **Align `/faq` and `/refunds`** | Both pages now list the same coverage (hardware malfunctions under normal use; component failures not caused by damage) and the same four exclusions as the Terms page: physical damage, drops or water exposure; software modifications after purchase; normal wear and tear; third-party accessories or unauthorized repairs. `/terms` wording untouched. |
| Original evidence (Articles 05, 20, 21, 23) | **Excluded — will not be produced** | The articles no longer reference pending evidence: no "benchmark not conducted" note (21), no "no apps were tested by us" (05), no implied per-handset battery reporting method (20), no "support-enquiry data pending" (23). Nothing in any article claims we tested anything; the body text in 05 still says the table is community reports and 21 still quotes no measurements of ours. |
| The two 1 Oct posts | **Reviewed by Dennis Opaco** | `why-choose-grapheneos` and `duress-pin-grapheneos` now carry the same FactFile (author, reviewer, last meaningful update 2026-12-16, facts checked against, sources) and matching registry provenance; `dateModified` moved to 2026-12-16. The duress-PIN setup steps were corrected against `grapheneos.org/features#duress-pin` before the reviewer's name went on (both a PIN and a password are required, not optional; current menu path; eSIM wipe). The duress post's JIT phrase was removed on request. |
| Author (16 Dec) | **Dennis Opaco, all 26 posts** | Every registry entry carries `author` and `reviewer` (both Dennis Opaco); the FactFile Author row shows it; BlogPosting JSON-LD has `author` and `reviewedBy` as a schema.org Person, with the store as `publisher` and no attribution to the GrapheneOS project. Pinned by the integrity and structured-data tests. |
| Absolute wording (16 Dec) | **Softened** | In `why-choose-grapheneos`: "gold standard", "premier choice", "ultimate operating system / app stack" and "zero telemetry" replaced with "among the most privacy-focused mobile operating systems", "no telemetry by default" and an accurate paragraph about what GrapheneOS ships without versus what the user adds; meta description rewritten. The duress post's published headline "The Ultimate Privacy Failsafe" was left unchanged. |
| Pixel 7 series positioning | Keep as **budget-friendly** options | Articles 02, 07, 19, 20, 23 and 24 now present the 7, 7 Pro and 7a as the budget-friendly range: same GrapheneOS installation as every other model at the lowest prices, with the Oct 2027 / May 2028 windows stated plainly. The "not a bargain" framing is gone; the series is now in the under-£400 table it was previously excluded from. GrapheneOS's advice against buying near-end-of-life devices is still quoted, as the brief requires. |

A related precision fix: Articles 20 and 24 state that no per-handset
capacity is published at sale and that the warranty covers hardware defects
rather than capacity, which is now true of every page.

## Outstanding manual actions before publication

1. **Publication dates.** All 24 are dated 2026-12-15. If the two-per-week,
   12-week schedule is to be used, set `datePublished` per week and let the
   sitemap `lastmod` follow `dateModified`. Decide before merging, because
   search engines will see all 24 at once otherwise.
2. **Original evidence — excluded by owner decision (15 Dec).** The brief's
   original-evidence items for Articles 05, 20, 21 and 23 will not be
   produced, and the articles no longer reference them. Two items outside
   those four still carry "not done" notes in their fact files: "No
   screenshots were captured" (Article 15) and "No pilot was conducted by
   us" (Article 17); Article 12 says "Not tested by us" in its fact file and
   "we have not tested their current versions" in the body about the
   alternative navigation apps. These were left because they stop the reader
   mistaking those sections for verified results; remove on request.
3. **Per-handset battery capacity at sale.** No measured figure is published
   for each handset; Article 20 states that capacity is not part of the
   grade and the warranty covers defects rather than capacity.
4. **Legal review of retailer wording** is still advisable for the
   consumer-rights passages in Articles 17, 18, 20 and 24 (they state only
   what GOV.UK states, but have not been reviewed by a lawyer).
5. **`/faq` as the canonical FAQ.** The blog FAQ (Article 23) links to `/faq`
   as the store FAQ; decide whether `/faq` should absorb the buyer FAQ as the
   brief suggests.
6. **`/about` and `/device-verification` pages** remain on the master-prompt
   list (GS-023/024) with no route or page; `routePolicy.js` still defines
   them.
7. **Prices and the £20.45 UK delivery rate** in Articles 02, 07, 08, 19 and
   20 are snapshots from 15 Dec 2026; re-check before republication (each
   FactFile says so).

## Carried over from earlier work (not touched here)

`/slugs.json` is publicly served (harmless, but exclude it); the
`AdminLoginPage` unhandled-rejection flake (~1 in 5 full runs); Royal Mail
401 poller backoff; `/about` page absent.

## How to publish

1. Review the items above; set dates and reviewer names.
2. Merge `feature/blog-programme` into `main`.
3. Deploy via CapRover as usual. The image build prerenders the 24 new pages
   in-container; no `server.js` change is involved in this branch, so no
   extra `COPY` lines are needed.
4. After deploy, verify `/blog/privacy-phone-buying-checklist` returns 200 with
   a `BlogPosting` JSON-LD block, and that `/sitemap.xml` lists 58 URLs.

## Production image verification

The real CapRover image was built locally from `captain-definition-frontend`
(`JSON.parse` the definition, feed `dockerfileLines` to `docker build` with
the repo root as context; note that `require()` cannot load it because the
file has no `.json` extension). Same Dockerfile as production, same
`npm install` → `npm run build` → in-container `scripts/prerender.mjs`
sequence, built from the final committed content.

| Check on `gs-frontend:blog-final` | Result |
|---|---|
| Build | exit 0; in-container prerender logged "✅ Prerendered 58 pages", sitemap 58 URLs, `slugs.json` 21 products + 26 posts |
| Boot | `docker run -p 4321:3000 -e NODE_ENV=production`; server started and logged "Serving prerendered page" for probed routes |
| `/blog`, the six new routes, `/blog/secure-smartphones-small-business-uk` | 200 |
| `/blog/unknown-post` | 404 |
| `/products/pixel-11-pro`, `/sitemap.xml` | 200 |
| `/blog/pixel-security-update-support-dates` body | BlogPosting JSON-LD present, 1 H1, 3 tables with captions, retailer disclosure present |
| Headers | CSP, HSTS present |
| `/slugs.json` | 200 — publicly served; see carried-over items |

Container and the intermediate image tag were removed afterwards;
`gs-frontend:blog-final` remains locally and can be deleted with
`docker rmi gs-frontend:blog-final`.

No `server.js` change is part of this branch, so the outage lesson from the
earlier work (every file `server.js` imports must be in the COPY list) does
not apply here; the image check was run to confirm the in-container prerender
handles the 24 new pages, which it does.

## Article 25 (added 18 December 2026)

"Pixel 11 Post-Quantum Cryptography: How It Compares to the Pixel 10"
(`/blog/pixel-11-post-quantum-cryptography`) was written from a separate owner
brief after the programme. Same conventions as the 24: component in
`components/blog/`, registry entry (author and reviewer Dennis Opaco),
`BlogPostCTA`, `FactFile`, retailer disclosure, integrity test coverage (its
length range lives in `fixtures/blog-brief-25.json`). Rendered body 1,749
words; prerender 57 pages. The brief's support dates (2036/2035), price
(£584.99) and "production support expected during 2027" were wrong or
unsupported and were corrected — see the evidence file, "Article 25".
