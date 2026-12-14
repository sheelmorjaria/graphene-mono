import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';

export const SITE_URL = import.meta.env.VITE_SITE_URL || 'https://graphene-security.com';
export const BRAND = 'Graphene Security';

// 1200x630 social preview card (public/og-image.jpg). Declared so platforms
// render it first time without a HEAD request.
export const OG_IMAGE = `${SITE_URL}/og-image.jpg`;
const OG_IMAGE_WIDTH = 1200;
const OG_IMAGE_HEIGHT = 630;
const OG_IMAGE_ALT =
  'Graphene Security — Google Pixel phones with GrapheneOS pre-installed, independent UK retailer';

const BRAND_SUFFIX_RE = /\s*[-–|]\s*Graphene Security\s*$/i;

// JSON-LD lives inside a <script> element, whose content ends at the first
// literal "</script>" — even inside a JSON string. JSON.stringify does not
// escape "<", so an admin-editable field containing that sequence would break
// out of the script. Escaping "<" as < is valid JSON and inert in HTML.
export const serialiseJsonLd = (data) => JSON.stringify(data).replace(/</g, '\\u003c');

// "<title> - Graphene Security", without ever appending the brand twice.
export const buildTitle = (title) => {
  if (!title) return `${BRAND} - Privacy-Focused Smartphones`;
  return BRAND_SUFFIX_RE.test(title) ? title.replace(BRAND_SUFFIX_RE, ` - ${BRAND}`) : `${title} - ${BRAND}`;
};

const DEFAULT_DESCRIPTION =
  'Buy Google Pixel phones pre-installed with GrapheneOS. Secure, private, and anonymous shopping with PayPal payment options.';

// Absolute URL for a canonical / og:image value. Relative paths are resolved
// against the site origin; absolute URLs pass through.
export const absoluteUrl = (value) => {
  if (!value) return SITE_URL;
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE_URL}${value.startsWith('/') ? '' : '/'}${value}`;
};

const SEOWrapper = ({
  title,
  description,
  image,
  type = 'website',
  additionalMeta = [],
  structuredData = null,
  canonical,
  noindex = false,
  children
}) => {
  const location = useLocation();
  const currentUrl = `${SITE_URL}${location.pathname}`;

  const fullTitle = buildTitle(title);
  const metaDescription = description || DEFAULT_DESCRIPTION;
  const metaImage = absoluteUrl(image || OG_IMAGE);
  // Absolute canonicals — Google tolerates relative ones but the safe,
  // recommended form is fully-qualified (and GSC displays it as-declared).
  // Query strings are dropped so tracking parameters never canonicalise to
  // themselves.
  const canonicalUrl = absoluteUrl(canonical || currentUrl);

  return (
    <>
      <Helmet>
        <title>{fullTitle}</title>
        <meta name="description" content={metaDescription} />
        <link rel="canonical" href={canonicalUrl} />

        {noindex && <meta name="robots" content="noindex, nofollow" />}

        {/* Open Graph */}
        <meta property="og:type" content={type} />
        <meta property="og:url" content={currentUrl} />
        <meta property="og:title" content={fullTitle} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:image" content={metaImage} />
        <meta property="og:image:alt" content={OG_IMAGE_ALT} />
        <meta property="og:image:width" content={OG_IMAGE_WIDTH} />
        <meta property="og:image:height" content={OG_IMAGE_HEIGHT} />
        <meta property="og:site_name" content={BRAND} />
        <meta property="og:locale" content="en_GB" />

        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:url" content={currentUrl} />
        <meta name="twitter:title" content={fullTitle} />
        <meta name="twitter:description" content={metaDescription} />
        <meta name="twitter:image" content={metaImage} />
        <meta name="twitter:image:alt" content={OG_IMAGE_ALT} />

        {/* Additional meta tags (page-specific product:*, article:*, …) */}
        {additionalMeta.map((meta, index) => (
          <meta key={index} {...meta} />
        ))}

        {/* Structured data: serialised by JSON.stringify into a text node, so
            editable content can never break out of the script element. */}
        {structuredData && (
          <script type="application/ld+json">
            {serialiseJsonLd(structuredData)}
          </script>
        )}
      </Helmet>
      {children}
    </>
  );
};

export default SEOWrapper;
