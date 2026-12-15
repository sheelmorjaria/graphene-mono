# Blog programme — delivery report (15 December 2026)

Branch `feature/blog-programme`, seven commits ahead of `main` (`3228abfa`).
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

## Outstanding manual actions before publication

These need the owner or a named reviewer; none block merging the branch, but
several block publishing individual articles as-is.

1. **Name real reviewers.** Every entry currently reads "Graphene Security
   editorial…". Replace with the actual reviewer per the brief (technical lead
   for device/app pieces, owner for pricing/operations, a legal or
   privacy-qualified reviewer for consumer-rights and compliance wording).
2. **`/device-verification` route does not exist.** Article 09 links to it and
   says our preparation checklist is published there; `routePolicy.js` defines
   it but `App.jsx` has no route and there is no page. Create the page (and
   confirm the process description in Article 09 matches what actually happens
   to every handset) or point the link at Article 09's own content. (`/about`
   is also defined but unused; no article links to it.)
3. **Publication dates.** All 24 are dated 2026-12-15. If the two-per-week,
   12-week schedule is to be used, set `datePublished` per week and let the
   sitemap `lastmod` follow `dateModified`. Decide before merging, because
   search engines will see all 24 at once otherwise.
4. **Original evidence still to produce** (per brief): condition-grade photo
   set (Article 20), in-house battery benchmark with raw observations
   (Article 21), banking-app test log (Article 05), setup/migration
   screenshots (Articles 13–16), anonymised pre-sale questions (Article 23),
   scored decision worksheet (Article 24).
5. **Confirm the battery policy.** If a minimum capacity standard exists,
   publish it and update Articles 20 and 24; if not, decide whether to adopt
   one before promoting those pieces.
6. **Legal review of retailer wording.** `/refunds` describes a "12-month
   manufacturer warranty" on refurbished handsets sold by Privacy Store Ltd;
   the articles deliberately say "the seller's warranty" instead. Reconcile.
7. **Stale `/faq` copy.** The store FAQ still lists "Pixel 6 Series (Pixel 6,
   6 Pro, 6a — refurbished)" as sold; the live catalogue has no Pixel 6
   products. The blog FAQ (Article 23) links to `/faq` as the canonical store
   FAQ; keep the two consistent, and decide whether `/faq` should absorb the
   buyer FAQ as the brief suggests.
8. **Pixel 7-series honesty.** Articles 19, 20 and 23 state plainly that the
   Pixel 7 / 7 Pro (support ends Oct 2027) and 7a (May 2028) are not a
   mainstream recommendation and that the project advises against buying
   near-end-of-life devices, while the catalogue still sells them. Confirm
   that stance is acceptable commercially.
9. **Prices and the £20.45 UK delivery rate** in Article 20 are snapshots from
   15 Dec 2026; re-check before republication (the FactFile says so).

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
