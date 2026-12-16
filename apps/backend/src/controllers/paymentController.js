import { Client, Environment, OrdersController, PaymentsController } from '@paypal/paypal-server-sdk';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import PaymentGateway from '../models/PaymentGateway.js';
import { logError, logPaymentEvent } from '../utils/logger.js';
import { validateFraudDetectionCookie, assessOrderFraudRisk } from '../services/fraudDetectionService.js';
import emailService from '../services/emailService.js';
import { verifyPayPalWebhookSignature } from '../services/paypalWebhookVerificationService.js';
import PaymentAttempt from '../models/PaymentAttempt.js';
import { toPence, sumPence } from '../utils/money.js';
import { transition, transitionVia } from '../services/payments/stateMachine.js';
import { createAttempt, runCapture, processOutbox } from '../services/payments/paymentProcessor.js';
import { recordVerifiedEvent, processInboxEvent } from '../services/payments/webhookInbox.js';
import { ownerKeyFor, assertAttemptOwnership, buildQuoteFromCart, assertStockForQuote, storePaidTransition, createStoreOutboxHandlers } from '../services/payments/storeCheckout.js';

// Helper function to get PayPal client dynamically (for better testability)
export const getPayPalClient = () => {
  const paypalClientId = process.env.PAYPAL_CLIENT_ID;
  const paypalClientSecret = process.env.PAYPAL_CLIENT_SECRET;
  
  if (!paypalClientId || !paypalClientSecret) {
    return null;
  }
  
  try {
    const paypalEnvironment = process.env.PAYPAL_ENVIRONMENT || 'sandbox';
    const environment = paypalEnvironment === 'live' ? Environment.Production : Environment.Sandbox;
    const client = new Client({
      clientCredentialsAuthCredentials: {
        oAuthClientId: paypalClientId,
        oAuthClientSecret: paypalClientSecret
      },
      environment: environment
    });
    // SDK v1.x exposes controllers as standalone classes constructed with the
    // client — the v0.x `client.ordersController` property no longer exists
    // (prod 503: "Cannot read properties of undefined (reading 'ordersCreate')").
    return {
      client,
      ordersController: new OrdersController(client),
      paymentsController: new PaymentsController(client)
    };
  } catch (error) {
    logError(error, { context: 'paypal_client_initialization' });
    return null;
  }
};

// Helper function to find or create cart
const findOrCreateCart = async (req) => {
  const userId = req.user?._id;

  if (userId) {
    // Authenticated user
    let cart = await Cart.findByUserId(userId);
    if (!cart) {
      cart = new Cart({ userId });
      await cart.save();
    }
    return cart;
  }

  // Guest
  const sessionId = req.cookies?.cartSessionId;
  if (!sessionId) {
    throw new Error('No cart session found');
  }
  const cart = await Cart.findBySessionId(sessionId);
  if (!cart) {
    throw new Error('Cart not found');
  }
  return cart;
};

// Get available payment methods
export const getPaymentMethods = async (req, res) => {
  try {
    // Fetch enabled payment gateways from database
    const gateways = await PaymentGateway.find({ 
      isEnabled: true,
      isDeleted: { $ne: true }
    }).sort({ displayOrder: 1, name: 1 });

    // Transform gateways to frontend format
    const paymentMethods = gateways.map(gateway => ({
      id: gateway.provider.toLowerCase(),
      type: gateway.provider.toLowerCase(),
      name: gateway.name,
      description: gateway.customerMessage || gateway.description,
      icon: gateway.provider.toLowerCase(),
      enabled: gateway.isEnabled && gateway.isProperlyConfigured()
    }));

    res.json({
      success: true,
      data: {
        paymentMethods: paymentMethods.filter(method => method.enabled)
      }
    });

  } catch (error) {
    logError(error, { context: 'payment_methods' });
    res.status(500).json({
      success: false,
      error: 'Server error occurred while fetching payment methods'
    });
  }
};

