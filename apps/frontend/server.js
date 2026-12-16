import { createServer } from 'http';
import { readFileSync, existsSync, statSync, readdirSync } from 'fs';
import { extname, join } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { resolveResponse, securityHeaders, robotsHeaderFor, isCheckoutPath } from './server/requestPolicy.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PORT = process.env.PORT || 3000;

console.log('📂 Starting server, checking dist directory...');

// Check if dist directory exists
console.log('📁 Current directory contents:', readdirSync(__dirname));
console.log('📂 Dist directory exists:', existsSync(join(__dirname, 'dist')));
if (existsSync(join(__dirname, 'dist'))) {
  console.log('📁 Dist directory contents:', readdirSync(join(__dirname, 'dist')));
} else {
  console.log('❌ Dist directory does not exist!');
}

// MIME types for different file extensions
const mimeTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.webmanifest': 'application/manifest+json',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const getMimeType = (filePath) => {
  const ext = extname(filePath).toLowerCase();
  return mimeTypes[ext] || 'text/plain';
};

// Check if file exists
const fileExists = (filePath) => {
  try {
    return existsSync(filePath) && statSync(filePath).isFile();
  } catch {
    return false;
  }
};

// --- helpers -----------------------------------------------------------------
const distPath = (rel) => join(__dirname, 'dist', rel.replace(/^\/+/, ''));
const isInsideDist = (abs) => abs.startsWith(join(__dirname, 'dist'));
const fileExistsSafe = (rel) => {
  const abs = distPath(rel);
  return isInsideDist(abs) && fileExists(abs);
};

// Cache policy: HTML must revalidate on every load (a stale index.html pins
// visitors to an old bundle for max-age after each deploy — seen in prod
// 2026-09-09). Content-hashed /assets/* are immutable; everything else 1h.
const cacheControlFor = (url, mimeType) => {
  if (mimeType === 'text/html') return 'no-cache';
  if (url.startsWith('/assets/')) return 'public, max-age=31536000, immutable';
  return 'public, max-age=3600';
};

// Slugs the prerenderer verified from the API. Present in a normal build;
// absent only in a bare `vite build`, in which case unknown content slugs
// fall back to the SPA shell (previous behaviour).
let KNOWN_SLUGS = null;
try {
  const slugFile = join(__dirname, 'dist', 'slugs.json');
  if (existsSync(slugFile)) {
    const j = JSON.parse(readFileSync(slugFile));
    KNOWN_SLUGS = new Set([...(j.products || []), ...(j.blog || [])]);
  }
} catch (error) {
  console.warn('slugs.json unreadable — unknown content slugs will serve the SPA shell:', error.message);
}

const sendFile = (res, absFile, reqUrl) => {
  const content = readFileSync(absFile);
  const mimeType = getMimeType(absFile);
  res.writeHead(200, {
    'Content-Type': mimeType,
    'Cache-Control': cacheControlFor(reqUrl, mimeType),
    'Last-Modified': statSync(absFile).mtime.toUTCString(),
    ...securityHeaders({ isHtml: mimeType === 'text/html', expandedCheckout: isCheckoutPath(reqUrl) }),
    ...robotsHeaderFor(reqUrl)
  });
  res.end(content);
};

const NOT_FOUND_HTML = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>Page Not Found - Graphene Security</title><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:system-ui,sans-serif;background:#0a0a0a;color:#e8e8e8;display:grid;place-items:center;min-height:100vh;margin:0}main{text-align:center;padding:2rem}h1{font-size:4rem;margin:0;color:#00d4ff}p{color:#b8b8b8}a{color:#00d4ff;margin:0 .5rem}</style></head><body><main><h1>404</h1><p>The page you are looking for could not be found.</p><nav><a href="/">Homepage</a><a href="/products">GrapheneOS Phones</a><a href="/flash-service">Flashing Service</a><a href="/contact-us">Contact Support</a></nav></main></body></html>`;

const send404 = (res) => {
  // A REAL 404 status (every unknown URL used to return the SPA shell with
  // 200 — "soft 404s"). dist/404.html is used if a build ever provides one.
  const custom = distPath('404.html');
  if (fileExists(custom)) {
    res.writeHead(404, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-cache',
      ...securityHeaders({ isHtml: true }),
      'X-Robots-Tag': 'noindex'
    });
    res.end(readFileSync(custom));
    return;
  }
  res.writeHead(404, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-cache',
    ...securityHeaders({ isHtml: true }),
    'X-Robots-Tag': 'noindex'
  });
  res.end(NOT_FOUND_HTML);
};

