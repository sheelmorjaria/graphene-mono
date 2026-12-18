import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { render, screen } from '../../test/test-utils';
import { blogPosts, getBlogPostBySlug } from '../blogPosts.js';
import BRIEF_FIXTURE from './fixtures/blog-brief.json';
import BRIEF_25 from './fixtures/blog-brief-25.json';

// The 12-week editorial programme (Graphene_Security_24_Blog_Research_Briefs.md).
// This suite pins the brief's rules in DATA so they hold for every article:
// unique descriptive slugs, one entry per brief, valid dates, BlogPosting
// metadata, disclosure + provenance rendered, every cross-link pointing at a
// real article, and none of the claims the brief forbids.

const BRIEF_SLUGS = [
  'what-is-grapheneos',
  'best-grapheneos-phones-2027',
  'grapheneos-vs-android',
  'grapheneos-vs-iphone-privacy',
  'grapheneos-uk-banking-apps',
  'whatsapp-on-grapheneos',
  'best-privacy-phones-under-400',
  'pixel-8-vs-pixel-9-vs-pixel-10-grapheneos',
  'verify-preinstalled-grapheneos-phone',
  'grapheneos-diy-vs-professional-installation',
  'is-a-degoogled-phone-right-for-you',
  'google-maps-on-grapheneos',
  'switching-from-iphone-to-grapheneos',
  'switching-from-samsung-to-grapheneos',
  'grapheneos-user-profiles',
  'grapheneos-app-permissions',
  'secure-smartphones-small-business-uk',
  'mobile-privacy-for-business-professionals',
  'pixel-security-update-support-dates',
  'buying-refurbished-privacy-phones',
  'grapheneos-battery-life-performance',
  'mobile-phone-security-myths',
  'grapheneos-faq-for-buyers',
  'privacy-phone-buying-checklist'
];
// The two posts that existed before the programme — URLs must be kept.
const PRE_EXISTING = ['duress-pin-grapheneos', 'why-choose-grapheneos'];
// Article 25 (Pixel 11 post-quantum cryptography) came from its own brief
// after the programme; its brief-derived facts live in fixtures/blog-brief-25.json.
const STANDALONE = BRIEF_25.articles.map((a) => a.slug);

// Source of truth: the internal editorial brief,
// Graphene_Security_24_Blog_Research_Briefs.md, at the repo root. It is NOT
// versioned (root *.md is gitignored and the repo is public), so a fresh CI
// checkout never has it. The committed fixture carries the two things this
// test needs from the brief — slugs and length ranges — and wherever the brief
// does exist (local checkouts) the final describe cross-checks the fixture
// against it, so the brief stays authoritative and drift fails locally.
const TEST_DIR = dirname(fileURLToPath(import.meta.url)); // apps/frontend/src/data/__tests__
const BRIEF_PATH = join(TEST_DIR, '..', '..', '..', '..', '..', 'Graphene_Security_24_Blog_Research_Briefs.md');
const briefText = existsSync(BRIEF_PATH) ? readFileSync(BRIEF_PATH, 'utf8') : null;
// "**Proposed slug:** /blog/<slug>" and "**Length:** 1,100–1,500 words" each
// appear once per article in the same order, so the two lists zip together.
const parseBrief = (text) => {
  const slugs = [...text.matchAll(/\*\*Proposed slug:\*\* (\/blog\/[a-z0-9-]+)/g)].map((m) => m[1].replace('/blog/', ''));
  const num = (x) => Number(x.replace(/,/g, ''));
  const lengths = [...text.matchAll(/\*\*Length:\*\* ([\d,]+)\s*[–-]\s*([\d,]+) words/g)].map((m) => [num(m[1]), num(m[2])]);
  return Object.fromEntries(slugs.map((slug, i) => [slug, lengths[i]]));
};
const BRIEF_RANGES = briefText ? parseBrief(briefText) : null;
const PROPOSED_SLUGS = BRIEF_FIXTURE.articles.map((a) => a.slug);
const WORD_RANGES = Object.fromEntries(BRIEF_FIXTURE.articles.map((a) => [a.slug, [a.minWords, a.maxWords]]));
const STANDALONE_RANGES = Object.fromEntries(BRIEF_25.articles.map((a) => [a.slug, [a.minWords, a.maxWords]]));
const RULES_APPLY_TO = [...BRIEF_SLUGS, ...STANDALONE];

