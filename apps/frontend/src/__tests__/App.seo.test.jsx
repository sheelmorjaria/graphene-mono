import { render, waitFor } from '../test/test-utils';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AppRoutes } from '../App';

// The App-level SEOWrapper (inside AppRoutes, which the shared render()
// wraps with providers + MemoryRouter + HelmetProvider) wraps EVERY route. Before
// 2026-12-14 it emitted an indexable default title and a self-canonical on
// /cart, /checkout, /login, /admin/login and /search (audit F-11).
// Non-indexable routes must carry noindex; indexable ones get their
// route-specific fallback title.

vi.mock('../components/Header', () => ({ default: () => <div>header</div> }));
vi.mock('../components/Footer', () => ({ default: () => <div>footer</div> }));
vi.mock('../pages/CartPage', () => ({ default: () => <div data-testid="cart-page">Cart Page</div> }));
vi.mock('../pages/LoginPage', () => ({ default: () => <div data-testid="login-page">Login Page</div> }));
vi.mock('../pages/SearchResultsPage', () => ({ default: () => <div data-testid="search-page">Search Page</div> }));
vi.mock('../pages/AdminLoginPage', () => ({ default: () => <div data-testid="admin-login">Admin Login</div> }));
vi.mock('../pages/FAQPage', () => ({ default: () => <div data-testid="faq-page">FAQ Page</div> }));

const robots = () => document.head.querySelector('meta[name="robots"]')?.getAttribute('content') || null;

const renderAt = (path) => render(<AppRoutes />, { initialEntries: [path] });

describe('App-level indexing policy', () => {
  beforeEach(() => {
    document.head.innerHTML = '';
  });

  it.each([
    ['/cart'],
    ['/login'],
    ['/search?q=pixel'],
    ['/admin/login']
  ])('%s carries noindex, nofollow', async (path) => {
    renderAt(path);
    await waitFor(() => expect(robots()).toBeTruthy());
    expect(robots()).toBe('noindex, nofollow');
  });

  it('an indexable route has no noindex and gets the route fallback title', async () => {
    renderAt('/faq');
    await waitFor(() => expect(document.title).toBeTruthy());
    expect(robots()).toBeNull();
    // The mocked FAQPage sets no title itself, so the App fallback applies
    expect(document.title).toBe('GrapheneOS Phones FAQ - Apps, Security & Delivery - Graphene Security');
  });

  it('a non-indexable route does not get a marketing title', async () => {
    renderAt('/cart');
    await waitFor(() => expect(robots()).toBe('noindex, nofollow'));
    expect(document.title).not.toMatch(/Buy GrapheneOS/);
  });
});