// --- request handler ---------------------------------------------------------
const server = createServer((req, res) => {
  const host = req.headers.host;
  console.log(`${req.method} ${req.url} - Host: ${host}`);

  // Sitemap: prefer the build-time dist/sitemap.xml (generated by the
  // prerender crawl — fresh on every deploy). Fall back to proxying a
  // backend-generated sitemap if the file is somehow missing.
  if (req.url === '/sitemap.xml' || req.url === '/sitemap.xml/') {
    const localSitemap = join(__dirname, 'dist', 'sitemap.xml');
    if (fileExists(localSitemap)) {
      res.writeHead(200, {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
        ...securityHeaders()
      });
      res.end(readFileSync(localSitemap));
      return;
    }

    // Backend fallback (route is /api/sitemap.xml). Buffer the whole body
    // BEFORE sending headers: the previous pipe-then-catch design called
    // writeHead twice when the upstream errored mid-stream, throwing
    // ERR_HTTP_HEADERS_SENT and crashing the entire frontend server.
    const sitemapUrl = process.env.SITEMAP_BACKEND_URL || 'https://api.graphene-security.com/api/sitemap.xml';
    const sendSitemapError = () => {
      if (res.headersSent) {
        // Headers already went out — just end the response cleanly
        res.end();
        return;
      }
      res.writeHead(502, { 'Content-Type': 'application/xml; charset=utf-8', ...securityHeaders() });
      res.end('<?xml version="1.0" encoding="UTF-8"?><error>sitemap temporarily unavailable</error>');
    };
    fetch(sitemapUrl)
      .then(async (upstream) => {
        if (!upstream.ok) throw new Error(`backend sitemap ${upstream.status}`);
        const body = Buffer.from(await upstream.arrayBuffer());
        res.writeHead(200, {
          'Content-Type': 'application/xml; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
          ...securityHeaders()
        });
        res.end(body);
      })
      .catch((error) => {
        console.error('Sitemap proxy failed:', error.message);
        sendSitemapError();
      });
    return;
  }

  // Google Merchant Center feed: served on the storefront origin so Merchant
  // Center fetches a same-origin URL. Proxied from the backend (which owns the
  // catalogue); buffered before sending so an upstream error is a clean 502.
  if (req.url.split('?')[0] === '/feeds/google-products.xml') {
    const feedUrl = process.env.MERCHANT_FEED_BACKEND_URL || 'https://api.graphene-security.com/api/feeds/google-products.xml';
    fetch(feedUrl)
      .then(async (upstream) => {
        if (!upstream.ok) throw new Error(`backend feed ${upstream.status}`);
        const body = Buffer.from(await upstream.arrayBuffer());
        res.writeHead(200, {
          'Content-Type': 'application/rss+xml; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
          ...securityHeaders()
        });
        res.end(body);
      })
      .catch((error) => {
        console.error('Merchant feed proxy failed:', error.message);
        if (res.headersSent) { res.end(); return; }
        res.writeHead(502, { 'Content-Type': 'text/plain', ...securityHeaders() });
        res.end('Feed temporarily unavailable');
      });
    return;
  }

  // IndexNow key verification: engines fetch /<key>.txt to prove we own the
  // site before honouring pings from the backend (same INDEXNOW_KEY env).
  if (process.env.INDEXNOW_KEY && req.url === `/${process.env.INDEXNOW_KEY}.txt`) {
    res.writeHead(200, { 'Content-Type': 'text/plain', ...securityHeaders() });
    res.end(process.env.INDEXNOW_KEY);
    return;
  }

  // Redirect www to non-www
  if (host && host.startsWith('www.')) {
    const nonWwwHost = host.replace('www.', '');
    const redirectUrl = `https://${nonWwwHost}${req.url}`;
    res.writeHead(301, {
      'Location': redirectUrl,
      'Cache-Control': 'public, max-age=31536000', // 1 year
      ...securityHeaders()
    });
    res.end();
    return;
  }

  // Root → catalog, as a REAL redirect. The app's '/' route is a client-side
  // redirect to /products and the prerender used to save a duplicate copy of
  // the catalog under dist/index.html — Google saw two identical pages,
  // chose '/' as canonical, and flagged /products as "Duplicate, Google
  // chose different canonical than user". A 301 consolidates on /products.
  //
  // NOTE: removed when the dedicated homepage ships — the homepage has its
  // own content, title and self-canonical, so the duplicate cannot recur.
  if (req.url === '/') {
    res.writeHead(301, { 'Location': '/products', 'Cache-Control': 'public, max-age=86400', ...securityHeaders() });
    res.end();
    return;
  }

  // Collapse trailing slashes with a 301. The static handler normalises them
  // for file lookup, so /products/ served the same page as /products — and
  // once the SPA hydrates it derives its canonical from location.pathname,
  // making /products/ self-canonicalise. Two live URLs each claiming to be
  // canonical → GSC "Duplicate, Google chose different canonical than user".
  const pathname = req.url.split('?')[0];
  if (pathname !== '/' && pathname.endsWith('/')) {
    const search = req.url.slice(pathname.length);
    res.writeHead(301, {
      'Location': `${pathname.replace(/\/+$/, '')}${search}`,
      'Cache-Control': 'public, max-age=86400',
      ...securityHeaders()
    });
    res.end();
    return;
  }

  // API routes are served by the backend on its own origin.
  if (req.url.startsWith('/api/')) {
    res.writeHead(404, { 'Content-Type': 'text/plain', ...securityHeaders() });
    res.end('API not found on frontend server');
    return;
  }

  try {
    // Route vs. real 404 decision lives in server/requestPolicy.js (tested).
    const decision = resolveResponse({
      url: req.url,
      prerenderedFileExists: (rel) => fileExistsSafe(rel),
      staticFileExists: (rel) => fileExistsSafe(rel),
      knownSlugs: KNOWN_SLUGS
    });

    if (decision.kind === 'not-found') {
      send404(res);
      return;
    }

    const absFile = distPath(decision.file);
    if (!isInsideDist(absFile) || !fileExists(absFile)) {
      send404(res); // belt and braces: policy said it exists but it does not
      return;
    }
    if (decision.kind === 'prerendered') console.log(`Serving prerendered page: ${req.url}`);
    if (decision.kind === 'shell') console.log(`Serving SPA for route: ${req.url}`);
    sendFile(res, absFile, req.url);
  } catch (error) {
    console.error('Error serving file:', error);
    res.writeHead(500, { 'Content-Type': 'text/plain', ...securityHeaders() });
    res.end('Internal Server Error');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Frontend server running on port ${PORT}`);
  console.log(`📊 SPA routing enabled - all non-static routes serve index.html`);
  console.log(`🌐 Server ready to handle requests`);
});