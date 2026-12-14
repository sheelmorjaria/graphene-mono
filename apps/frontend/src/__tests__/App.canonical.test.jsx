import { render, waitFor } from '../test/test-utils';
import { describe, it, expect, vi } from 'vitest';
import { Helmet } from 'react-helmet-async';
import { AppRoutes } from '../App';

// The App-level SEOWrapper and a page-level SEOWrapper both run on indexable
// pages. That must yield exactly ONE canonical, ONE title and ONE description
// per page — two canonicals is the duplicate-canonical problem GSC flags.

vi.mock('../components/Header', () => ({ default: () => <div>h</div> }));
vi.mock('../components/Footer', () => ({ default: () => <div>f</div> }));
vi.mock('../pages/ProductListPage', () => ({
  default: () => (
    <Helmet>
      <title>Buy GrapheneOS Phones & De-Googled Pixels UK - Graphene Security</title>
      <meta name="description" content="Page-level description" />
      <link rel="canonical" href="https://graphene-security.com/products" />
    </Helmet>
  )
}));

describe('single canonical / title / description per page', () => {
  it('page-level values win and nothing is duplicated', async () => {
    render(<AppRoutes />, { initialEntries: ['/products'] });
    await waitFor(() =>
      expect(document.title).toBe('Buy GrapheneOS Phones & De-Googled Pixels UK - Graphene Security')
    );
    // Helmet commits in a passive effect — wait for the page-level tags
    await waitFor(() => expect(document.querySelectorAll('link[rel="canonical"]').length).toBeGreaterThan(0));
    const canon = [...document.querySelectorAll('link[rel="canonical"]')];
    expect(canon).toHaveLength(1);
    expect(canon[0]).toHaveAttribute('href', 'https://graphene-security.com/products');
    const descriptions = [...document.querySelectorAll('meta[name="description"]')];
    expect(descriptions).toHaveLength(1);
    expect(descriptions[0]).toHaveAttribute('content', 'Page-level description');
    // Indexable page: no robots directive
    expect(document.querySelector('meta[name="robots"]')).toBeNull();
  });
});
