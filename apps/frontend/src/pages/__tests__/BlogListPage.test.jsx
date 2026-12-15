import { render, screen, waitFor } from '../../test/test-utils';
import { describe, it, expect } from 'vitest';
import BlogListPage from '../BlogListPage';
import { blogPosts, formatBlogDate } from '../../data/blogPosts';

// Titles contain regex metacharacters ("GrapheneOS?") — escape before
// building accessible-name matchers.
const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('BlogListPage', () => {
  it('renders the blog heading and intro copy', () => {
    render(<BlogListPage />);

    expect(screen.getByRole('heading', { name: /privacy insights & guides/i })).toBeInTheDocument();
  });

  it('renders a card for every registered post, linking to the article', () => {
    render(<BlogListPage />);

    expect(blogPosts.length).toBeGreaterThan(0);
    for (const post of blogPosts) {
      const card = screen.getByRole('link', { name: new RegExp(escapeRegExp(post.title), 'i') });
      expect(card).toHaveAttribute('href', `/blog/${post.slug}`);
    }
  });

  it('shows each post with its own publication date', () => {
    render(<BlogListPage />);

    // Posts are dated individually (the editorial programme uses
    // 2026-12-15; the original two use 2026-10-01). Each card must render
    // its own date in en-GB long form inside a <time datetime> element, and
    // posts sharing a date each render their own element.
    const timeElements = document.querySelectorAll('time');
    expect(timeElements.length).toBe(blogPosts.length);
    for (const post of blogPosts) {
      const el = document.querySelector(`time[datetime="${post.datePublished}"]`);
      expect(el).not.toBeNull();
      expect(el.textContent).toBe(formatBlogDate(post.datePublished));
    }
    // Distinct dates in the registry must each still be rendered.
    const distinctDates = new Set(blogPosts.map((p) => p.datePublished));
    expect(distinctDates.size).toBeGreaterThan(1);
    for (const iso of distinctDates) {
      const expectedCount = blogPosts.filter((p) => p.datePublished === iso).length;
      expect(screen.getAllByText(formatBlogDate(iso)).length).toBe(expectedCount);
    }
  });

  it('sets the listing SEO metadata', async () => {
    render(<BlogListPage />);

    await waitFor(() => {
      expect(document.title).toContain('Blog');
    });
    const description = document.querySelector('meta[name="description"]');
    expect(description?.getAttribute('content')).toBeTruthy();
  });
});
