import Product from '../models/Product.js';
import { buildMerchantFeedXml } from '../utils/merchantFeed.js';
import logger from '../utils/logger.js';

// GET /api/feeds/google-products.xml
// Google Merchant Center scheduled feed. Read-only against the catalogue;
// one item per purchasable variation (see utils/merchantFeed.js). Public
// cached for 1h — prices/stock move on the nightly sync, not per request.
export const getMerchantFeed = async (req, res) => {
  try {
    const products = await Product.find({ isActive: { $ne: false } })
      .select('name slug baseModel shortDescription longDescription images variations status isActive')
      .lean();
    const xml = buildMerchantFeedXml(products);
    res.set({
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff'
    });
    res.send(xml);
  } catch (error) {
    logger.error('Merchant feed generation failed', error);
    res.status(500).type('text/plain').send('Feed temporarily unavailable');
  }
};