const renderPost = (post) => {
  const Body = post.component;
  return render(
    <article>
      <Body />
    </article>
  );
};

describe('blogPosts registry — programme integrity', () => {
  it('publishes all 24 briefs, article 25 and the 2 pre-existing posts, with unique slugs', () => {
    const slugs = blogPosts.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of [...BRIEF_SLUGS, ...STANDALONE, ...PRE_EXISTING]) expect(slugs, `missing ${s}`).toContain(s);
    expect(blogPosts.length).toBe(27);
  });

  it("every entry has BlogPosting metadata; the brief's field rules apply to the programme posts", () => {
    const descriptions = new Set();
    for (const p of blogPosts) {
      // every post, old or new
      expect(p.title, p.slug).toMatch(/^.{20,}$/);
      expect(p.description, p.slug).toMatch(/^.{60,}$/);
      descriptions.add(p.description);
      expect(p.datePublished, p.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(p.dateModified, p.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(p.dateModified >= p.datePublished, `${p.slug} modified before published`).toBe(true);
      expect(p.readingTime, p.slug).toBeGreaterThan(2);
      // Named author and reviewer on every article (owner decision, 16 Dec 2026)
      expect(p.author, `${p.slug} author`).toBe('Dennis Opaco');
      expect(p.reviewer, `${p.slug} reviewer`).toBe('Dennis Opaco');
      expect(typeof p.component, p.slug).toBe('function');
      expect(Array.isArray(p.keywords) && p.keywords.length >= 2, p.slug).toBe(true);
      // the brief's stricter description rule for the programme and article 25
      if (RULES_APPLY_TO.includes(p.slug)) expect(p.description, p.slug).toMatch(/^.{70,175}$/);
    }
    expect(descriptions.size).toBe(blogPosts.length); // no shared descriptions
  });

  it('titles follow the brief (SEO title, no duplicated brand suffix)', () => {
    for (const p of blogPosts) expect(p.title.endsWith('Graphene Security'), p.slug).toBe(false);
    // the brief's 20–70-char length rule applies to the programme; the two
    // pre-existing posts keep their published titles
    for (const p of blogPosts.filter((x) => RULES_APPLY_TO.includes(x.slug))) expect(p.title.length, p.slug).toBeLessThanOrEqual(70);
    expect(getBlogPostBySlug('what-is-grapheneos').title).toBe("What Is GrapheneOS? A Beginner's Guide to Privacy Phones");
    expect(getBlogPostBySlug('grapheneos-vs-android').title).toBe('GrapheneOS vs Android: Privacy, Security and App Compatibility');
    expect(getBlogPostBySlug('mobile-phone-security-myths').title).toBe('10 Mobile Phone Security Myths: What Really Protects Your Data?');
  });

  it('every programme post carries provenance (reviewer, versions, sources) in its registry entry', () => {
    for (const p of blogPosts.filter((x) => RULES_APPLY_TO.includes(x.slug))) {
      expect(p.reviewedBy, p.slug).toBeTruthy();
      expect(p.factsCheckedAgainst, p.slug).toBeTruthy();
      expect(Array.isArray(p.sources) && p.sources.length >= 2, `${p.slug} sources`).toBe(true);
      for (const s of p.sources) expect(s.href, `${p.slug} source href`).toMatch(/^https:\/\//);
    }
  });
});

describe('each article renders with disclosure, provenance and no forbidden claims', () => {
  // Claims the brief forbids in absolute form ("no unhackable, anonymous,
  // untraceable, guaranteed app compatibility…"). Matched case-insensitively
  // on the rendered text, allowing explicit negations ("not anonymous").
  const FORBIDDEN = [
    /\bunhackable\b/i,
    /\bcannot be hacked\b/i,
    /\b100% (secure|private|safe|anonymous)\b/i,
    /\bguaranteed (to work|app compatibility|compatibility|security|privacy)\b/i,
    /\buntraceable\b/i,
    /\bcompletely anonymous\b/i,
    /\bfully anonymous\b/i,
    /\bimpossible to (track|hack|trace|intercept)\b/i
  ];

  const programme = blogPosts.filter((p) => RULES_APPLY_TO.includes(p.slug));
  for (const post of programme) {
    const range = WORD_RANGES[post.slug] || STANDALONE_RANGES[post.slug];
    it(`${post.slug}`, () => {
      const { container } = renderPost(post);
      const text = container.textContent;
      // mandatory disclosure
      expect(screen.getByTestId('retailer-disclosure')).toHaveTextContent(/not affiliated with, endorsed by or operated by the GrapheneOS project/i);
      expect(screen.getByTestId('retailer-disclosure')).toHaveTextContent(/Privacy Store Ltd/);
      // provenance block
      const ff = screen.getByTestId('fact-file');
      expect(ff).toHaveTextContent(post.reviewedBy);
      expect(ff.querySelector('time')?.getAttribute('datetime')).toBe(post.dateModified);
      // at least one H2, an H1 is supplied by the page (not the body)
      expect(container.querySelectorAll('h2').length).toBeGreaterThanOrEqual(3);
      expect(container.querySelector('h1')).toBeNull();
      // body length within the brief's range. Measured on the rendered body:
      // the article element minus the fact-file (byline metadata) and the CTA
      // block. A file-based count undercounts (short words, table tokens) and
      // let several articles ship short; this is the reproducible measure.
      const body = container.querySelector('[data-testid="blog-post-content"]').cloneNode(true);
      body.querySelectorAll('[data-testid="fact-file"], [data-testid="blog-post-cta"]').forEach((n) => n.remove());
      const bodyWords = body.textContent.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).length;
      const [minWords, maxWords] = range;
      expect(bodyWords, `${post.slug}: ${bodyWords} words, brief asks ${minWords}–${maxWords}`).toBeGreaterThanOrEqual(minWords);
      expect(bodyWords, `${post.slug}: ${bodyWords} words, brief asks ${minWords}–${maxWords}`).toBeLessThanOrEqual(maxWords);
      // forbidden absolute claims
      for (const re of FORBIDDEN) expect(text, `${post.slug} matches ${re}`).not.toMatch(re);
      // no fabricated hands-on testing / reviews
      expect(text).not.toMatch(/we tested|in our tests|our test results|\bwe reviewed\b|customer reviews?\b/i);
      expect(text).not.toMatch(/\b\d+(\.\d)?\/5\b|\b\d+ (happy |satisfied )?customers\b/i);
      // CTA present and pointing at real pages
      const links = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href'));
      expect(links).toContain('/products');
      // every internal cross-link resolves to a real article or public page
      const internal = links.filter((h) => h && h.startsWith('/'));
      for (const href of internal) {
        const path = href.split('#')[0].split('?')[0];
        if (path.startsWith('/blog/')) {
          const slug = path.slice('/blog/'.length);
          expect(getBlogPostBySlug(slug), `${post.slug} links to missing article ${slug}`).not.toBeNull();
        } else {
          // Only pages that actually exist. /about and /device-verification
          // are defined in routePolicy.js but have no route or page yet, so a
          // link to either would 404 in production; add them here when built.
          expect(['/products', '/flash-service', '/shipping', '/refunds', '/faq', '/contact-us', '/aegis']).toContain(path);
        }
      }
    });
  }
});

describe('the brief is the source of truth, via a committed fixture', () => {
  it('lists all 24 brief slugs exactly once, and the registry has no extras', () => {
    // Guards against typos if the brief is edited later.
    expect(PROPOSED_SLUGS).toHaveLength(24);
    expect(new Set(PROPOSED_SLUGS).size).toBe(24);
    expect(BRIEF_SLUGS).toHaveLength(24);
    for (const s of PROPOSED_SLUGS) expect(BRIEF_SLUGS, s).toContain(s);
  });

  it("each article's length range comes from its brief entry", () => {
    expect(Object.keys(WORD_RANGES)).toHaveLength(24);
    for (const s of PROPOSED_SLUGS) {
      const [min, max] = WORD_RANGES[s];
      expect(min, s).toBeGreaterThan(0);
      expect(max, s).toBeGreaterThanOrEqual(min);
    }
  });

  // Only where the brief file exists (local checkouts). CI has the fixture
  // alone; if the brief is edited locally, this fails until the fixture is
  // re-extracted from it.
  it.skipIf(!briefText)('the committed fixture still matches the brief file (no drift)', () => {
    expect(BRIEF_RANGES).toEqual(WORD_RANGES);
  });
});
