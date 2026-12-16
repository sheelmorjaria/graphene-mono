// Store (handset) checkout bound to the shared payment core.
//
// createPayPalOrder takes an immutable quote snapshot (items, prices in pence,
// shipping, address) into a PaymentAttempt BEFORE the customer is sent to
// PayPal. capturePayPalPayment then runs through runCapture: the PayPal order
// is captured with a persisted request key, the capture is validated against
// the quote, and the paid transition below creates the Order, decrements
// stock and clears the cart inside ONE transaction, enqueueing the
// confirmation email on the outbox so it is sent after commit and retried
// if the mail service is down.

import mongoose from 'mongoose';
import Order from '../../models/Order.js';
import Product from '../../models/Product.js';
import Cart from '../../models/Cart.js';
import { fromPence, toPence, sumPence, assertPositivePence } from '../../utils/money.js';
import { logError } from '../../utils/logger.js';

const { Types } = mongoose;

/** Who owns a store checkout: the account, or the guest cart session. */
export const ownerKeyFor = (req) => (req.user?._id ? `user:${req.user._id}` : `cart:${req.cookies?.cartSessionId || ''}`);

export const assertAttemptOwnership = (attempt, req) => {
  if (!attempt) return;
  const key = ownerKeyFor(req);
  if (attempt.ownerKey !== key) {
    const error = new Error('This payment does not belong to your session');
    error.status = 403;
    throw error;
  }
};

/**
 * Build the quote snapshot from server-side truth. `lines` are the enriched
 * cart lines the create-order path already computes (catalog price per
 * variation); shippingCost is in pounds from ShippingMethod.calculateCost.
 */
export const buildQuoteFromCart = ({ cart, lines, shippingMethod, shippingCost, shippingAddress, billingAddress, ttlMs = 30 * 60 * 1000 }) => {
  const items = lines.map((line) => ({
    productId: line.productId,
    variationId: line.variationId,
    name: line.name,
    sku: line.sku,
    quantity: line.quantity,
    unitPricePence: toPence(line.unitPrice)
  }));
  const itemTotal = sumPence(items.map((i) => i.unitPricePence * i.quantity));
  const shipping = toPence(shippingCost ?? 0);
  const amountPence = itemTotal + shipping;
  assertPositivePence(amountPence);
  const quote = {
    quoteId: `q_${new Types.ObjectId().toString()}`,
    revision: 1,
    currency: 'GBP',
    amountPence,
    breakdownPence: { itemTotal, shipping, tax: 0, discount: 0 },
    cartId: cart._id,
    shippingMethodId: shippingMethod?._id,
    shippingMethodName: shippingMethod?.name,
    shippingAddress,
    billingAddress: billingAddress || shippingAddress,
    items,
    expiresAt: new Date(Date.now() + ttlMs)
  };
  return quote;
};

const pounds = (pence) => Number(fromPence(pence));

/** Pre-money stock check: every quoted line must still be available. */
export const assertStockForQuote = async (quote) => {
  for (const item of quote.items) {
    const product = await Product.findOne({ _id: item.productId, 'variations._id': item.variationId }).select('variations.$');
    const variation = product?.variations?.[0];
    if (!variation || (variation.stockQuantity ?? 0) < item.quantity) {
      const error = new Error('An item in your cart is no longer available in that quantity');
      error.status = 409;
      error.code = 'STOCK_UNAVAILABLE';
      error.productId = String(item.productId);
      throw error;
    }
  }
};

class PaidTransitionError extends Error {
  constructor(message, { reason, cause } = {}) {
    super(message);
    this.name = 'PaidTransitionError';
    this.reason = reason;
    this.cause = cause;
  }
}

const shippingAddressFrom = (source, fallbackName = 'Customer') => ({
  fullName: source?.fullName || source?.name?.fullName || fallbackName,
  addressLine1: source?.addressLine1 || source?.address?.addressLine1 || 'Address Line 1',
  addressLine2: source?.addressLine2 || source?.address?.addressLine2 || '',
  city: source?.city || source?.address?.adminArea2 || 'City',
  stateProvince: source?.stateProvince || source?.address?.adminArea1 || 'State',
  postalCode: source?.postalCode || source?.address?.postalCode || '00000',
  country: source?.country || source?.address?.countryCode || 'GB',
  phoneNumber: source?.phoneNumber || ''
});

/**
 * The paid transition for a store attempt. Runs inside the processor's
 * transaction. Creates the Order from the quote snapshot (never from
 * today's catalogue price), decrements stock with a hard floor at zero,
 * clears the cart and enqueues the confirmation email.
 */