// ---------------------------------------------------------------------------
// Expanded Checkout plan §5–§9: the store flow runs through the shared
// payment core. An attempt with an immutable quote is persisted when the
// PayPal order is created; capture validates the authoritative capture
// against that quote and gates the paid transition on a unique ledger row.
// Fraud, cart-mismatch and stock are checked BEFORE money moves.
// ---------------------------------------------------------------------------

/** Provider adapter over the SDK controller, with the PayPal-Request-Id. */
const paypalProvider = (ordersController, ctx = {}) => ({
  captureOrder: async (paypalOrderId, { requestKey } = {}) => {
    const response = await ordersController.captureOrder({ id: paypalOrderId, ...(requestKey ? { paypalRequestId: requestKey } : {}) });
    if (response?.result?.payer) ctx.payer = response.result.payer;
    return response;
  },
  getOrder: async (paypalOrderId) => ordersController.getOrder({ id: paypalOrderId })
});

const paypalEnvironment = () => (process.env.PAYPAL_ENVIRONMENT === 'live' ? 'live' : 'sandbox');

const pendingResponse = (res, attempt, message) =>
  res.status(202).json({
    success: true,
    data: {
      status: 'pending_confirmation',
      attemptId: attempt.attemptId,
      paypalOrderId: attempt.paypalOrderId,
      message: message || 'Your payment is being confirmed. Nothing else needs to be done; we will email you once it has checked out.'
    }
  });

/**
 * Legacy PayPal orders (created before attempts existed) have no quote
 * snapshot. Read the order from PayPal before capturing, and build the
 * attempt from it: the amount is the one OUR create-order endpoint put on
 * the PayPal order, cross-checked against today's catalogue subtotal.
 */
const buildLegacyAttempt = async ({ req, cart, paypalOrder, guestEmail }) => {
  const unit = paypalOrder.purchaseUnits?.[0];
  const amount = unit?.amount;
  if (!amount || amount.currencyCode !== 'GBP') {
    const error = new Error('PayPal order currency is not GBP');
    error.status = 409;
    throw error;
  }
  let checkoutRef = null;
  try { checkoutRef = JSON.parse(unit?.customId || ''); } catch { checkoutRef = null; }
  if (checkoutRef?.c && checkoutRef.c !== cart._id.toString()) {
    const error = new Error('Your cart changed after payment was approved. Please contact support with your PayPal order ID.');
    error.status = 409;
    error.paypalOrderId = paypalOrder.id;
    throw error;
  }
  const lines = [];
  for (const cartItem of cart.items) {
    const product = await Product.findById(cartItem.productId).select('name slug images variations');
    const variation = product && (cartItem.variationId
      ? product.variations.find((v) => v._id.toString() === String(cartItem.variationId))
      : product.variations.find((v) => (!cartItem.condition || v.condition === cartItem.condition) && (!cartItem.color || v.color === cartItem.color)) || product.variations[0]);
    if (!variation) {
      const error = new Error('An item in your cart is no longer available');
      error.status = 409;
      throw error;
    }
    lines.push({ productId: product._id, variationId: variation._id, name: product.name, sku: variation.sku, quantity: cartItem.quantity, unitPrice: variation.salePrice || variation.price });
  }
  const itemTotalPence = sumPence(lines.map((l) => toPence(l.unitPrice) * l.quantity));
  const amountPence = toPence(amount.value);
  if (amountPence < itemTotalPence) {
    // Never capture less than today's catalogue price for the cart
    const error = new Error('The PayPal order amount does not cover the items in your cart. Please return to the checkout and try again.');
    error.status = 409;
    error.paypalOrderId = paypalOrder.id;
    throw error;
  }
  const shippingAddress = unit?.shipping?.address ? {
    fullName: unit.shipping.name?.fullName,
    addressLine1: unit.shipping.address.addressLine1,
    addressLine2: unit.shipping.address.addressLine2,
    city: unit.shipping.address.adminArea2,
    stateProvince: unit.shipping.address.adminArea1,
    postalCode: unit.shipping.address.postalCode,
    country: unit.shipping.address.countryCode
  } : undefined;
  const attempt = await createAttempt({
    orderKind: 'store',
    ownerKey: ownerKeyFor(req),
    ownerType: req.user ? 'user' : 'guest',
    userId: req.user?._id || undefined,
    customerEmail: req.user?.email || guestEmail || undefined,
    method: 'paypal',
    environment: paypalEnvironment(),
    paypalOrderId: paypalOrder.id,
    quote: {
      quoteId: `q_legacy_${paypalOrder.id}`,
      revision: 1,
      currency: 'GBP',
      amountPence,
      breakdownPence: { itemTotal: itemTotalPence, shipping: amountPence - itemTotalPence, tax: 0, discount: 0 },
      cartId: cart._id,
      shippingMethodId: checkoutRef?.s || undefined,
      shippingAddress,
      items: lines.map((l) => ({ productId: l.productId, variationId: l.variationId, name: l.name, sku: l.sku, quantity: l.quantity, unitPricePence: toPence(l.unitPrice) })),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000)
    }
  });
  if (paypalOrder.status === 'APPROVED' || paypalOrder.status === 'COMPLETED') {
    // The PayPal order was created by the pre-attempt endpoint: record the
    // path it already travelled, then mark it approved.
    transitionVia(attempt, ['CREATING', 'AWAITING_CUSTOMER', 'APPROVED'], 'legacy_capture');
    await attempt.save();
  }
  return attempt;
};

