import express from 'express';
import { getMerchantFeed } from '../controllers/merchantFeedController.js';

const router = express.Router();

// GET /api/feeds/google-products.xml — Google Merchant Center product feed
router.get('/google-products.xml', getMerchantFeed);

export default router;
