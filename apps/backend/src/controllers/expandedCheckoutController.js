// Expanded Checkout API (plan §8). Mounted under /api/checkout and /api/paypal
// by routes/payments-expanded.js and reachable only while
// PAYPAL_EXPANDED_CHECKOUT_ENABLED=true; otherwise every route here 404s.
//
//   POST /api/checkout/quote                   authoritative quote (pence)
//   POST /api/paypal/client-token              browser-safe SDK client token
//   POST /api/paypal/orders                    attempt + PayPal order for a method
//   POST /api/paypal/attempts/:id/capture      capture the stored provider order
//   GET  /api/checkout/:id/status              minimal, session-protected status

import rateLimit from 'express-rate-limit';
import { logPaymentEvent } from '../utils/logger.js';
import { validateFraudDetectionCookie, assessOrderFraudRisk } from '../services/fraudDetectionService.js';
import emailService from '../services/emailService.js';
import { toPence } from '../utils/money.js';
import { readPaymentFeatures, paymentMethodsForContext } from '../config/paymentFeatures.js';
import { transition, transitionVia } from '../services/payments/stateMachine.js';
import { createAttempt, runCapture, processOutbox } from '../services/payments/paymentProcessor.js';
import {
  ownerKeyFor,
  assertAttemptOwnership,
  computeStoreQuote,
  QuoteError,
  assertStockForQuote,
  storePaidTransition,
  createStoreOutboxHandlers
} from '../services/payments/storeCheckout.js';
import PaymentAttempt from '../models/PaymentAttempt.js';
import Order from '../models/Order.js';
import { getPayPalClient } from './paymentController.js';

const paypalEnvironment = () => (process.env.PAYPAL_ENVIRONMENT === 'live' ? 'live' : 'sandbox');
const PAYPAL_API_BASE = { sandbox: 'https://api-m.sandbox.paypal.com', live: 'https://api-m.paypal.com' };

/** 404 for the whole surface while the feature is off. */
export const requireExpandedCheckout = (req, res, next) => {
  const { features } = readPaymentFeatures();
  if (!features.paypalExpandedCheckoutEnabled) return res.status(404).json({ success: false, error: 'Not found' });
  return next();
};

/** Tighter limit on the token route (it calls PayPal each time). */
export const clientTokenLimiter = rateLimit({ windowMs: 60_000, max: 30, standardHeaders: true, legacyHeaders: false, message: { success: false, error: 'Too many requests' } });

const methodsFor = () => paymentMethodsForContext(readPaymentFeatures(), { currency: 'GBP', country: 'GB', products: ['hardware'] });

const quoteView = (quote) => ({
  quoteId: quote.quoteId,
  revision: quote.revision,
  currency: quote.currency,
  amountPence: quote.amountPence,
  breakdownPence: quote.breakdownPence,
  items: quote.items.map((i) => ({ productId: i.productId, variationId: i.variationId, name: i.name, sku: i.sku, quantity: i.quantity, unitPricePence: i.unitPricePence })),
  shippingMethod: quote.shippingMethodId ? { id: quote.shippingMethodId, name: quote.shippingMethodName, costPence: quote.breakdownPence.shipping } : null,
  expiresAt: quote.expiresAt,
  methods: methodsFor().map((m) => ({ id: m.id, kind: m.kind }))
});

// POST /api/checkout/quote
export const createQuote = async (req, res) => {
  try {
    const { shippingAddress, shippingMethodId, billingAddress } = req.body || {};
    const computed = await computeStoreQuote({ req, shippingAddress, shippingMethodId, billingAddress });
    res.set('Cache-Control', 'no-store');
    return res.json({ success: true, data: quoteView(computed.quote) });
  } catch (error) {
    if (!(error instanceof QuoteError)) throw error;
    return res.status(error.status || 400).json({ success: false, error: error.message });
  }
};