// Create PayPal order
export const createPayPalOrder = async (req, res) => {
  try {
    const { shippingAddress, shippingMethodId, customerEmail } = req.body;

    // Get PayPal client
    const paypalClient = getPayPalClient();
    if (!paypalClient) {
      return res.status(500).json({
        success: false,
        error: 'PayPal payment processing is not available'
      });
    }

    // Validate required fields
    if (!shippingAddress || !shippingMethodId) {
      return res.status(400).json({
        success: false,
        error: 'Shipping address and shipping method are required'
      });
    }

    // Get user's cart
    let cart;
    try {
      cart = await findOrCreateCart(req);
    } catch (cartError) {
      return res.status(400).json({
        success: false,
        error: cartError.message
      });
    }
    
    if (!cart || !cart.items || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Cart is empty'
      });
    }

    // Calculate order total
    const productIds = cart.items.map(item => item.productId);
    const products = await Product.find({ 
      _id: { $in: productIds },
      isActive: true 
    });

    if (products.length !== productIds.length) {
      return res.status(400).json({
        success: false,
        error: 'Some products in cart are no longer available'
      });
    }

    // Create product lookup map and calculate total
    const productMap = new Map();
    products.forEach(product => {
      productMap.set(product._id.toString(), product);
    });

    let cartTotal = 0;
    const cartItems = [];

    for (const cartItem of cart.items) {
      const product = productMap.get(cartItem.productId.toString());

      if (!product) {
        return res.status(400).json({
          success: false,
          error: `Product ${cartItem.productId} not found`
        });
      }

      // Resolve the specific variation the cart item refers to. The Product
      // schema is variation-based: price/stock live on variations[], not at
      // the top level (reading product.price/product.stockQuantity yields
      // undefined → NaN amounts). Match by variationId first, then fall back
      // to condition/color, finally to the first variation.
      const variation = cartItem.variationId
        ? product.variations.find(v => v._id.toString() === cartItem.variationId)
        : (product.variations.find(v =>
          (!cartItem.condition || v.condition === cartItem.condition) &&
            (!cartItem.color || v.color === cartItem.color)
        ) || product.variations[0]);

      if (!variation) {
        return res.status(400).json({
          success: false,
          error: 'Selected variation no longer available'
        });
      }

      if (variation.stockQuantity < cartItem.quantity) {
        return res.status(400).json({
          success: false,
          error: `Insufficient stock for product ${product.name}`
        });
      }

      const unitPrice = variation.salePrice || variation.price;
      const itemTotal = unitPrice * cartItem.quantity;
      cartTotal += itemTotal;

      cartItems.push({
        productId: product._id,
        variationId: variation._id,
        sku: variation.sku,
        name: product.name,
        quantity: cartItem.quantity,
        unitPrice,
        totalPrice: itemTotal
      });
    }

    // Calculate shipping cost
    const ShippingMethod = (await import('../models/ShippingMethod.js')).default;
    const shippingMethod = await ShippingMethod.findOne({ 
      _id: shippingMethodId, 
      isActive: true 
    });

    if (!shippingMethod) {
      return res.status(400).json({
        success: false,
        error: 'Invalid shipping method'
      });
    }

    const calculation = shippingMethod.calculateCost({ items: cartItems, totalValue: cartTotal }, shippingAddress);
    if (calculation === null) {
      return res.status(400).json({
        success: false,
        error: 'Shipping method not available for this cart and address'
      });
    }

    const shippingCost = calculation.cost;
    const orderTotal = cartTotal + shippingCost;

    // Fraud assessment BEFORE money moves: a high-risk checkout never gets a
    // PayPal order to approve.
    const fraudData = validateFraudDetectionCookie(req);
    const fraudAssessment = assessOrderFraudRisk(fraudData, {
      totalPrice: orderTotal,
      shippingAddress: { addressLine1: shippingAddress.addressLine1, city: shippingAddress.city, postalCode: shippingAddress.postalCode }
    });
    if (fraudAssessment.riskLevel === 'high') {
      logPaymentEvent('fraud_detection_blocked', { stage: 'create_order', riskLevel: fraudAssessment.riskLevel, indicators: fraudAssessment.indicators, ip: fraudData.ip });
      return res.status(403).json({
        success: false,
        error: fraudAssessment.recommendation.message || 'Order could not be processed due to security concerns'
      });
    }

    // Create PayPal order request. SDK v1.x validates camelCase JS objects
    // (the SDK serializes to snake_case on the wire) — snake_case keys here
    // fail with ArgumentsValidationError before the request ever leaves.
    const orderRequest = {
      intent: 'CAPTURE',
      purchaseUnits: [{
        // Round-trips cart + shipping method to capture (create is stateless).
        // PayPal caps custom_id at 127 chars; compact keys keep it ~60.
        customId: JSON.stringify({ c: cart._id.toString(), s: shippingMethodId }),
        amount: {
          currencyCode: 'GBP',
          value: orderTotal.toFixed(2),
          breakdown: {
            itemTotal: {
              currencyCode: 'GBP',
              value: cartTotal.toFixed(2)
            },
            shipping: {
              currencyCode: 'GBP',
              value: shippingCost.toFixed(2)
            }
          }
        },
        items: cartItems.map(item => ({
          name: item.name,
          unitAmount: {
            currencyCode: 'GBP',
            value: item.unitPrice.toFixed(2)
          },
          quantity: item.quantity.toString()
        })),
        shipping: {
          name: {
            fullName: `${shippingAddress.firstName} ${shippingAddress.lastName}`
          },
          address: {
            addressLine1: shippingAddress.addressLine1,
            addressLine2: shippingAddress.addressLine2 || '',
            adminArea2: shippingAddress.city,
            adminArea1: shippingAddress.stateProvince,
            postalCode: shippingAddress.postalCode,
            countryCode: shippingAddress.country
          }
        }
      }],
      applicationContext: {
        brandName: 'Graphene Security',
        landingPage: 'NO_PREFERENCE',
        userAction: 'PAY_NOW',
        returnUrl: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/checkout/success`,
        cancelUrl: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/checkout`
      }
    };

    // Create PayPal order (idempotency key derived from the cart + quote)
    const quote = buildQuoteFromCart({ cart, lines: cartItems, shippingMethod, shippingCost, shippingAddress, billingAddress: req.body.billingAddress });
    let paypalOrder;
    try {
      const ordersController = paypalClient.ordersController;
      paypalOrder = await ordersController.createOrder({
        body: orderRequest,
        paypalRequestId: `create:${cart._id}:${quote.quoteId}`
      });
    } catch (paypalError) {
      // Handle PayPal API specific errors
      logError(paypalError, { context: 'paypal_api_error', orderRequest });
      return res.status(503).json({
        success: false,
        error: 'PayPal service is temporarily unavailable. Please try again later or use an alternative payment method.'
      });
    }

    // Persist the attempt (quote snapshot) so capture, webhooks and
    // reconciliation all validate against the same server-side truth.
    let attempt = null;
    try {
      attempt = await createAttempt({
        orderKind: 'store',
        ownerKey: ownerKeyFor(req),
        ownerType: req.user ? 'user' : 'guest',
        userId: req.user?._id || undefined,
        customerEmail: req.user?.email || (customerEmail || '').trim().toLowerCase() || undefined,
        method: 'paypal',
        environment: paypalEnvironment(),
        paypalOrderId: paypalOrder.result.id,
        quote
      });
      transitionVia(attempt, ['CREATING', 'AWAITING_CUSTOMER'], 'create_order');
      attempt.fraud = {
        riskLevel: fraudAssessment.riskLevel,
        indicators: fraudAssessment.indicators || [],
        deviceFingerprint: fraudData.deviceFingerprint?.substring(0, 16),
        ipAddress: fraudData.ip
      };
      await attempt.save();
    } catch (attemptError) {
      // Never block checkout on bookkeeping; capture falls back to the
      // legacy path (which builds the attempt from the PayPal order).
      logError(attemptError, { context: 'payment_attempt_create', paypalOrderId: paypalOrder.result.id });
    }

    res.json({
      success: true,
      data: {
        paypalOrderId: paypalOrder.result.id,
        ...(attempt ? { attemptId: attempt.attemptId } : {}),
        orderSummary: {
          cartTotal: cartTotal,
          shippingCost: shippingCost,
          orderTotal: orderTotal,
          currency: 'GBP',
          items: cartItems,
          shippingMethod: {
            id: shippingMethod._id,
            name: shippingMethod.name,
            cost: shippingCost
          },
          shippingAddress: shippingAddress
        },
        approvalUrl: paypalOrder.result.links.find(link => link.rel === 'approve')?.href
      }
    });

  } catch (error) {
    logError(error, { context: 'paypal_order_creation', cartId: req.body.cartId });
    res.status(500).json({
      success: false,
      error: 'Server error occurred while creating PayPal order'
    });
  }
};

