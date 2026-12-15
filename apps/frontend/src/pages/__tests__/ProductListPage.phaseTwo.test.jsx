import { render, screen, within, waitFor } from '../../test/test-utils';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ProductListPage from '../ProductListPage';
import { CATALOGUE_COPY } from '../../utils/catalogueData';

// Phase Two catalogue changes (brief Priorities 2 + 3): H1, intro, accurate
// benefit statements, model-specific summaries, crawlable product-name links,
// and the GEO guide below the grid. The pre-existing ProductListPage.test.jsx
// (filters, sorting, pagination, structure) remains the regression suite.

const v = (o = {}) => ({ _id: 'x', sku: 'S', condition: 'good', color: 'Obsidian', storage: '128GB', price: 300, salePrice: null, stockStatus: 'in_stock', images: [], ...o });
const pixel10 = {
  _id: 'p10', name: 'GrapheneOS Pixel 10', slug: 'grapheneos-pixel-10', baseModel: '10',
  shortDescription: 'GrapheneOS Pixel 10 with GrapheneOS Pre-installed - Privacy-Focused Android Alternative',
  priceRange: { min: 410, max: 500 }, isInStock: true, images: ['/images/products/10obsidian.jpg'],
  variations: [v({ _id: 'a', price: 410 }), v({ _id: 'b', price: 500, salePrice: 480, color: 'Frost', storage: '256GB', condition: 'excellent' })]
};
const pixel11 = {
  _id: 'p11', name: 'GrapheneOS Pixel 11', slug: 'pixel-11', baseModel: 'Pixel 11',
  shortDescription: 'Pixel 11 with GrapheneOS Pre-installed', priceRange: { min: 585, max: 785 }, isInStock: true, images: [],
  variations: [v({ _id: 'c', price: 585, color: 'Hibiscus', storage: '256GB' }), v({ _id: 'd', price: 785, storage: '512GB' })]
};
const products = [pixel11, pixel10];

vi.mock('../../hooks/useProducts', () => ({ default: vi.fn() }));
vi.mock('../../components/SortOptions', () => ({ default: () => <div data-testid="sort-options" /> }));
vi.mock('../../components/FilterSidebar', () => ({ default: () => <div data-testid="filter-sidebar" /> }));
vi.mock('../../components/Pagination', () => ({ default: () => null }));

import useProducts from '../../hooks/useProducts';

const renderPage = (list = products) => {
  useProducts.mockReturnValue({ products: list, pagination: { total: list.length, page: 1, pages: 1, limit: 100 }, loading: false, error: null, fetchProducts: vi.fn() });
  return render(<ProductListPage />);
};