// POST /api/paypal/client-token — server-to-server OAuth, browser-safe token only.
export const createClientToken = async (req, res) => {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) return res.status(503).json({ success: false, error: 'PayPal payment processing is not available' });
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  let response;
  try {
    response = await fetch(`${PAYPAL_API_BASE[paypalEnvironment()]}/v1/oauth2/token`, {
      method: 'POST',
      headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=client_credentials&response_type=client_token&intent=sdk_init'
    });
  } catch (error) {
    logError(error, { context: 'paypal_client_token' });
    return res.status(503).json({ success: false, error: 'PayPal service is temporarily unavailable' });
  }
  if (!response.ok) {
    logPaymentEvent('paypal_client_token_failed', { status: response.status });
    return res.status(503).json({ success: false, error: 'PayPal service is temporarily unavailable' });
  }
  const data = await response.json();
  if (!data?.access_token) return res.status(503).json({ success: false, error: 'PayPal service is temporarily unavailable' });
  res.set('Cache-Control', 'no-store');
  return res.json({ success: true, data: { clientToken: data.access_token, expiresIn: data.expires_in, environment: paypalEnvironment() } });
};

// POST /api/paypal/orders
export const createOrder = async (req, res) => {
  try {
    const { shippingAddress, shippingMethodId, billingAddress, method = 'paypal', customerEmail, quote } = req.body || {};
    const allowed = methodsFor();
    if (!allowed.some((m) => m.id === method)) {
      return res.status(400).json({ success: false, error: 'That payment method is not available', data: { available: allowed.map((m) => m.id) } });
    }
    let computed;
    try {
      computed = await computeStoreQuote({ req, shippingAddress, shippingMethodId, billingAddress });
    } catch (error) {
      if (!(error instanceof QuoteError)) throw error;
      return res.status(error.status || 400).json({ success: false, error: error.message });
    }
    // MONEY-04: the client's quote must still be the server's quote
    if (quote && (quote.amountPence !== computed.quote.amountPence || (quote.quoteId && quote.quoteId !== computed.quote.quoteId))) {
      return res.status(409).json({ success: false, error: 'Your order total has changed. Please review the updated total and approve again.', data: { status: 'stale_quote', quote: quoteView(computed.quote) } });
    }

    const fraudData = validateFraudDetectionCookie(req) || {};
    const fraudAssessment = assessOrderFraudRisk(fraudData, {
      totalPrice: computed.quote.amountPence / 100,
      shippingAddress: computed.quote.shippingAddress || {}
    }) || {};
    if (fraudAssessment.riskLevel === 'high') {
      logPaymentEvent('fraud_detection_blocked', { stage: 'create_order', method, riskLevel: 'high', indicators: fraudAssessment.indicators, ip: fraudData.ip });
      return res.status(403).json({ success: false, error: fraudAssessment.recommendation?.message || 'Order could not be processed due to security concerns' });
    }

    const paypalClient = getPayPalClient();
    if (!paypalClient) return res.status(500).json({ success: false, error: 'PayPal payment processing is not available' });

    const attempt = await createAttempt({
      orderKind: 'store',
      ownerKey: ownerKeyFor(req),
      ownerType: req.user ? 'user' : 'guest',
      userId: req.user?._id || undefined,
      customerEmail: req.user?.email || (customerEmail || '').trim().toLowerCase() || undefined,
      method,
      environment: paypalEnvironment(),
      quote: computed.quote
    });
    transitionVia(attempt, ['CREATING'], 'create_order');
    attempt.fraud = {
      riskLevel: fraudAssessment.riskLevel || 'unknown',
      indicators: fraudAssessment.indicators || [],
      deviceFingerprint: fraudData.deviceFingerprint?.substring(0, 16),
      ipAddress: fraudData.ip
    };
    await attempt.save();

    const { quote: q } = computed;
    const body = {
      intent: 'CAPTURE',
      purchaseUnits: [{
        customId: JSON.stringify({ a: attempt.attemptId, c: String(q.cartId) }),
        amount: { currencyCode: 'GBP', value: (q.amountPence / 100).toFixed(2), breakdown: { itemTotal: { currencyCode: 'GBP', value: (q.breakdownPence.itemTotal / 100).toFixed(2) }, shipping: { currencyCode: 'GBP', value: (q.breakdownPence.shipping / 100).toFixed(2) } } },
        items: q.items.map((i) => ({ name: i.name, unitAmount: { currencyCode: 'GBP', value: (i.unitPricePence / 100).toFixed(2) }, quantity: String(i.quantity) })),
        ...(q.shippingAddress ? { shipping: { name: { fullName: `${q.shippingAddress.firstName || ''} ${q.shippingAddress.lastName || ''}`.trim() }, address: { addressLine1: q.shippingAddress.addressLine1, addressLine2: q.shippingAddress.addressLine2 || '', adminArea2: q.shippingAddress.city, adminArea1: q.shippingAddress.stateProvince, postalCode: q.shippingAddress.postalCode, countryCode: q.shippingAddress.country } } } : {})
      }],
      applicationContext: {
        brandName: 'Graphene Security',
        landingPage: 'NO_PREFERENCE',
        userAction: 'PAY_NOW',
        returnUrl: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/checkout/success`,
        cancelUrl: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/checkout`
      }
    };

    let paypalOrder;
    try {
      paypalOrder = await paypalClient.ordersController.createOrder({ body, paypalRequestId: `create:${attempt.attemptId}` });
    } catch {
      transition(attempt, 'NEW', 'paypal_create_failed');
      await attempt.save();
      logPaymentEvent('paypal_api_error', { stage: 'expanded_create_order', attemptId: attempt.attemptId });
      return res.status(503).json({ success: false, error: 'PayPal service is temporarily unavailable. Please try again later or use an alternative payment method.' });
    }

    attempt.paypalOrderId = paypalOrder.result.id;
    transition(attempt, 'AWAITING_CUSTOMER', 'create_order');
    await attempt.save();

    return res.status(201).json({
      success: true,
      data: {
        attemptId: attempt.attemptId,
        paypalOrderId: paypalOrder.result.id,
        amountPence: q.amountPence,
        currency: 'GBP',
        method,
        approvalUrl: paypalOrder.result.links?.find((l) => l.rel === 'approve')?.href
      }
    });
  } catch (error) {
    logPaymentEvent('expanded_create_order_error', { error: String(error?.message || error) });
    return res.status(500).json({ success: false, error: 'Server error occurred while creating the payment' });
  }
};

