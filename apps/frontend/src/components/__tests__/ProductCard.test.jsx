import { render, screen, within } from '../../test/test-utils';
import ProductCard from '../ProductCard';

describe('ProductCard', () => {
  const mockProduct = {
    _id: '507f1f77bcf86cd799439011',
    name: 'Google Pixel 7',
    slug: 'google-pixel-7',
    shortDescription: 'Latest Google smartphone with advanced camera',
    priceRange: { min: 599.99, max: 699.99 },
    images: ['/images/pixel7-1.jpg', '/images/pixel7-2.jpg'],
    availableColors: ['Black', 'Blue'],
    availableConditions: ['Excellent'],
    availableStorage: ['128GB', '256GB'],
    category: { _id: 'cat-1', name: 'Phones', slug: 'phones' },
    isInStock: true
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders product information correctly', () => {
    render(<ProductCard product={mockProduct} />);

    expect(screen.getByText('Google Pixel 7')).toBeInTheDocument();
    // With variants the description is a generated model summary (Phase Two);
    // this fixture has none, so the product's own description is used and the
    // card must NOT claim the in-stock product is sold out.
    expect(screen.getByTestId('product-description').textContent).toBe('Latest Google smartphone with advanced camera');
    expect(screen.getByText('Available')).toBeInTheDocument();
  });

  it('renders the price range', () => {
    render(<ProductCard product={mockProduct} />);

    expect(screen.getByText('£599.99 - £699.99')).toBeInTheDocument();
  });

  it('renders a single price when range is flat', () => {
    render(<ProductCard product={{ ...mockProduct, priceRange: { min: 599.99, max: 599.99 } }} />);

    expect(screen.getByText('£599.99')).toBeInTheDocument();
  });

  it('displays the main product image', () => {
    render(<ProductCard product={mockProduct} />);

    const image = screen.getByAltText('Google Pixel 7');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', '/images/pixel7-1.jpg');
  });

  it('uses the placeholder image when no images are provided but in stock', () => {
    const productWithoutImages = { ...mockProduct, images: [] };

    render(<ProductCard product={productWithoutImages} />);

    const image = screen.getByAltText('Google Pixel 7');
    expect(image).toHaveAttribute('src', '/images/placeholder.png');
  });

  it('uses the out-of-stock placeholder and overlay when out of stock', () => {
    const outOfStockProduct = { ...mockProduct, isInStock: false };

    render(<ProductCard product={outOfStockProduct} />);

    const image = screen.getByAltText('Google Pixel 7');
    expect(image).toHaveAttribute('src', '/images/placeholder-out-of-stock.png');
    // "Out of Stock" appears in both the image overlay and the stock status
    expect(screen.getAllByText('Out of Stock').length).toBeGreaterThan(0);
  });

  it('shows the category badge when a category is provided', () => {
    render(<ProductCard product={mockProduct} />);

    expect(screen.getByText('phones')).toBeInTheDocument();
  });

  it('shows available option counts', () => {
    render(<ProductCard product={mockProduct} />);

    expect(screen.getByText('2 Colors')).toBeInTheDocument();
    expect(screen.getByText('1 Condition')).toBeInTheDocument();
    expect(screen.getByText('2 Storage Options')).toBeInTheDocument();
  });

  it('navigates to product details when View Details is clicked', () => {
    render(<ProductCard product={mockProduct} />);

    const viewDetailsLink = screen.getByRole('link', { name: /view details/i });
    expect(viewDetailsLink).toHaveAttribute('href', '/products/google-pixel-7');
  });

  it('the product NAME is a crawlable link with descriptive anchor text (not 21× "View Details")', () => {
    render(<ProductCard product={mockProduct} />);
    const heading = screen.getByRole('heading', { name: 'Google Pixel 7' });
    const link = within(heading).getByRole('link');
    expect(link).toHaveAttribute('href', '/products/google-pixel-7');
    // anchor text is the product name, so internal links carry the model
    expect(link.textContent.trim()).toBe('Google Pixel 7');
  });

  it('the action button keeps a readable label AND an accessible name naming the product', () => {
    render(<ProductCard product={mockProduct} />);
    const btn = screen.getByTestId('product-details');
    expect(btn.textContent).toMatch(/view details/i);
    expect(btn).toHaveAccessibleName(/view details.*google pixel 7/i);
  });

  it('flags an experimental GrapheneOS device clearly on the card', () => {
    render(<ProductCard product={{ ...mockProduct, _id: 'p11', name: 'GrapheneOS Pixel 11', baseModel: 'Pixel 11', slug: 'pixel-11' }} />);
    const badge = screen.getByTestId('experimental-badge');
    expect(badge).toHaveTextContent(/experimental/i);
    expect(badge).toHaveAttribute('href', '/products/pixel-11#grapheneos-support');
    // and the manufacturer window is still shown (independent fact)
    expect(screen.getByTestId('support-until')).toHaveTextContent(/August 2033/);
  });

  it('stable devices never show the experimental badge', () => {
    render(<ProductCard product={mockProduct} />);
    expect(screen.queryByTestId('experimental-badge')).toBeNull();
  });

  it('handles missing product data gracefully', () => {
    const incompleteProduct = {
      _id: '507f1f77bcf86cd799439011',
      name: 'Basic Product',
      slug: 'basic-product'
    };

    render(<ProductCard product={incompleteProduct} />);

    expect(screen.getByText('Basic Product')).toBeInTheDocument();
    // No price range defaults to £0.00
    expect(screen.getByText('£0.00')).toBeInTheDocument();
  });

  it('has proper semantic HTML structure', () => {
    render(<ProductCard product={mockProduct} />);

    const article = screen.getByRole('article');
    expect(article).toBeInTheDocument();

    const heading = screen.getByRole('heading', { name: 'Google Pixel 7' });
    expect(heading).toBeInTheDocument();
    expect(heading.tagName).toBe('H3');
  });

  it('has accessible image with proper alt text', () => {
    render(<ProductCard product={mockProduct} />);

    const image = screen.getByRole('img');
    expect(image).toHaveAttribute('alt', 'Google Pixel 7');
  });

  it('shows the product lead time when provided', () => {
    const productWithLeadTime = {
      ...mockProduct,
      leadTime: { minDays: 3, maxDays: 5, displayText: '3-5 working days' }
    };

    render(<ProductCard product={productWithLeadTime} />);

    expect(screen.getByText('3-5 working days')).toBeInTheDocument();
  });

  it('falls back to the default lead time when not provided', () => {
    render(<ProductCard product={mockProduct} />);

    expect(screen.getByText('3-5 days')).toBeInTheDocument();
  });
});