describe('ProductListPage — Phase Two catalogue', () => {
  beforeEach(() => vi.clearAllMocks());

  it('uses the required H1 and the retained commercial title', async () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(CATALOGUE_COPY.h1);
    await waitFor(() => expect(document.title).toBe(`${CATALOGUE_COPY.title} - Graphene Security`));
  });

  it('emits exactly ONE meta description — its own, unique, under 160 chars', async () => {
    renderPage();
    await waitFor(() => expect(document.querySelectorAll('meta[name="description"]').length).toBeGreaterThan(0));
    const tags = [...document.querySelectorAll('meta[name="description"]')];
    expect(tags).toHaveLength(1);
    expect(tags[0]).toHaveAttribute('content', CATALOGUE_COPY.metaDescription);
    expect(CATALOGUE_COPY.metaDescription.length).toBeLessThan(160);
    expect(CATALOGUE_COPY.metaDescription).not.toMatch(/maximum security and privacy/i); // not the old site default
  });

  it('the canonical is the /products URL and the page is indexable', async () => {
    renderPage();
    await waitFor(() => expect(document.querySelector('link[rel="canonical"]')).toBeTruthy());
    expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute('href', 'https://graphene-security.com/products');
    expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(document.querySelector('meta[name="robots"]')).toBeNull();
  });

  it('shows a concise intro and the four accurate benefit statements', () => {
    renderPage();
    const intro = screen.getByTestId('catalogue-intro');
    expect(intro.textContent).toBe(CATALOGUE_COPY.intro);
    for (const b of CATALOGUE_COPY.benefits) {
      expect(screen.getByRole('heading', { name: b.title })).toBeInTheDocument();
      expect(screen.getByText(b.text)).toBeInTheDocument();
    }
    // the old generic benefit headings are gone
    expect(screen.queryByRole('heading', { name: 'Plug-and-play' })).toBeNull();
    expect(screen.queryByText(/Escape Google/i)).toBeNull();
  });

  it('each product card gets a model-specific summary, not the shared template', () => {
    renderPage();
    const cards = screen.getAllByRole('article');
    expect(cards).toHaveLength(2);
    const text = cards.map((c) => c.textContent).join(' ');
    expect(text).toContain('Pixel 10'); expect(text).toContain('Pixel 11');
    expect(text).toContain('August 2032'); expect(text).toContain('August 2033');
    // unique per model
    expect(cards[0].textContent).not.toBe(cards[1].textContent);
    expect(text).not.toMatch(/Privacy-Focused Android Alternative/g);
  });

  it('product names are crawlable links with descriptive text, keeping the existing URLs', () => {
    renderPage();
    const links = screen.getAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/products/'));
    const byText = Object.fromEntries(links.map((a) => [a.textContent.trim(), a.getAttribute('href')]));
    expect(byText['GrapheneOS Pixel 10']).toBe('/products/grapheneos-pixel-10');
    expect(byText['GrapheneOS Pixel 11']).toBe('/products/pixel-11');
    // no two product links share the generic "View Details" as their only text
    const generic = links.filter((a) => /^view details$/i.test(a.textContent.trim()));
    for (const g of generic) expect(g).toHaveAccessibleName(/pixel/i);
  });

  it('renders the GEO guide below the grid with the comparison table', () => {
    renderPage();
    const guide = screen.getByTestId('catalogue-guide');
    const grid = screen.getByRole('region', { name: /product listings/i });
    // guide comes after the grid in document order
    expect(grid.compareDocumentPosition(guide) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const table = within(guide).getByRole('table', { name: /compare grapheneos phones/i });
    expect(within(table).getAllByRole('row')).toHaveLength(3); // header + 2 models
    expect(within(table).getByText(/experimental/i)).toBeInTheDocument();
  });

  it('the page exposes CollectionPage + ItemList structured data with every product', async () => {
    renderPage();
    await waitFor(() => expect(document.querySelectorAll('script[type="application/ld+json"]').length).toBeGreaterThan(0));
    const nodes = [...document.querySelectorAll('script[type="application/ld+json"]')]
      .flatMap((s) => { try { const j = JSON.parse(s.textContent); return Array.isArray(j) ? j : [j]; } catch { return []; } });
    const collection = nodes.find((n) => n['@type'] === 'CollectionPage');
    expect(collection).toBeDefined();
    expect(collection.url).toBe('https://graphene-security.com/products');
    const list = nodes.find((n) => n['@type'] === 'ItemList');
    expect(list.itemListElement.map((i) => i.url)).toEqual(expect.arrayContaining([
      'https://graphene-security.com/products/grapheneos-pixel-10', 'https://graphene-security.com/products/pixel-11'
    ]));
    // the old WebPage-with-no-@id node is gone / replaced by CollectionPage
    expect(nodes.some((n) => n['@type'] === 'WebPage' && n.url?.endsWith('/products'))).toBe(false);
  });

  it('empty state still works and shows no guide', () => {
    renderPage([]);
    expect(screen.getByText(/no products found/i)).toBeInTheDocument();
    expect(screen.queryByTestId('catalogue-guide')).toBeNull();
  });
});
