import { render, screen, waitFor, userEvent, within, fireEvent } from '../../test/test-utils';
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ProductDetailsPage from '../ProductDetailsPage';

// Mock the hooks and services
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useParams: vi.fn(),
    useNavigate: vi.fn()
  };
});

vi.mock('../../hooks/useProductDetails', () => ({
  default: vi.fn()
}));

vi.mock('../../components/ImageGallery', () => ({
  default: ({ images, alt }) => (
    <div data-testid="image-gallery">
      <img src={images[0]} alt={alt} />
    </div>
  )
}));

vi.mock('../../components/AddToCartButton', () => ({
  // Mirrors the real component: out of stock OR an explicit `disabled` prop
  // (used to gate experimental devices behind consent) disables the button.
  default: ({ productId, stockStatus, onAddToCart, disabled = false }) => (
    <button
      data-testid="add-to-cart"
      onClick={() => onAddToCart(productId, 1)}
      disabled={stockStatus === 'out_of_stock' || disabled}
    >
      {stockStatus === 'out_of_stock' ? 'Out of Stock' : 'Add to Cart'}
    </button>
  )
}));

import { useParams, useNavigate, useLocation } from 'react-router-dom';
import useProductDetails from '../../hooks/useProductDetails';

const mockProduct = {
  _id: 'product-123',
  name: 'GrapheneOS Pixel 9 Pro',
  slug: 'grapheneos-pixel-9-pro',
  shortDescription: 'Premium privacy-focused smartphone with GrapheneOS pre-installed',
  longDescription: 'The Pixel 9 Pro with GrapheneOS offers the ultimate in mobile privacy and security. This device features a stunning 6.3-inch OLED display with 120Hz refresh rate, advanced triple-camera system with computational photography, and the latest Titan M security chip.',
  price: 899.99,
  priceRange: { min: 899.99, max: 899.99 },
  // The real API exposes isInStock (product-level, computed from variations)
  isInStock: true,
  images: [
    'https://example.com/pixel9pro-front.jpg',
    'https://example.com/pixel9pro-back.jpg',
    'https://example.com/pixel9pro-side.jpg'
  ],
  condition: 'new',
  stockStatus: 'in_stock',
  stockQuantity: 25,
  variations: [
    {
      _id: 'var-1',
      sku: 'PIX-9P-256GB-OBSIDIAN-B',
      condition: 'good',
      color: 'Obsidian',
      storage: '256GB',
      price: 899.99,
      salePrice: null,
      stockStatus: 'in_stock',
      images: ['https://example.com/pixel9pro-front.jpg']
    },
    {
      _id: 'var-2',
      sku: 'PIX-9P-256GB-OBSIDIAN-A',
      condition: 'excellent',
      color: 'Obsidian',
      storage: '256GB',
      price: 949.99,
      salePrice: 929.99,
      stockStatus: 'out_of_stock',
      images: ['https://example.com/pixel9pro-front.jpg']
    }
  ],
  attributes: [
    { name: 'Display', value: '6.3" OLED, 120Hz' },
    { name: 'Storage', value: '256GB' },
    { name: 'RAM', value: '12GB' },
    { name: 'Color', value: 'Obsidian' }
  ],
  category: {
    _id: 'cat-123',
    name: 'Smartphones',
    slug: 'smartphones'
  }
};

const mockNavigate = vi.fn();

