import { Router } from 'express';
import { optionalAuth } from '../middleware/auth.js';
import {
  requireExpandedCheckout,
  clientTokenLimiter,
  createQuote,
  createClientToken,
  createOrder,
  captureAttempt,
  getCheckoutStatus
} from '../controllers/expandedCheckoutController.js';

// Expanded Checkout (plan §8). Two mount points, one feature gate:
//   app.use('/api/checkout', checkoutRouter)  → /api/checkout/quote, /:id/status
//   app.use('/api/paypal', paypalRouter)      → /client-token, /orders, /attempts/:id/capture
const checkoutRouter = Router();
checkoutRouter.use(requireExpandedCheckout);
checkoutRouter.post('/quote', optionalAuth, createQuote);
checkoutRouter.get('/:attemptId/status', optionalAuth, getCheckoutStatus);

const paypalRouter = Router();
paypalRouter.use(requireExpandedCheckout);
paypalRouter.post('/client-token', clientTokenLimiter, createClientToken);
paypalRouter.post('/orders', optionalAuth, createOrder);
paypalRouter.post('/attempts/:attemptId/capture', optionalAuth, captureAttempt);

export default { checkout: checkoutRouter, paypal: paypalRouter };
