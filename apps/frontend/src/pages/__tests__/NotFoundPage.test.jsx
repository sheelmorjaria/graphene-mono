import { render, screen, waitFor, within } from '../../test/test-utils';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import NotFoundPage from '../NotFoundPage';

vi.mock('../../hooks/useProductDetails', () => ({ default: vi.fn() }));

// Brief §4.6: a useful branded 404 with links to the homepage, catalogue,
// flashing service and support — and it must never be indexed.

const robots = () => document.head.querySelector('meta[name="robots"]')?.getAttribute('content') || null;

describe('NotFoundPage', () => {
  beforeEach(() => {
    document.head.innerHTML = '';
  });

  it('is noindex', async () => {
    render(<NotFoundPage />);
    await waitFor(() => expect(robots()).toBeTruthy());
    expect(robots()).toBe('noindex, nofollow');
  });

  it('has a helpful heading and links to the main destinations', () => {
    render(<NotFoundPage />);
    expect(screen.getByRole('heading', { level: 1, name: '404' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /page not found/i })).toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: /helpful links/i });
    const links = within(nav).getAllByRole('link').map((a) => a.getAttribute('to') || a.getAttribute('href'));
    expect(links).toEqual(expect.arrayContaining(['/', '/products', '/flash-service', '/contact-us']));
  });
});

describe('ProductDetailsPage not-found state', () => {
  it('emits noindex when the product does not exist', async () => {
    const { default: useProductDetails } = await import('../../hooks/useProductDetails');
    useProductDetails.mockReturnValue({ product: null, loading: false, error: null });

    const { default: ProductDetailsPage } = await import('../ProductDetailsPage');
    render(<ProductDetailsPage />);

    await waitFor(() => expect(screen.getByText(/product not found/i)).toBeInTheDocument());
    await waitFor(() => expect(robots()).toBeTruthy());
    expect(robots()).toBe('noindex, nofollow');
  });
});