export const storePaidTransition = (ctx = {}) => async (session, { attempt, capture }) => {
  const { quote } = attempt;
  const payer = ctx.payer || capture?.payer || null;

  // Stock with a floor: the filter includes the availability condition so a
  // concurrent sale cannot drive stock negative; 0 modified = unavailable.
  for (const item of quote.items) {
    // The availability condition lives in the filter ($elemMatch), so the
    // decrement only lands when the quoted quantity is actually there.
    const result = await Product.updateOne(
      { _id: item.productId, variations: { $elemMatch: { _id: item.variationId, stockQuantity: { $gte: item.quantity } } } },
      { $inc: { 'variations.$.stockQuantity': -item.quantity } },
      { session }
    );
    if (result.modifiedCount === 0) {
      logError(new Error('insufficient stock'), { context: 'store_paid_transition', productId: String(item.productId), attemptId: attempt.attemptId });
      throw new PaidTransitionError('Order could not be fulfilled: stock unavailable after payment', { reason: 'STOCK_UNAVAILABLE' });
    }
  }

  // Enrich lines from the catalogue (sku/condition/colour/storage/image) —
  // best effort; the quoted price is what was charged and what is recorded.
  const items = await Promise.all(quote.items.map(async (item) => {
    const base = {
      productId: item.productId,
      productName: item.name,
      variationId: String(item.variationId),
      sku: item.sku,
      quantity: item.quantity,
      unitPrice: pounds(item.unitPricePence),
      totalPrice: pounds(item.unitPricePence * item.quantity)
    };
    try {
      const product = await Product.findById(item.productId).select('name slug images variations').session(session);
      const variation = product?.variations?.find((v) => v._id.equals(item.variationId));
      if (variation) {
        base.sku = variation.sku;
        base.condition = variation.condition;
        base.color = variation.color;
        base.storage = variation.storage;
        base.productImage = variation.images?.[0] || product.images?.[0] || null;
        base.productSlug = product.slug;
      }
    } catch {
      // enrichment only
    }
    return base;
  }));

  const shippingAddress = shippingAddressFrom(quote.shippingAddress, attempt.customerEmail || 'Customer');
  const billingAddress = quote.billingAddress ? shippingAddressFrom(quote.billingAddress, shippingAddress.fullName) : shippingAddress;
  const shippingMethod = {
    id: quote.shippingMethodId || new Types.ObjectId(),
    name: quote.shippingMethodName || 'Standard Shipping',
    cost: pounds(quote.breakdownPence.shipping)
  };

  const order = new Order({
    userId: ctx.userId || attempt.userId || null,
    isGuest: !(ctx.userId || attempt.userId),
    customerEmail: attempt.customerEmail || payer?.emailAddress,
    items,
    subtotal: pounds(quote.breakdownPence.itemTotal),
    shipping: pounds(quote.breakdownPence.shipping),
    tax: pounds(quote.breakdownPence.tax || 0),
    totalAmount: pounds(quote.amountPence),
    paymentMethod: { type: 'paypal', name: 'PayPal' },
    paymentDetails: {
      paypalOrderId: attempt.paypalOrderId,
      paypalPaymentId: capture.id,
      paypalPayerId: ctx.payerId || payer?.payerId,
      paypalTransactionId: capture.id,
      paypalPayerEmail: payer?.emailAddress,
      transactionId: capture.id
    },
    paymentStatus: 'completed',
    status: 'processing',
    shippingAddress,
    billingAddress,
    shippingMethod,
    fraudDetection: ctx.fraudDetection || attempt.fraud || { riskLevel: 'unknown', indicators: [] },
    paymentAttemptId: attempt.attemptId
  });
  const orderCount = await Order.countDocuments({}).session(session);
  order.orderNumber = `ORD${Date.now()}${(orderCount + 1).toString().padStart(4, '0')}`;
  await order.save({ session });

  if (quote.cartId) {
    await Cart.updateOne({ _id: quote.cartId }, { $set: { items: [], totalItems: 0, totalAmount: 0 } }, { session });
  }

  return {
    orderId: order._id,
    effects: [{
      effectType: 'order_confirmation_email',
      key: `order_confirmation_email:${order._id}`,
      payload: { orderId: order._id, orderNumber: order.orderNumber }
    }]
  };
};

/** Outbox handlers: each must be idempotent on its task key. */
export const createStoreOutboxHandlers = ({ emailService }) => ({
  order_confirmation_email: async (task) => {
    const order = await Order.findById(task.payload.orderId);
    if (!order) throw new Error(`order ${task.payload.orderId} not found for confirmation email`);
    await emailService.sendOrderConfirmationEmail(order);
  }
});

export { PaidTransitionError };
