import { describe, it, expect } from 'vitest';
import { generateBlogPostingStructuredData } from '../structuredData.js';

// Matches the fallback in structuredData.js when VITE_SITE_URL is unset.
const SITE_URL = 'https://graphene-security.com';

const post = {
  slug: 'why-choose-grapheneos',
  title: 'Why Choose GrapheneOS?',
  description: 'Privacy and security.',
  keywords: ['GrapheneOS', 'privacy'],
  datePublished: '2026-10-01',
  dateModified: '2026-10-02',
  readingTime: 9,
  author: 'Dennis Opaco',
  reviewer: 'Dennis Opaco'
};

describe('generateBlogPostingStructuredData', () => {
  it('builds a BlogPosting entity for the post URL', () => {
    const data = generateBlogPostingStructuredData(post);

    expect(data['@context']).toBe('https://schema.org');
    expect(data['@type']).toBe('BlogPosting');
    expect(data.headline).toBe('Why Choose GrapheneOS?');
    expect(data.description).toBe('Privacy and security.');
    expect(data.url).toBe(`${SITE_URL}/blog/why-choose-grapheneos`);
    expect(data.mainEntityOfPage['@id']).toBe(`${SITE_URL}/blog/why-choose-grapheneos`);
  });

  it('names the author and reviewer, publishes under the store identity, never the GrapheneOS project', () => {
    const data = generateBlogPostingStructuredData(post);

    // Reference the one canonical business node (defined in full by
    // generateOrganizationStructuredData) — no duplicate bare Organization.
    const orgId = 'https://graphene-security.com/#organization';
    // The named author/reviewer from the registry; publisher is the store.
    expect(data.author).toEqual({ '@type': 'Person', name: 'Dennis Opaco' });
    expect(data.reviewedBy).toEqual({ '@type': 'Person', name: 'Dennis Opaco' });
    expect(data.author['@id']).toBeUndefined();
    expect(data.publisher).toEqual({
      '@id': orgId,
      name: 'Graphene Security',
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: 'https://graphene-security.com/images/logo-512.png' }
    });
    expect(JSON.stringify(data)).not.toContain('grapheneos.org');
  });

  it('carries published/modified dates and joined keywords', () => {
    const data = generateBlogPostingStructuredData(post);

    expect(data.datePublished).toBe('2026-10-01');
    expect(data.dateModified).toBe('2026-10-02');
    expect(data.keywords).toBe('GrapheneOS, privacy');
  });

  it('falls back to datePublished when dateModified is absent', () => {
    const data = generateBlogPostingStructuredData({ ...post, dateModified: undefined });

    expect(data.dateModified).toBe('2026-10-01');
  });
});