// POST /api/paypal/attempts/:attemptId/capture
export const captureAttempt = async (req, res) => {
  try {
    const { attemptId } = req.params;
    const attempt = await PaymentAttempt.findOne({ attemptId });
    if (!attempt) return res.status(404).json({ success: false, error: 'Payment not found' });
    try {
      assertAttemptOwnership(attempt, req);
    } catch (ownershipError) {
      logPaymentEvent('capture_ownership_denied', { attemptId });
      return res.status(403).json({ success: false, error: ownershipError.message });
    }
    if (attempt.state === 'COMPLETED') {
      const order = attempt.orderRef?.orderId ? await Order.findById(attempt.orderRef.orderId).lean() : null;
      return res.json({ success: true, data: { status: 'already_captured', orderId: order?._id, orderNumber: order?.orderNumber, amount: order?.totalAmount, customerEmail: order?.customerEmail, paymentMethod: 'paypal' } });
    }
    if (['PENDING', 'UNKNOWN', 'CAPTURING'].includes(attempt.state)) return pending(res, attempt);
    if (['DECLINED', 'EXPIRED', 'CANCELLED', 'EXCEPTION_HOLD'].includes(attempt.state)) {
      return res.status(409).json({ success: false, error: attempt.state === 'EXCEPTION_HOLD' ? 'Your payment is being reviewed. Please contact support.' : 'This payment can no longer be completed.', data: { status: attempt.state.toLowerCase(), attemptId } });
    }
    if (attempt.state !== 'APPROVED' && attempt.state !== 'AWAITING_CUSTOMER' && attempt.state !== 'ACTION_REQUIRED') {
      return res.status(409).json({ success: false, error: 'This payment cannot be captured yet', data: { status: attempt.state.toLowerCase(), attemptId } });
    }

    try {
      await assertStockForQuote(attempt.quote);
    } catch (stockError) {
      transition(attempt, 'CANCELLED', 'stock_unavailable');
      await attempt.save();
      return res.status(stockError.status || 409).json({ success: false, error: stockError.message, data: { status: 'stock_unavailable', attemptId } });
    }
    if (attempt.state !== 'APPROVED') { transition(attempt, 'APPROVED', 'capture'); await attempt.save(); }

    const paypalClient = getPayPalClient();
    if (!paypalClient) return res.status(500).json({ success: false, error: 'PayPal payment processing is not available' });
    const ctx = { userId: req.user?._id, payerId: req.body?.payerId, fraudDetection: attempt.fraud || {} };
    const payerCtx = {};
    const provider = {
      captureOrder: async (id, { requestKey } = {}) => {
        const response = await paypalClient.ordersController.captureOrder({ id, ...(requestKey ? { paypalRequestId: requestKey } : {}) });
        if (response?.result?.payer) payerCtx.payer = response.result.payer;
        return response;
      },
      getOrder: (id) => paypalClient.ordersController.getOrder({ id })
    };
    // The payer from the capture response feeds the order's payment details
    const paidTransition = async (session, args) => storePaidTransition({ ...ctx, payer: payerCtx.payer })(session, args);
    const result = await runCapture({ attempt, provider, paidTransition });
    return respondWithCoreResult(res, result, attempt, req);
  } catch (error) {
    logPaymentEvent('expanded_capture_error', { attemptId: req.params?.attemptId, error: String(error?.message || error) });
    return res.status(error.status || 500).json({ success: false, error: error.message || 'Server error occurred while capturing the payment' });
  }
};