// Capture PayPal payment
export const capturePayPalPayment = async (req, res) => {
  try {
    const { paypalOrderId, payerId } = req.body;

    if (!paypalOrderId) {
      return res.status(400).json({
        success: false,
        error: 'PayPal order ID is required'
      });
    }

    // Idempotency: a retry (double-click, success-page refresh) must neither
    // re-capture the payment nor duplicate the order.
    const existingOrder = await Order.exists({ 'paymentDetails.paypalOrderId': paypalOrderId })
      ? await Order.findOne({ 'paymentDetails.paypalOrderId': paypalOrderId }).lean()
      : null;
    let attempt = await PaymentAttempt.findOne({ paypalOrderId });

    if (existingOrder) {
      return res.json({
        success: true,
        data: {
          orderId: existingOrder._id,
          orderNumber: existingOrder.orderNumber,
          amount: existingOrder.totalAmount,
          customerEmail: existingOrder.customerEmail,
          isGuest: existingOrder.isGuest ?? false,
          paymentMethod: 'paypal',
          status: 'already_captured'
        }
      });
    }

    // Guest email guard — BEFORE money moves. Guests must have a receipt
    // address; PayPal payer data is sparse for some payment methods.
    const guestEmail = (req.body.customerEmail || '').trim().toLowerCase();
    if (!req.user && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail)) {
      return res.status(400).json({
        success: false,
        error: 'Email is required for guest checkout'
      });
    }

    // Ownership: the attempt belongs to this session (SAFE-01)
    try {
      assertAttemptOwnership(attempt, req);
    } catch (ownershipError) {
      logPaymentEvent('capture_ownership_denied', { paypalOrderId, attemptId: attempt?.attemptId });
      return res.status(ownershipError.status || 403).json({ success: false, error: ownershipError.message });
    }

    if (attempt) {
      if (attempt.state === 'COMPLETED') {
        const order = attempt.orderRef?.orderId ? await Order.findById(attempt.orderRef.orderId).lean() : null;
        return res.json({
          success: true,
          data: {
            orderId: order?._id, orderNumber: order?.orderNumber, amount: order?.totalAmount,
            customerEmail: order?.customerEmail, isGuest: order?.isGuest ?? false,
            paymentMethod: 'paypal', status: 'already_captured'
          }
        });
      }
      if (['PENDING', 'UNKNOWN', 'CAPTURING'].includes(attempt.state)) {
        return pendingResponse(res, attempt);
      }
      if (['DECLINED', 'EXPIRED', 'CANCELLED', 'EXCEPTION_HOLD'].includes(attempt.state)) {
        return res.status(409).json({
          success: false,
          error: attempt.state === 'EXCEPTION_HOLD'
            ? 'Your payment is being reviewed. Please contact support with your PayPal order ID.'
            : 'This payment can no longer be completed. Please return to the checkout and try again.',
          data: { status: attempt.state.toLowerCase(), attemptId: attempt.attemptId, paypalOrderId }
        });
      }
    }

    // Cart resolution and emptiness — BEFORE money moves.
    let cart;
    try {
      cart = await findOrCreateCart(req);
    } catch (cartError) {
      return res.status(400).json({
        success: false,
        error: cartError.message
      });
    }
    if (!cart || !cart.items || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Cart is empty'
      });
    }

    // Get PayPal client
    const paypalClient = getPayPalClient();
    if (!paypalClient) {
      return res.status(500).json({
        success: false,
        error: 'PayPal payment processing is not available'
      });
    }
    const ordersController = paypalClient.ordersController;

    if (!attempt) {
      // Legacy PayPal order (created before attempts existed): read it first,
      // build the quote from it, and only then capture.
      let paypalOrder;
      try {
        paypalOrder = (await ordersController.getOrder({ id: paypalOrderId })).result;
      } catch (paypalError) {
        logError(paypalError, { context: 'paypal_get_order_pre_capture', paypalOrderId });
        return res.status(503).json({
          success: false,
          error: 'PayPal service is temporarily unavailable. Please try again later or use an alternative payment method.'
        });
      }
      try {
        attempt = await buildLegacyAttempt({ req, cart, paypalOrder, guestEmail });
      } catch (legacyError) {
        logPaymentEvent('capture_precheck_rejected', { paypalOrderId, reason: legacyError.message });
        return res.status(legacyError.status || 409).json({
          success: false,
          error: legacyError.message,
          ...(legacyError.paypalOrderId ? { data: { paypalOrderId: legacyError.paypalOrderId } } : {})
        });
      }
    } else if (attempt.quote?.cartId && cart._id.toString() !== String(attempt.quote.cartId)) {
      // The cart changed between PayPal approval and capture — caught BEFORE
      // money moves now, with the basket intact.
      logPaymentEvent('capture_cart_mismatch', { stage: 'pre_capture', paypalOrderId, expectedCartId: String(attempt.quote.cartId), actualCartId: cart._id?.toString() });
      return res.status(409).json({
        success: false,
        error: 'Your cart changed after payment was approved. Please return to the checkout and try again.',
        data: { paypalOrderId }
      });
    }

    // Fraud assessment BEFORE money moves (re-checked here: the capture
    // request may come from a different session than the create).
    const fraudData = validateFraudDetectionCookie(req) || {};
    const fraudAssessment = assessOrderFraudRisk(fraudData, {
      totalPrice: attempt.quote.amountPence / 100,
      shippingAddress: attempt.quote.shippingAddress || {}
    }) || {};
    if (fraudAssessment.riskLevel === 'high') {
      logPaymentEvent('fraud_detection_blocked', { stage: 'capture_pre', paypalOrderId, riskLevel: 'high', indicators: fraudAssessment.indicators, ip: fraudData.ip });
      return res.status(403).json({
        success: false,
        error: fraudAssessment.recommendation?.message || 'Order could not be processed due to security concerns'
      });
    }
    attempt.fraud = attempt.fraud && attempt.fraud.riskLevel ? attempt.fraud : {
      riskLevel: fraudAssessment.riskLevel || 'unknown',
      indicators: fraudAssessment.indicators || [],
      deviceFingerprint: fraudData.deviceFingerprint?.substring(0, 16),
      ipAddress: fraudData.ip
    };

    // Stock availability BEFORE money moves
    try {
      await assertStockForQuote(attempt.quote);
    } catch (stockError) {
      transition(attempt, 'CANCELLED', 'stock_unavailable');
      await attempt.save();
      logPaymentEvent('capture_precheck_rejected', { stage: 'pre_capture', paypalOrderId, reason: 'stock_unavailable', productId: stockError.productId });
      return res.status(409).json({
        success: false,
        error: stockError.message,
        data: { status: 'stock_unavailable', attemptId: attempt.attemptId }
      });
    }

    if (attempt.state === 'AWAITING_CUSTOMER' || attempt.state === 'ACTION_REQUIRED') {
      transition(attempt, 'APPROVED', 'capture');
      await attempt.save();
    }

    const ctx = { userId: req.user?._id, payerId, fraudDetection: attempt.fraud || {} };
    const result = await runCapture({
      attempt,
      provider: paypalProvider(ordersController, ctx),
      paidTransition: storePaidTransition(ctx)
    });

    if (result.state === 'COMPLETED' && result.capture?.applied) {
      // Send the confirmation email now; a failure stays on the outbox for retry
      try {
        await processOutbox({ handlers: createStoreOutboxHandlers({ emailService }), limit: 10 });
      } catch (outboxError) {
        logError(outboxError, { context: 'outbox_after_capture', attemptId: attempt.attemptId });
      }
      const newOrder = await Order.findById(result.capture.orderId).lean();
      logPaymentEvent('capture_completed', { paypalOrderId, attemptId: attempt.attemptId, orderId: newOrder?._id, amount: attempt.quote.amountPence / 100 });
      return res.json({
        success: true,
        data: {
          orderId: newOrder?._id,
          orderNumber: newOrder?.orderNumber,
          amount: newOrder?.totalAmount,
          customerEmail: newOrder?.customerEmail,
          paymentMethod: 'paypal',
          status: 'captured'
        }
      });
    }
    if (result.state === 'DECLINED') {
      return res.status(402).json({
        success: false,
        error: 'Your payment was declined by PayPal. No money has been taken; your basket is kept so you can try another way to pay.',
        data: { status: 'declined', attemptId: attempt.attemptId, paypalOrderId }
      });
    }
    if (result.state === 'EXCEPTION_HOLD') {
      logPaymentEvent('capture_held', { paypalOrderId, attemptId: attempt.attemptId, reasons: result.capture?.reasons });
      return res.status(409).json({
        success: false,
        error: 'Your payment is being reviewed. Please contact support with your PayPal order ID.',
        data: { status: 'on_hold', attemptId: attempt.attemptId, paypalOrderId, ...(result.capture?.reasons ? { reasons: result.capture.reasons } : {}) }
      });
    }
    // UNKNOWN (timeout), PENDING, or a concurrent request already capturing
    logPaymentEvent('capture_unresolved', { paypalOrderId, attemptId: attempt.attemptId, state: result.state, error: result.error });
    return pendingResponse(res, attempt);

  } catch (error) {
    logError(error, { context: 'paypal_payment_capture', paypalOrderId: req.body?.paypalOrderId });
    res.status(error.status || 500).json({
      success: false,
      error: error.message || 'Server error occurred while capturing PayPal payment',
      ...(error.paypalOrderId ? { data: { paypalOrderId: error.paypalOrderId } } : {})
    });
  }
};