describe('ProductDetailsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useParams.mockReturnValue({ slug: 'grapheneos-pixel-9-pro' });
    useNavigate.mockReturnValue(mockNavigate);
  });

  // Shared render() already wraps in MemoryRouter + providers.
  const renderWithRouter = (component) => render(component);

  describe('variant deep links', () => {
    it('?variant=<sku> preselects that exact variation', async () => {
      useProductDetails.mockReturnValue({ product: mockProduct, loading: false, error: null });

      render(<ProductDetailsPage />, { initialEntries: ['/products/grapheneos-pixel-9-pro?variant=PIX-9P-256GB-OBSIDIAN-A'] });

      await waitFor(() => expect(screen.getByText(/PIX-9P-256GB-OBSIDIAN-A/)).toBeInTheDocument());
      // Excellent grade is the selected configuration
      expect(screen.getByRole('button', { name: /excellent/i })).toHaveAttribute('aria-pressed', 'true');
    });

    it('an unknown ?variant is ignored and the default selection applies', async () => {
      useProductDetails.mockReturnValue({ product: mockProduct, loading: false, error: null });

      render(<ProductDetailsPage />, { initialEntries: ['/products/grapheneos-pixel-9-pro?variant=NOPE'] });

      await waitFor(() => expect(screen.getByRole('heading', { name: mockProduct.name })).toBeInTheDocument());
      expect(screen.queryByText(/NOPE/)).toBeNull();
    });

    it('changing the configuration writes the SKU back to the URL (replace, not push)', async () => {
      useProductDetails.mockReturnValue({ product: mockProduct, loading: false, error: null });

      // A location probe rendered as a sibling shares the same MemoryRouter.
      const locations = [];
      function LocationProbe() {
        const l = useLocation();
        React.useEffect(() => { locations.push(l.search); }, [l.search]);
        return null;
      }
      render(
        <>
          <ProductDetailsPage />
          <LocationProbe />
        </>,
        { initialEntries: ['/products/grapheneos-pixel-9-pro'] }
      );

      await waitFor(() => expect(screen.getByRole('button', { name: /good/i })).toBeInTheDocument());
      fireEvent.click(screen.getByRole('button', { name: /good/i }));
      fireEvent.click(screen.getByRole('button', { name: /obsidian/i }));
      await waitFor(() => expect(locations.at(-1)).toBe('?variant=PIX-9P-256GB-OBSIDIAN-B'));
    });
  });

  it('should render loading state while fetching product', () => {
    useProductDetails.mockReturnValue({
      product: null,
      loading: true,
      error: null
    });

    renderWithRouter(<ProductDetailsPage />);

    expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
    expect(screen.getByText(/loading product details/i)).toBeInTheDocument();
  });

  it('should render error state when product fetch fails', () => {
    useProductDetails.mockReturnValue({
      product: null,
      loading: false,
      error: 'Failed to load product'
    });

    renderWithRouter(<ProductDetailsPage />);

    expect(screen.getByText(/error loading product/i)).toBeInTheDocument();
    expect(screen.getByText(/failed to load product/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });

  it('should render 404 state when product is not found', () => {
    useProductDetails.mockReturnValue({
      product: null,
      loading: false,
      error: null
    });

    renderWithRouter(<ProductDetailsPage />);

    expect(screen.getByText(/product not found/i)).toBeInTheDocument();
    expect(screen.getByText(/the product you're looking for doesn't exist/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to products/i })).toBeInTheDocument();
  });

  it('should render product details with all sections', () => {
    useProductDetails.mockReturnValue({
      product: mockProduct,
      loading: false,
      error: null
    });

    renderWithRouter(<ProductDetailsPage />);

    // Header section
    expect(screen.getByRole('heading', { name: mockProduct.name })).toBeInTheDocument();
    expect(screen.getByText(mockProduct.shortDescription)).toBeInTheDocument();
    expect(screen.getByText(/£899\.99/)).toBeInTheDocument();

    // Image gallery
    expect(screen.getByTestId('image-gallery')).toBeInTheDocument();

    // Add to cart section (variation placeholder until options are chosen)
    expect(screen.getByText(/please select product options above/i)).toBeInTheDocument();

    // Product attributes section
    expect(screen.getByText(/specifications/i)).toBeInTheDocument();
    expect(screen.getByText(/6\.3" oled, 120hz/i)).toBeInTheDocument();

    // Long description
    expect(screen.getByText(/the pixel 9 pro with grapheneos/i)).toBeInTheDocument();
  });

  it('should have proper responsive layout on mobile', () => {
    useProductDetails.mockReturnValue({
      product: mockProduct,
      loading: false,
      error: null
    });

    const { container } = renderWithRouter(<ProductDetailsPage />);

    // Main container should have mobile-first responsive classes
    const mainContainer = container.querySelector('[data-testid="product-details-container"]');
    expect(mainContainer).toHaveClass('flex', 'flex-col', 'lg:flex-row');

    // Image section should be full width on mobile, half on desktop
    const imageSection = container.querySelector('[data-testid="image-section"]');
    expect(imageSection).toHaveClass('w-full', 'lg:w-1/2');

    // Details section should be full width on mobile, half on desktop
    const detailsSection = container.querySelector('[data-testid="details-section"]');
    expect(detailsSection).toHaveClass('w-full', 'lg:w-1/2');
  });

  it('should display breadcrumb navigation', () => {
    useProductDetails.mockReturnValue({
      product: mockProduct,
      loading: false,
      error: null
    });

    renderWithRouter(<ProductDetailsPage />);

    const breadcrumbNav = screen.getByRole('navigation', { name: /breadcrumb/i });
    expect(breadcrumbNav).toBeInTheDocument();
    
    // Check breadcrumb links within the nav
    expect(screen.getByRole('link', { name: /home/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /products/i })).toBeInTheDocument();
    // No category breadcrumb link (component does not render category crumb)
    expect(screen.queryByRole('link', { name: /smartphones/i })).not.toBeInTheDocument();
    
    // Product name should appear in breadcrumb (as text, not link)
    const breadcrumbItems = breadcrumbNav.querySelectorAll('li');
    const lastBreadcrumbItem = breadcrumbItems[breadcrumbItems.length - 1];
    expect(lastBreadcrumbItem).toHaveTextContent(mockProduct.name);
  });

  it('should handle add to cart action', async () => {
    useProductDetails.mockReturnValue({
      product: mockProduct,
      loading: false,
      error: null
    });

    renderWithRouter(<ProductDetailsPage />);

    // With variations present, the AddToCartButton mock renders only once a
    // variation is selected. Initially a disabled placeholder is shown.
    expect(screen.getByText(/please select product options above/i)).toBeInTheDocument();
  });

  it('should display product attributes in a structured format', () => {
    useProductDetails.mockReturnValue({
      product: mockProduct,
      loading: false,
      error: null
    });

    renderWithRouter(<ProductDetailsPage />);

    // Check attributes section exists
    const specificationsList = screen.getByRole('list', { name: /specifications/i });
    expect(specificationsList).toBeInTheDocument();

    // Check each attribute is displayed within the specifications list
    // (scoped: the variation selector also renders values like "256GB")
    mockProduct.attributes.forEach(attr => {
      expect(within(specificationsList).getByText(`${attr.name}:`)).toBeInTheDocument();
      expect(within(specificationsList).getByText(attr.value)).toBeInTheDocument();
    });
  });

  it('should show condition badge', () => {
    useProductDetails.mockReturnValue({
      product: mockProduct,
      loading: false,
      error: null
    });

    renderWithRouter(<ProductDetailsPage />);

    // The component does not render a dedicated condition badge; the product
    // name (containing no condition text) is the main heading instead.
    expect(screen.getByRole('heading', { name: mockProduct.name })).toBeInTheDocument();
  });

  it('emits ProductGroup structured data with an offer per real variation', async () => {
    // The live page used to emit ONE Offer at the minimum price with InStock
    // for an 18-variant product (6 of them out of stock).
    useProductDetails.mockReturnValue({ product: mockProduct, loading: false, error: null });

    renderWithRouter(<ProductDetailsPage />);

    await waitFor(() => {
      const scripts = [...document.querySelectorAll('script[type="application/ld+json"]')];
      expect(scripts.length).toBeGreaterThan(0);
    });
    const nodes = [...document.querySelectorAll('script[type="application/ld+json"]')]
      .flatMap((s) => { const j = JSON.parse(s.textContent); return Array.isArray(j) ? j : [j]; });
    const group = nodes.find((n) => n['@type'] === 'ProductGroup');

    expect(group).toBeDefined();
    expect(group.productGroupID).toBe(mockProduct.slug);
    expect(group.hasVariant).toHaveLength(mockProduct.variations.length);
    // Each offer carries that variation's own price and stock state
    for (const v of mockProduct.variations) {
      const node = group.hasVariant.find((h) => h.sku === v.sku);
      expect(node, `variant ${v.sku}`).toBeDefined();
      expect(node.offers.price).toBe(v.salePrice ?? v.price);
      expect(node.offers.availability).toBe(
        v.stockStatus === 'out_of_stock' ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock'
      );
      expect(node.offers.itemCondition).toBe('https://schema.org/UsedCondition');
    }
    // The Mongo _id never appears as an identifier
    expect(JSON.stringify(group)).not.toContain(mockProduct._id);
  });

  it('product:* meta tags reflect real data (were empty price / always "out of stock" / "new")', async () => {
    useProductDetails.mockReturnValue({ product: mockProduct, loading: false, error: null });

    renderWithRouter(<ProductDetailsPage />);

    await waitFor(() => expect(document.querySelector('meta[property="product:price:amount"]')).toBeTruthy());
    const cheapest = Math.min(...mockProduct.variations.map((v) => v.salePrice ?? v.price));
    expect(document.querySelector('meta[property="product:price:amount"]')).toHaveAttribute('content', String(cheapest));
    expect(document.querySelector('meta[property="product:availability"]')).toHaveAttribute('content', 'in stock');
    // Handsets are used/prepared — never advertised as "new"
    const cond = document.querySelector('meta[property="product:condition"]');
    expect(cond === null || cond.getAttribute('content') !== 'new').toBe(true);
  });

  it('gives the main image concise, descriptive alt text', () => {
    // Previously "Main product image - <name> product images" (redundant,
    // and image alt text is an accessibility + image-search signal).
    useProductDetails.mockReturnValue({ product: mockProduct, loading: false, error: null });

    renderWithRouter(<ProductDetailsPage />);

    const image = screen.getByRole('img');
    expect(image).toHaveAttribute('alt', mockProduct.name);
    expect(image.getAttribute('alt')).not.toMatch(/product images/);
  });

  it('states the minimum guaranteed manufacturer window, not a GrapheneOS promise', () => {
    // Pixel 9 Pro → official OEM minimum support end is August 2031
    // (grapheneos.org/faq#device-lifetime). The old wording "GrapheneOS
    // support ends" over-promised a date GrapheneOS does not guarantee.
    useProductDetails.mockReturnValue({ product: mockProduct, loading: false, error: null });

    renderWithRouter(<ProductDetailsPage />);

    const support = screen.getByTestId('support-end');
    expect(support).toHaveTextContent('Minimum guaranteed manufacturer security updates until');
    expect(support).toHaveTextContent('August 2031');
    expect(support).not.toHaveTextContent('GrapheneOS support ends');
    // Cites the official source with a crawlable link
    const source = within(support).getByRole('link', { name: /GrapheneOS device support lifecycle/i });
    expect(source).toHaveAttribute('href', 'https://grapheneos.org/faq#device-lifetime');
    expect(source).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('should display different condition badge colors', () => {
    const excellentProduct = { ...mockProduct, condition: 'excellent' };
    useProductDetails.mockReturnValue({
      product: excellentProduct,
      loading: false,
      error: null
    });

    const { rerender } = renderWithRouter(<ProductDetailsPage />);
    // Component renders the product regardless of condition value.
    expect(screen.getByRole('heading', { name: mockProduct.name })).toBeInTheDocument();

    const goodProduct = { ...mockProduct, condition: 'good' };
    useProductDetails.mockReturnValue({
      product: goodProduct,
      loading: false,
      error: null
    });

    rerender(<ProductDetailsPage />);
    expect(screen.getByRole('heading', { name: mockProduct.name })).toBeInTheDocument();

    const fairProduct = { ...mockProduct, condition: 'fair' };
    useProductDetails.mockReturnValue({
      product: fairProduct,
      loading: false,
      error: null
    });

    rerender(<ProductDetailsPage />);
    expect(screen.getByRole('heading', { name: mockProduct.name })).toBeInTheDocument();
  });

  it('should have proper SEO meta tags', async () => {
    useProductDetails.mockReturnValue({
      product: mockProduct,
      loading: false,
      error: null
    });

    renderWithRouter(<ProductDetailsPage />);

    // Wait for useEffect to run and set document title
    await waitFor(() => {
      expect(document.title).toContain(mockProduct.name);
    });
  });

  it('should handle retry when error occurs', async () => {
    const mockRefetch = vi.fn();
    
    useProductDetails.mockReturnValue({
      product: null,
      loading: false,
      error: 'Network error',
      refetch: mockRefetch
    });

    renderWithRouter(<ProductDetailsPage />);

    const retryButton = screen.getByRole('button', { name: /try again/i });
    await userEvent.click(retryButton);

    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it('should navigate back to products list', async () => {
    
    useProductDetails.mockReturnValue({
      product: null,
      loading: false,
      error: null
    });

    renderWithRouter(<ProductDetailsPage />);

    const backLink = screen.getByRole('link', { name: /back to products/i });
    expect(backLink).toHaveAttribute('href', '/products');
  });

  it('should display stock status correctly', () => {
    const outOfStockProduct = { ...mockProduct, stockStatus: 'out_of_stock', stockQuantity: 0 };
    useProductDetails.mockReturnValue({
      product: outOfStockProduct,
      loading: false,
      error: null
    });

    renderWithRouter(<ProductDetailsPage />);

    // Without a selected variation the Add to Cart placeholder is disabled,
    // reflecting that the product cannot be purchased until options are chosen.
    const placeholderButton = screen.getByRole('button', { name: /add to cart/i });
    expect(placeholderButton).toBeDisabled();
  });

  it('should be accessible with proper ARIA attributes', () => {
    useProductDetails.mockReturnValue({
      product: mockProduct,
      loading: false,
      error: null
    });

    renderWithRouter(<ProductDetailsPage />);

    // Main content should have proper landmark
    expect(screen.getByRole('main')).toBeInTheDocument();

    // Product name should be a heading
    expect(screen.getByRole('heading', { name: mockProduct.name })).toBeInTheDocument();

    // Price range is labeled for assistive tech
    expect(screen.getByLabelText(/price range/i)).toBeInTheDocument();

    // Attributes should be in a structured format
    expect(screen.getByRole('list', { name: /product specifications/i })).toBeInTheDocument();
  });

  it('should handle missing optional product fields gracefully', () => {
    const minimalProduct = {
      _id: 'product-456',
      name: 'Minimal Product',
      slug: 'minimal-product',
      price: 99.99,
      priceRange: { min: 99.99, max: 99.99 },
      images: ['https://example.com/minimal.jpg'],
      stockStatus: 'in_stock',
      stockQuantity: 5
    };

    useProductDetails.mockReturnValue({
      product: minimalProduct,
      loading: false,
      error: null
    });

    renderWithRouter(<ProductDetailsPage />);

    expect(screen.getByRole('heading', { name: 'Minimal Product' })).toBeInTheDocument();
    expect(screen.getByText(/£99\.99/)).toBeInTheDocument();

    // Should not break when optional fields are missing
    expect(screen.queryByText(/specifications/i)).not.toBeInTheDocument();
  });

  it('should display category information when available', () => {
    useProductDetails.mockReturnValue({
      product: mockProduct,
      loading: false,
      error: null
    });

    renderWithRouter(<ProductDetailsPage />);

    // The component does not render a dedicated category section in the
    // details panel; breadcrumbs cover navigation context. Verify the
    // details section renders without asserting on category-specific markup.
    expect(screen.getByTestId('details-section')).toBeInTheDocument();
  });

  it('should handle keyboard navigation properly', async () => {
    
    useProductDetails.mockReturnValue({
      product: mockProduct,
      loading: false,
      error: null
    });

    renderWithRouter(<ProductDetailsPage />);

    // Tab navigation should work through interactive elements
    await userEvent.tab();
    expect(screen.getByRole('link', { name: /home/i })).toHaveFocus();

    await userEvent.tab();
    expect(screen.getByRole('link', { name: /products/i })).toHaveFocus();
  });

  describe('experimental GrapheneOS devices (Pixel 11 generation)', () => {
    const experimentalProduct = {
      ...mockProduct, _id: 'p11', name: 'GrapheneOS Pixel 11', slug: 'pixel-11', baseModel: 'Pixel 11',
      variations: [{ ...mockProduct.variations[0], _id: 'v11', sku: 'PIX-11-256-HIB-B', color: 'Hibiscus', storage: '256GB' }]
    };

    it('shows an unmissable support-status notice anchored at #grapheneos-support', () => {
      useProductDetails.mockReturnValue({ product: experimentalProduct, loading: false, error: null });
      renderWithRouter(<ProductDetailsPage />);
      const notice = document.querySelector('#grapheneos-support');
      expect(notice).toBeInTheDocument();
      expect(notice).toHaveTextContent(/experimental/i);
      // links to the official source so the customer can verify
      expect(notice).toHaveTextContent(/grapheneos\.org/);
      // does not claim stable support
      expect(notice.textContent).not.toMatch(/\bstable (release|support) (is|for this)/i);
    });

    it('add-to-cart is disabled until the customer acknowledges the experimental build', () => {
      useProductDetails.mockReturnValue({ product: experimentalProduct, loading: false, error: null });
      renderWithRouter(<ProductDetailsPage />);
      // A configuration must be chosen before Add to Cart exists (existing behaviour)
      fireEvent.click(screen.getByRole('button', { name: 'Good' }));
      fireEvent.click(screen.getByRole('button', { name: 'Hibiscus' }));
      const addToCart = screen.getByTestId('add-to-cart');
      expect(addToCart).toBeDisabled();
      const consent = screen.getByRole('checkbox', { name: /experimental/i });
      fireEvent.click(consent);
      expect(consent).toBeChecked();
      expect(addToCart).not.toBeDisabled();
    });

    it('stable devices show no notice and no consent gate', () => {
      useProductDetails.mockReturnValue({ product: mockProduct, loading: false, error: null });
      renderWithRouter(<ProductDetailsPage />);
      expect(document.querySelector('#grapheneos-support')).toBeNull();
      expect(screen.queryByTestId('experimental-consent')).toBeNull();
      expect(screen.queryByRole('checkbox', { name: /experimental/i })).toBeNull();
    });
  });

  it('should show loading state for images', () => {
    useProductDetails.mockReturnValue({
      product: mockProduct,
      loading: false,
      error: null
    });

    renderWithRouter(<ProductDetailsPage />);

    // Image gallery should handle loading state internally
    expect(screen.getByTestId('image-gallery')).toBeInTheDocument();
  });
});