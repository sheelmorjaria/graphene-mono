import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  getSupportInfo,
  isExperimentalDevice,
  EXPERIMENTAL_NOTICE,
  SUPPORT_LABEL,
  SUPPORT_SOURCE_URL
} from '../utils/deviceSupport';
import { useEffect, useState, useCallback } from 'react';
import useProductDetails from '../hooks/useProductDetails';
import ImageGallery from '../components/ImageGallery';
import AddToCartButton from '../components/AddToCartButton';
import VariationSelector from '../components/VariationSelector';
import { useCart } from '../contexts/CartContext';
import SEOWrapper from '../components/SEO/SEOWrapper';
import { buildProductMeta } from '../utils/catalogueData';
import {
  generateProductStructuredData,
  generateProductGroupStructuredData,
  generateBreadcrumbStructuredData
} from '../utils/structuredData';
import { parseVariantFromSearch, VARIANT_PARAM } from '../utils/variantUrl';
import { AEGIS_ENABLED } from '../utils/routePolicy';

const ProductDetailsPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { product, loading, error, refetch } = useProductDetails(slug);
  const { addToCart } = useCart();
  const [selectedVariation, setSelectedVariation] = useState(null);
  // Consent for experimental GrapheneOS devices: must be ticked before the
  // Add to Cart button is enabled (owner decision 2026-12-15).
  const [experimentalAcknowledged, setExperimentalAcknowledged] = useState(false);
  const [currentImages, setCurrentImages] = useState([]);
  // ?variant=<sku> deep link (shared links, ProductGroup offer URLs). Read once
  // per URL change; an unknown id is ignored by the selector.
  const initialVariantId = parseVariantFromSearch(searchParams.toString());

  // Keep the URL shareable as the customer changes configuration. replace()
  // avoids a history entry per click; the canonical/og:url drop the query
  // so the parent product URL stays the indexed one.
  const handleVariantChange = useCallback((sku) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (sku) next.set(VARIANT_PARAM, sku); else next.delete(VARIANT_PARAM);
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  // Update images when product or selected variation changes
  useEffect(() => {
    if (product) {
      if (selectedVariation && selectedVariation.images && selectedVariation.images.length > 0) {
        // Use variant-specific images if available
        setCurrentImages(selectedVariation.images);
      } else {
        // Fall back to product images
        setCurrentImages(product.images || []);
      }
    }
  }, [product, selectedVariation]);

  const handleAddToCart = async (productId, quantity, variationId) => {

    if (!productId) {
      console.error('Product ID is missing in handleAddToCart');
      return;
    }

    try {
      const result = await addToCart(productId, quantity, variationId);
      if (result.success) {
        // Streamlined purchase: show the cart immediately so the customer can
        // check out or return to shopping for more items.
        navigate('/cart');
      } else {
        console.error('Failed to add to cart:', result.error);
      }
    } catch (error) {
      console.error('Error adding to cart:', error);
    }
  };


  const formatPrice = (price) => {
    if (price === null || price === undefined || isNaN(price)) {
      return '£0.00';
    }
    return `£${Number(price).toFixed(2)}`;
  };

  const formatPriceRange = (range) => {
    if (!range || range.min === range.max) {
      return formatPrice(range?.min || 0);
    }
    return `${formatPrice(range.min)} - ${formatPrice(range.max)}`;
  };

// Spinner only when there is nothing to show — during background
  // revalidation (prerendered seed present) the product stays visible.
  const supportInfo = product ? getSupportInfo(product.baseModel || product.name) : null;
  // Stable vs experimental is a separate fact from the manufacturer window.
  const experimental = product ? isExperimentalDevice(product.baseModel || product.name) : false;
  // Unique, data-derived <title> + meta description for this model
  const seoMeta = product ? buildProductMeta(product) : null;

  if (loading && !product) {
    return (
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-64">
          <div className="text-center">
            <div
              className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400 mx-auto mb-4"
              data-testid="loading-spinner"
              aria-label="Loading"
            ></div>
            <p className="text-text-muted font-mono">Loading product details...</p>
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="container mx-auto px-4 py-8">
        <div className="text-center">
          <div className="card card-glow p-8 max-w-md mx-auto">
            <svg className="w-16 h-16 mx-auto mb-4 text-red" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <h2 className="font-heading text-xl font-bold text-text-primary mb-2">Error Loading Product</h2>
            <p className="text-text-secondary mb-6">{error}</p>
            <button
              onClick={refetch}
              className="btn btn-primary"
            >
              Try Again
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!product) {
    // Unknown/removed product: never indexable
    return (
      <SEOWrapper title="Product Not Found" description="This product could not be found." noindex>
      <main className="container mx-auto px-4 py-8">
        <div className="text-center">
          <div className="card card-glow p-8 max-w-md mx-auto">
            <div className="w-20 h-20 mx-auto mb-6 bg-cyan-subtle border border-cyan-400 rounded-full flex items-center justify-center">
              <svg className="w-10 h-10 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="font-heading text-xl font-bold text-text-primary mb-2">Product Not Found</h2>
            <p className="text-text-secondary mb-6">The product you're looking for doesn't exist or has been removed.</p>
            <Link
              to="/products"
              className="btn btn-primary"
            >
              Back to Products
            </Link>
          </div>
        </div>
      </main>
      </SEOWrapper>
    );
  }

  // Generate breadcrumb data
  const breadcrumbs = [
    { name: 'Home', url: '/' },
    { name: 'Products', url: '/products' }
  ];


  breadcrumbs.push({ name: product.name });

  // Generate structured data. Multi-variant handsets get a ProductGroup with
  // an Offer per real variation (price + stock per grade); a single collapsed
  // Offer misrepresented them (F-08). Products without variations keep the
  // single-node form.
  const hasVariations = Array.isArray(product.variations) && product.variations.length > 0;
  const productStructuredData = hasVariations
    ? generateProductGroupStructuredData(product)
    : generateProductStructuredData(product);
  const breadcrumbStructuredData = generateBreadcrumbStructuredData(breadcrumbs);

  // product:* meta from the REAL data. The API has no product.price /
  // product.inStock / product.condition — the old tags emitted an empty
  // price, "out of stock" for everything, and "new" for used handsets.
  const buyable = (product.variations || []).filter((v) => v.stockStatus !== 'out_of_stock');
  const fromPrice = (buyable.length ? buyable : product.variations || [])
    .map((v) => v.salePrice ?? v.price)
    .filter((p) => Number.isFinite(p))
    .reduce((min, p) => Math.min(min, p), Infinity);
  const productMeta = [
    Number.isFinite(fromPrice)
      ? { property: 'product:price:amount', content: String(fromPrice) }
      : { property: 'product:price:amount', content: String(product.priceRange?.min ?? '') },
    { property: 'product:price:currency', content: 'GBP' },
    { property: 'product:availability', content: product.isInStock ? 'in stock' : 'out of stock' },
    // Every handset is used / professionally prepared — never "new"
    { property: 'product:condition', content: 'used' }
  ];

  return (
    <>
      <SEOWrapper
        // Per-model title + description generated from the real variants (all 21
        // shared one template before Phase Two)
        title={seoMeta.title}
        description={seoMeta.description}
        image={product.images?.[0]}
        type="product"
        structuredData={[productStructuredData, breadcrumbStructuredData]}
        additionalMeta={productMeta}
      />
      <main className="container mx-auto px-4 py-8">
        {/* Breadcrumb Navigation */}
        <nav className="mb-8 animate-fadeIn" aria-label="Breadcrumb">
          <ol className="flex items-center space-x-2 text-sm">
            <li>
              <Link to="/" className="text-text-muted hover:text-cyan-400 transition-colors font-mono">
                Home
              </Link>
            </li>
            <li className="flex items-center">
              <svg className="w-4 h-4 mx-2 text-text-muted" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 111.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
              <Link to="/products" className="text-text-muted hover:text-cyan-400 transition-colors font-mono">
                Products
              </Link>
            </li>
            <li className="flex items-center">
              <svg className="w-4 h-4 mx-2 text-text-muted" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 111.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
              <span className="text-cyan-400 font-mono">{product.name}</span>
            </li>
          </ol>
        </nav>

        {/* Product Details Container */}
        <div
          className="flex flex-col lg:flex-row gap-8"
          data-testid="product-details-container"
        >
          {/* Image Section */}
          <div
            className="w-full lg:w-1/2"
            data-testid="image-section"
          >
            {/* `alt` is the subject; the gallery prefixes "Main product image - " */}
            <ImageGallery
              images={currentImages}
              alt={product.name}
            />
          </div>

          {/* Details Section */}
          <div
            className="w-full lg:w-1/2 space-y-6"
            data-testid="details-section"
          >
            {/* Product Header */}
            <div>
              <h1 className="font-display text-2xl lg:text-3xl font-bold text-cyan-400 uppercase tracking-wider mb-2">
                {product.name}
              </h1>
              {experimental && (
                <div
                  id="grapheneos-support"
                  role="note"
                  data-testid="experimental-notice"
                  className="mb-4 rounded-lg border border-amber-400/60 bg-amber-400/10 p-4 text-sm text-text-primary"
                >
                  <p className="flex items-start gap-2 font-semibold text-amber-300">
                    <span aria-hidden="true">⚠</span>
                    <span>Experimental GrapheneOS build — read before buying</span>
                  </p>
                  <p className="mt-2">{EXPERIMENTAL_NOTICE}</p>
                  <p className="mt-2 text-text-secondary">
                    The GrapheneOS project lists this device under experimental support. Check the current status at{' '}
                    <a
                      href={SUPPORT_SOURCE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cyan-400 underline decoration-2 underline-offset-2 hover:text-matrix-400 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                    >
                      grapheneos.org
                    </a>
                    .
                  </p>
                </div>
              )}

              {product.baseModel && (
                <p className="text-sm text-text-muted font-mono mb-2">
                  Model: <span className="text-cyan-400">{product.baseModel}</span>
                </p>
              )}

              {supportInfo && (
                <p className="text-sm text-text-muted font-mono mb-2" data-testid="support-end">
                  {SUPPORT_LABEL}{' '}
                  <span className="text-matrix-400 font-semibold">{supportInfo.supportEnd}</span>{' '}
                  <a
                    href={SUPPORT_SOURCE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-cyan-400 underline decoration-2 underline-offset-2 hover:text-matrix-400 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                    aria-label="GrapheneOS device support lifecycle (opens in a new tab)"
                  >
                    (source)
                  </a>
                </p>
              )}

              {product.shortDescription && (
                <p className="text-lg text-text-secondary mb-4">
                  {product.shortDescription}
                </p>
              )}

              {/* At-a-glance buying facts — plain, quotable sentences that AI
                  engines can lift verbatim (GEO). Keep in sync with the
                  shipping/refund policy pages. */}
              <div className="mb-6 rounded-lg border border-border-subtle bg-bg-elevated p-4" data-testid="buying-facts">
                <h2 className="mb-2 font-mono text-xs uppercase tracking-wider text-text-muted">
                  Buying from Graphene Security
                </h2>
                <p className="text-sm leading-relaxed text-text-secondary">
                  {product.name} ships from the UK with GrapheneOS pre-installed and verified.
                  Lead time is 3&ndash;5 working days &mdash; every device is custom-flashed to order.
                  Returns accepted within 28 days of delivery.
                  Pay securely via PayPal guest checkout &mdash; no account required.
                </p>
              </div>


              {/* Price Display */}
              <div className="flex items-center gap-4 mb-6">
                {selectedVariation ? (
                  <div className="flex items-center gap-3">
                    <span
                      className="text-3xl font-bold text-cyan-400 font-mono"
                      aria-label={`Price: ${selectedVariation.salePrice ? formatPrice(selectedVariation.salePrice) : formatPrice(selectedVariation.price)}`}
                    >
                      {selectedVariation.salePrice ? (
                        <>
                          <span className="line-through text-text-muted text-2xl mr-2">
                            {formatPrice(selectedVariation.price)}
                          </span>
                          {formatPrice(selectedVariation.salePrice)}
                        </>
                      ) : (
                        formatPrice(selectedVariation.price)
                      )}
                    </span>
                    {selectedVariation.salePrice && (
                      <span className="bg-red-subtle border border-red text-red text-sm font-mono px-3 py-1 rounded">
                        SALE
                      </span>
                    )}
                  </div>
                ) : (
                  product.priceRange && (
                    <span
                      className="text-3xl font-bold text-cyan-400 font-mono"
                      aria-label={`Price range: ${formatPriceRange(product.priceRange)}`}
                    >
                      {formatPriceRange(product.priceRange)}
                    </span>
                  )
                )}
              </div>

              {/* Lead Time Information */}
              {product.leadTime && (
                <div className="bg-cyan-subtle border border-cyan-400 rounded-lg p-4 mb-6">
                  <div className="flex items-start gap-3">
                    <svg className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div>
                      <h3 className="font-heading font-semibold text-text-primary mb-1">Delivery Information</h3>
                      <p className="text-text-secondary text-sm">
                        Shipping time: <span className="font-mono text-cyan-400">{product.leadTime.displayText || '3-5 days'}</span>
                      </p>
                      <p className="text-text-secondary text-xs mt-1 font-mono">
                        All GrapheneOS phones are custom-prepared upon order to ensure maximum security and privacy.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Variation Selector */}
            {product.variations && product.variations.length > 0 && (
              <div className="border-t border-border-subtle pt-6">
                <VariationSelector
                  variations={product.variations}
                  onVariationSelect={setSelectedVariation}
                  initialVariantId={initialVariantId}
                  onVariantChange={handleVariantChange}
                />
              </div>
            )}

            {/* Add to Cart Section */}
            {product._id && (
              <div className="border-t border-border-subtle pt-6">
                {selectedVariation ? (
                  <div>
                    {experimental && (
                      <label
                        data-testid="experimental-consent"
                        className="mb-4 flex cursor-pointer items-start gap-3 rounded-lg border border-amber-400/50 bg-amber-400/5 p-3 text-sm text-text-primary"
                      >
                        <input
                          type="checkbox"
                          checked={experimentalAcknowledged}
                          onChange={(e) => setExperimentalAcknowledged(e.target.checked)}
                          className="mt-0.5 h-5 w-5 shrink-0 accent-amber-400"
                        />
                        <span>
                          I understand GrapheneOS support for this model is <strong>experimental</strong> — not yet in the
                          project's fully supported line-up — and I accept the risks of running an experimental build.
                        </span>
                      </label>
                    )}
                    <AddToCartButton
                      productId={product._id}
                      variationId={selectedVariation._id}
                      stockStatus={selectedVariation.stockStatus}
                      onAddToCart={handleAddToCart}
                      showQuantitySelector={true}
                      productName={product.name}
                      disabled={experimental && !experimentalAcknowledged}
                    />
                  </div>
                ) : (
                  <div className="space-y-3">
                    <button
                      disabled
                      className="w-full sm:w-auto px-6 py-3 rounded-lg font-medium text-sm bg-bg-elevated border border-border-subtle text-text-muted cursor-not-allowed flex items-center justify-center"
                    >
                      <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" />
                      </svg>
                      Add to Cart
                    </button>
                    <p className="text-sm text-text-muted font-mono">
                      Please select product options above to add this item to your cart.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Aegis Hardening Suite cross-sell — licence bought per device,
                links to /aegis with this model preselected */}
            {AEGIS_ENABLED && product.baseModel && (
              <div className="border-t border-border-subtle pt-6" data-testid="aegis-cross-sell">
                <div className="bg-bg-card border border-cyan-400/30 rounded-lg p-5">
                  <h3 className="font-heading text-lg font-semibold text-text-primary mb-2 flex items-center gap-2">
                    <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    Harden this phone — Aegis Suite
                  </h3>
                  <p className="text-sm text-text-secondary mb-3">
                    Duress-aware protection that layers on top of GrapheneOS: multi-PIN
                    self-wipe, remote SMS wipe, anti-seizure countermeasures and a hidden
                    private profile. 28 defenses, lifetime licence.
                  </p>
                  <Link
                    to={`/aegis?model=${encodeURIComponent(product.baseModel)}`}
                    className="inline-flex items-center gap-2 bg-gradient-to-r from-cyan-400 to-matrix-400 text-text-on-accent font-heading font-bold text-sm uppercase tracking-wider rounded-lg px-5 py-2.5 hover:shadow-glow-cyan transition-all"
                    data-testid="aegis-cross-sell-link"
                  >
                    Add Aegis Hardening — £99
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </Link>
                </div>
              </div>
            )}

            {/* Product Specifications */}
            {product.attributes && product.attributes.length > 0 && (
              <div className="border-t border-border-subtle pt-6">
                <h3 className="font-heading text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  Specifications
                </h3>
                <ul
                  className="space-y-3"
                  aria-label="Product specifications"
                >
                  {product.attributes.map((attr, index) => (
                    <li key={index} className="flex justify-between py-2 border-b border-border-subtle">
                      <span className="font-medium text-text-secondary">{attr.name}:</span>
                      <span className="text-text-primary font-mono text-sm">{attr.value}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Long Description */}
            {product.longDescription && (
              <div className="border-t border-border-subtle pt-6">
                <h3 className="font-heading text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5 text-matrix-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Description
                </h3>
                <div className="prose prose-invert prose-sm max-w-none text-text-secondary">
                  <p>{product.longDescription}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
};

export default ProductDetailsPage;
