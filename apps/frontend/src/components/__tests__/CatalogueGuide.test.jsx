import { render, screen, within } from '../../test/test-utils';
import { describe, it, expect } from 'vitest';
import CatalogueGuide from '../CatalogueGuide';

// GEO content below the catalogue (brief Priority 3). Everything numeric is
// generated from the products passed in — prices, support dates,
// availability — so the copy can never contradict the cards above it.

const v = (o = {}) => ({ sku: 'S', condition: 'good', color: 'Obsidian', storage: '128GB', price: 300, salePrice: null, stockStatus: 'in_stock', ...o });
const products = [
  { _id: 'p11', name: 'GrapheneOS Pixel 11', slug: 'pixel-11', baseModel: 'Pixel 11', shortDescription: 'Pixel 11', variations: [v({ price: 585, color: 'Hibiscus', storage: '256GB' }), v({ price: 785, storage: '512GB' })] },
  { _id: 'p10', name: 'GrapheneOS Pixel 10', slug: 'grapheneos-pixel-10', baseModel: '10', shortDescription: 'Pixel 10', variations: [v({ price: 410 }), v({ price: 500, salePrice: 480, color: 'Frost', storage: '256GB', condition: 'excellent' })] },
  { _id: 'p7', name: 'GrapheneOS Pixel 7', slug: 'grapheneos-pixel-7', baseModel: '7', shortDescription: 'Pixel 7', variations: [v({ price: 230 }), v({ price: 295, stockStatus: 'out_of_stock' })] },
  { _id: 'sx', name: 'GrapheneOS Pixel 9 Pro Fold', slug: 'grapheneos-pixel-9-pro-fold', baseModel: '9 Pro Fold', shortDescription: '9 Pro Fold', variations: [v({ price: 550, stockStatus: 'out_of_stock', storage: '256GB' })] }
];

const renderGuide = (props = {}) =>
  render(<CatalogueGuide products={products} {...props} />);

describe('CatalogueGuide', () => {
  it('renders a comparison table with one row per model and the required columns', () => {
    renderGuide();
    const table = screen.getByRole('table', { name: /compare grapheneos phones/i });
    const headers = within(table).getAllByRole('columnheader').map((h) => h.textContent.trim());
    for (const h of ['Model', 'Price', 'Storage', 'Colours', 'Grades', 'Security updates until', 'GrapheneOS status']) {
    // No availability column (owner request, 16 Dec 2026): sold-out models
    // say so in the price cell instead.
    expect(headers).not.toContain('Availability');
      expect(headers, `column "${h}"`).toContain(h);
    }
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(4);
    // newest first
    expect(within(rows[0]).getByRole('link', { name: /Pixel 11/ })).toHaveAttribute('href', '/products/pixel-11');
    // prices come from buyable variants
    expect(rows[1]).toHaveTextContent('£410'); expect(rows[1]).toHaveTextContent('£480');
    // sold-out row (9 Pro Fold, third) is honest
    const soldOutRow = rows.find((r) => r.textContent.includes('9 Pro Fold'));
    expect(soldOutRow).toHaveTextContent(/sold out/i);
    expect(soldOutRow).not.toHaveTextContent(/from £/);
  });

  it('marks experimental models in the table and links the label to the official source', () => {
    renderGuide();
    expect(screen.getByRole('link', { name: /experimental/i })).toHaveAttribute('href', expect.stringContaining('grapheneos.org'));
    expect(screen.getAllByText(/experimental/i).length).toBeGreaterThan(0);
  });

  it('has a buying guide with budget and premium recommendations derived from price', () => {
    renderGuide();
    const budget = screen.getByRole('heading', { level: 4, name: /budget/i }).closest('section');
    const premium = screen.getByRole('heading', { level: 4, name: /premium/i }).closest('section');
    expect(budget.textContent).toMatch(/Pixel 7/);
    expect(premium.textContent).toMatch(/Pixel 11/);
    // sold-out models are not recommended as a choice
    expect(budget.textContent).not.toMatch(/9 Pro Fold/);
    expect(premium.textContent).not.toMatch(/9 Pro Fold/);
  });

  it('explains manufacturer security support accurately and does not over-promise', () => {
    renderGuide();
    const h = screen.getByRole('heading', { name: /security (updates|support)/i });
    const text = h.parentElement.textContent;
    expect(text).toMatch(/minimum guaranteed/i);
    expect(text).toMatch(/manufacturer|Google/i);
    expect(text).not.toMatch(/GrapheneOS (support|updates) (end|until)/i);
    expect(text).toMatch(/grapheneos\.org/);
  });

  it('names the model with the latest support end as the longest window, whatever the catalogue order', () => {
    // Pixel 10a and Pixel 11 both launched in 2026; the 10a ends March 2033,
    // the 11 August 2033. Listed 10a first — the live order on 18 Dec 2026 —
    // the sentence must still pick the Pixel 11 (owner request).
    const with10a = [
      { _id: 'p10a', name: 'GrapheneOS Pixel 10a', slug: 'grapheneos-pixel-10a', baseModel: '10a', shortDescription: 'Pixel 10a', variations: [v({ price: 340 })] },
      ...products
    ];
    render(<CatalogueGuide products={with10a} />);
    const h = screen.getByRole('heading', { name: /security (updates|support)/i });
    expect(h.parentElement.textContent).toMatch(/the longest remaining window is Pixel 11 \(August 2033\)/);
    expect(h.parentElement.textContent).not.toMatch(/Pixel 10a \(March 2033\)/);
  });

  it('has purchasing FAQs and an independent-retailer disclosure', () => {
    renderGuide();
    expect(screen.getByRole('heading', { name: /frequently asked|questions/i })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 3 }).length).toBeGreaterThanOrEqual(5);
    expect(screen.getByText(/not affiliated with, endorsed by or operated by the GrapheneOS project/i)).toBeInTheDocument();
    expect(screen.getByText(/Privacy Store Ltd/)).toBeInTheDocument();
  });

  it('links to the flashing service, official docs, warranty/returns and articles with crawlable anchors', () => {
    renderGuide();
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/flash-service');
    expect(hrefs).toContain('/refunds');
    expect(hrefs.some((h) => h.startsWith('https://grapheneos.org/'))).toBe(true);
    expect(hrefs.some((h) => h.startsWith('/blog/'))).toBe(true);
    // every product link keeps its existing URL
    expect(hrefs).toContain('/products/grapheneos-pixel-10');
  });

  it('never fabricates reviews, ratings, customer counts or guarantees', () => {
    const { container } = renderGuide();
    const text = container.textContent;
    for (const banned of [/\b\d+ (reviews|customers|happy customers)\b/i, /\b rated \d/i, /\d\.?\d? ?\/ ?5\b/, /guarantee[ds]? (privacy|security|anonymity)/i, /100%/]) {
      expect(text, `contains ${banned}`).not.toMatch(banned);
    }
  });

  it('is empty-safe with no products', () => {
    render(<CatalogueGuide products={[]} />);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByRole('heading', { name: /buying guide/i })).toBeInTheDocument();
  });
});