const pending = (res, attempt) => res.status(202).json({
  success: true,
  data: { status: 'pending_confirmation', attemptId: attempt.attemptId, paypalOrderId: attempt.paypalOrderId, message: 'Your payment is being confirmed. Nothing else needs to be done; we will email you once it has checked out.' }
});

const respondWithCoreResult = async (res, result, attempt, req) => {
  if (result.state === 'COMPLETED' && result.capture?.applied) {
    try { await processOutbox({ handlers: createStoreOutboxHandlers({ emailService }), limit: 10 }); } catch (e) { logError(e, { context: 'outbox_after_capture', attemptId: attempt.attemptId }); }
    const order = await Order.findById(result.capture.orderId).lean();
    return res.json({ success: true, data: { status: 'captured', orderId: order?._id, orderNumber: order?.orderNumber, amount: order?.totalAmount, customerEmail: order?.customerEmail, paymentMethod: 'paypal' } });
  }
  if (result.state === 'AWAITING_CUSTOMER') return res.status(409).json({ success: false, error: 'PayPal has not confirmed your approval yet. Please complete the PayPal window and try again.', data: { status: 'not_approved', attemptId: attempt.attemptId } });
  if (result.state === 'DECLINED') return res.status(402).json({ success: false, error: 'Your payment was declined by PayPal. No money has been taken; your basket is kept so you can try another way to pay.', data: { status: 'declined', attemptId: attempt.attemptId } });
  if (result.state === 'EXCEPTION_HOLD') return res.status(409).json({ success: false, error: 'Your payment is being reviewed. Please contact support.', data: { status: 'on_hold', attemptId: attempt.attemptId, reasons: result.capture?.reasons } });
  void req;
  return pending(res, attempt);
};

// GET /api/checkout/:attemptId/status
export const getCheckoutStatus = async (req, res) => {
  try {
    const attempt = await PaymentAttempt.findOne({ attemptId: req.params.attemptId }).select('attemptId state ownerKey orderRef paypalOrderId');
    if (!attempt) return res.status(404).json({ success: false, error: 'Payment not found' });
    try {
      assertAttemptOwnership(attempt, req);
    } catch {
      return res.status(403).json({ success: false, error: 'Payment not found' });
    }
    const data = { state: attempt.state };
    if (attempt.state === 'COMPLETED' && attempt.orderRef?.orderId) {
      const order = await Order.findById(attempt.orderRef.orderId).select('orderNumber totalAmount paymentStatus').lean();
      if (order) { data.orderNumber = order.orderNumber; data.amount = order.totalAmount; data.paid = order.paymentStatus === 'completed'; }
    }
    res.set('Cache-Control', 'no-store');
    return res.json({ success: true, data });
  } catch (error) {
    logPaymentEvent('checkout_status_error', { attemptId: req.params?.attemptId, error: String(error?.message || error) });
    return res.status(500).json({ success: false, error: 'Server error occurred while checking the payment' });
  }
};

export const parsePence = toPence;