// PayPal webhook handler
export const handlePayPalWebhook = async (req, res) => {
  try {
    // Signature verification fails CLOSED: a forged "payment completed"
    // event must never mark an order paid.
    const verification = await verifyPayPalWebhookSignature({ headers: req.headers, event: req.body, webhookId: process.env.PAYPAL_WEBHOOK_ID });
    if (!verification.verified) {
      logError(new Error(verification.reason), { context: 'paypal_webhook_signature_rejected' });
      return res.status(401).json({ error: 'Webhook signature verification failed' });
    }

    const webhookEvent = req.body;
    // A real PayPal event always carries these; anything else is malformed and
    // is rejected without a retryable 5xx.
    if (!webhookEvent || typeof webhookEvent.id !== 'string' || !webhookEvent.id || typeof webhookEvent.event_type !== 'string' || !webhookEvent.event_type || !webhookEvent.resource || typeof webhookEvent.resource !== 'object') {
      logPaymentEvent('paypal_webhook_malformed', { id: webhookEvent?.id, eventType: webhookEvent?.event_type });
      return res.status(400).json({ error: 'Malformed webhook event' });
    }
    const eventType = webhookEvent.event_type;
    logPaymentEvent('paypal_webhook_received', { eventType, eventId: webhookEvent.id });

    // Durably accept the event before acknowledging it (HOOK-05: a storage
    // failure returns a retryable 500 so PayPal redelivers).
    let recorded;
    try {
      recorded = await recordVerifiedEvent({ environment: paypalEnvironment(), webhookId: process.env.PAYPAL_WEBHOOK_ID, event: webhookEvent });
    } catch (storageError) {
      logError(storageError, { context: 'paypal_webhook_inbox_store', eventType });
      return res.status(500).json({ error: 'Webhook could not be stored' });
    }
    if (recorded.duplicate) {
      logPaymentEvent('paypal_webhook_duplicate_ignored', { eventType, eventId: webhookEvent.id });
      return res.status(200).json({ received: true });
    }

    const paypalClient = getPayPalClient();
    const getOrder = async (id) => {
      if (!paypalClient) throw new Error('PayPal client unavailable');
      return paypalClient.ordersController.getOrder({ id });
    };
    let outcome;
    try {
      outcome = await processInboxEvent(recorded.doc, { getOrder, paidTransition: storePaidTransition({}) });
    } catch (processingError) {
      logError(processingError, { context: 'paypal_webhook_processing', eventType, eventId: webhookEvent.id });
      // Stored and acknowledged; reconciliation retries failed events
      return res.status(200).json({ received: true });
    }
    if (outcome?.applied?.applied) {
      try { await processOutbox({ handlers: createStoreOutboxHandlers({ emailService }), limit: 10 }); } catch (outboxError) { logError(outboxError, { context: 'outbox_after_webhook' }); }
    }
    if (outcome?.state === 'quarantined') {
      logPaymentEvent('paypal_webhook_quarantined', { eventType, eventId: webhookEvent.id, orderId: recorded.doc.relatedOrderId, captureId: recorded.doc.resourceId });
    }

    res.status(200).json({ received: true });
  } catch (error) {
    logError(error, { context: 'paypal_webhook_processing' });
    res.status(500).json({ error: 'Webhook processing failed' });
  }
};
