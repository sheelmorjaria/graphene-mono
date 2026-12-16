import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

// --- Mock PayPal SDK (getPayPalClient instantiates Client from this) ---
// Use vi.hoisted so the mock fns are available to both the (hoisted) vi.mock
// factory and the rest of the test file. Build the client lazily inside the
// Client factory to avoid TDZ self-references.
const paypal = vi.hoisted(() => ({
  createOrder: vi.fn(),
  captureOrder: vi.fn(),
  getOrder: vi.fn()
}));

vi.mock('@paypal/paypal-server-sdk', () => ({
  // Must use real `function`s so `new Client(...)` / `new OrdersController(...)`
  // are detected by vitest. Mirrors the SDK v1.x layout: Client is a plain
  // transport; controllers are standalone classes constructed with the client.
  Client: vi.fn(function () {
    return {};
  }),
  OrdersController: vi.fn(function () {
    return {
      createOrder: paypal.createOrder,
      captureOrder: paypal.captureOrder,
      getOrder: paypal.getOrder
    };
  }),
  PaymentsController: vi.fn(function () {
    return {};
  }),
  Environment: {
    Sandbox: 'sandbox',
    Production: 'live'
  }
}));
vi.mock('../../services/paypalWebhookVerificationService.js', () => ({
  verifyPayPalWebhookSignature: vi.fn().mockResolvedValue({ verified: true })
}));

const { createOrder, captureOrder, getOrder } = paypal;
const core = await import('../../services/payments/paymentProcessor.js');
const store = await import('../../services/payments/storeCheckout.js');
const { createAttempt, runCapture, processOutbox } = core;
const { assertStockForQuote, storePaidTransition } = store;
const PaymentAttemptMock = (await import('../../models/PaymentAttempt.js')).default;

// --- Mock models ---
// Shared payment core: the controller is tested as a contract over it here;
// the core's own behaviour is covered against real persistence in
// services/payments/__tests__/*.integration.test.js.
vi.mock('../../models/PaymentAttempt.js', () => ({
  default: { findOne: vi.fn(), findById: vi.fn(), findOneAndUpdate: vi.fn(), create: vi.fn() }
}));
vi.mock('../../services/payments/paymentProcessor.js', async (importActual) => ({
  ...(await importActual()),
  createAttempt: vi.fn(),
  runCapture: vi.fn(),
  processOutbox: vi.fn().mockResolvedValue([])
}));
vi.mock('../../services/payments/storeCheckout.js', async (importActual) => ({
  ...(await importActual()),
  assertStockForQuote: vi.fn().mockResolvedValue(true),
  storePaidTransition: vi.fn(() => vi.fn().mockResolvedValue({ orderId: 'order1', effects: [] })),
  createStoreOutboxHandlers: vi.fn(() => ({}))
}));
vi.mock('../../services/payments/webhookInbox.js', () => ({
  recordVerifiedEvent: vi.fn().mockResolvedValue({ doc: {}, duplicate: false }),
  processInboxEvent: vi.fn().mockResolvedValue({ state: 'ignored' })
}));

vi.mock('../../models/Cart.js', () => {
  const CartMock = vi.fn();
  CartMock.findByUserId = vi.fn();
  CartMock.findBySessionId = vi.fn();
  return { default: CartMock };
});

vi.mock('../../models/Product.js', () => ({
  default: {
    find: vi.fn(),
    findById: vi.fn(),
    updateOne: vi.fn()
  }
}));

vi.mock('../../models/Order.js', () => {
  // Constructor that supports `new Order(data)` with a save() returning this.
  // Records instances so tests can assert on the persisted order data.
  function OrderMock(data) {
    Object.assign(this, data);
    OrderMock.instances.push(this);
    this.save = vi.fn().mockResolvedValue(this);
  }
  OrderMock.instances = [];
  OrderMock.findOne = vi.fn();
  OrderMock.findById = vi.fn();
  OrderMock.exists = vi.fn();
  OrderMock.countDocuments = vi.fn();
  return { default: OrderMock };
});

vi.mock('../../models/PaymentGateway.js', () => ({
  default: {
    find: vi.fn()
  }
}));

// ShippingMethod is dynamically imported; mock it via factory returning
// a default with a chainable findOne.
vi.mock('../../models/ShippingMethod.js', () => ({
  default: {
    findOne: vi.fn()
  }
}));

vi.mock('../../services/fraudDetectionService.js', () => ({
  validateFraudDetectionCookie: vi.fn(),
  assessOrderFraudRisk: vi.fn()
}));

vi.mock('../../services/emailService.js', () => ({
  default: {
    sendOrderConfirmationEmail: vi.fn()
  }
}));

// mongoose is mocked globally by setup.vitest.js; we override startSession
// so the returned session exposes withTransaction + endSession.
import mongoose from 'mongoose';

// Import controller AFTER mocks are registered
import {
  getPaymentMethods,
  createPayPalOrder,
  capturePayPalPayment,
  handlePayPalWebhook
} from '../paymentController.js';

import Cart from '../../models/Cart.js';
import Product from '../../models/Product.js';
import Order from '../../models/Order.js';
import PaymentGateway from '../../models/PaymentGateway.js';
import ShippingMethod from '../../models/ShippingMethod.js';
import emailService from '../../services/emailService.js';
import {
  validateFraudDetectionCookie,
  assessOrderFraudRisk
} from '../../services/fraudDetectionService.js';

// ---------- helpers ----------
const shippingAddress = {
  firstName: 'Jane',
  lastName: 'Doe',
  addressLine1: '1 Main St',
  city: 'London',
  stateProvince: 'ENG',
  postalCode: 'W1 1AA',
  country: 'GB'
};

// Chainable query helper for a single resolved value (findOne-style)
const chain = (value) => ({
  populate: vi.fn().mockReturnThis(),
  sort: vi.fn().mockReturnThis(),
  lean: vi.fn().mockResolvedValue(value),
  then: undefined
});

describe('paymentController - unit tests', () => {
  let req, res;
  const savedEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();

    // PayPal client available by default
    process.env.PAYPAL_CLIENT_ID = 'test-client-id';
    process.env.PAYPAL_CLIENT_SECRET = 'test-client-secret';
    process.env.PAYPAL_ENVIRONMENT = 'sandbox';

    req = {
      user: { _id: 'user123', email: 'user@example.com' },
      body: {},
      params: {},
      cookies: {}
    };

    res = {
      json: vi.fn().mockReturnThis(),
      status: vi.fn().mockReturnThis()
    };

    // Fraud cookie present and low risk unless a test says otherwise
    validateFraudDetectionCookie.mockReturnValue({ ip: '1.2.3.4', deviceFingerprint: 'abc' });
    assessOrderFraudRisk.mockReturnValue({ riskLevel: 'low', indicators: [] });

    // Ensure mongoose.startSession returns a session with withTransaction
    // (the global mock's bare startSession omits it).
    const session = {
      withTransaction: vi.fn(async (fn) => fn(session)),
      endSession: vi.fn().mockResolvedValue(undefined),
      startTransaction: vi.fn(),
      commitTransaction: vi.fn(),
      abortTransaction: vi.fn()
    };
    mongoose.startSession = vi.fn().mockResolvedValue(session);
  });

  afterEach(() => {
    // restore env without mutating object identity weirdly
    process.env.PAYPAL_CLIENT_ID = savedEnv.PAYPAL_CLIENT_ID;
    process.env.PAYPAL_CLIENT_SECRET = savedEnv.PAYPAL_CLIENT_SECRET;
    process.env.PAYPAL_ENVIRONMENT = savedEnv.PAYPAL_ENVIRONMENT;
  });

  // ---------- getPaymentMethods ----------
  describe('getPaymentMethods', () => {
    it('returns enabled, properly-configured payment methods', async () => {
      const gateway = {
        provider: 'PAYPAL',
        name: 'PayPal',
        description: 'Pay with PayPal',
        customerMessage: 'Pay via PayPal',
        isEnabled: true,
        isProperlyConfigured: vi.fn().mockReturnValue(true)
      };
      // find() returns a chainable with .sort()
      const sortedChain = {
        sort: vi.fn().mockResolvedValue([gateway])
      };
      PaymentGateway.find.mockReturnValue(sortedChain);

      await getPaymentMethods(req, res);

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        data: {
          paymentMethods: [
            expect.objectContaining({
              id: 'paypal',
              type: 'paypal',
              name: 'PayPal',
              enabled: true
            })
          ]
        }
      });
    });

    it('filters out gateways that are not properly configured', async () => {
      const gateways = [
        {
          provider: 'PAYPAL',
          name: 'PayPal',
          description: 'desc',
          customerMessage: 'msg',
          isEnabled: true,
          isProperlyConfigured: vi.fn().mockReturnValue(true)
        },
        {
          provider: 'STRIPE',
          name: 'Stripe',
          description: 'desc2',
          customerMessage: 'msg2',
          isEnabled: true,
          isProperlyConfigured: vi.fn().mockReturnValue(false)
        }
      ];
      PaymentGateway.find.mockReturnValue({
        sort: vi.fn().mockResolvedValue(gateways)
      });

      await getPaymentMethods(req, res);

      const call = res.json.mock.calls[0][0];
      expect(call.data.paymentMethods).toHaveLength(1);
      expect(call.data.paymentMethods[0].id).toBe('paypal');
    });

    it('uses customerMessage fallback to description', async () => {
      const gateway = {
        provider: 'PAYPAL',
        name: 'PayPal',
        description: 'fallback-desc',
        customerMessage: null,
        isEnabled: true,
        isProperlyConfigured: vi.fn().mockReturnValue(true)
      };
      PaymentGateway.find.mockReturnValue({
        sort: vi.fn().mockResolvedValue([gateway])
      });

      await getPaymentMethods(req, res);

      const method = res.json.mock.calls[0][0].data.paymentMethods[0];
      expect(method.description).toBe('fallback-desc');
    });

    it('returns 500 on server error', async () => {
      PaymentGateway.find.mockReturnValue({
        sort: vi.fn().mockRejectedValue(new Error('DB down'))
      });

      await getPaymentMethods(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'Server error occurred while fetching payment methods'
      });
    });
  });

  // ---------- createPayPalOrder ----------
  describe('createPayPalOrder', () => {
    const productId = '507f1f77bcf86cd799439011';
    const variationId = '507f1f77bcf86cd799439012';

    const buildCart = (overrides = {}) => ({
      _id: 'cart1',
      userId: 'user123',
      items: [
        {
          productId: { toString: () => productId },
          variationId,
          quantity: 2
        }
      ],
      ...overrides
    });

    const buildProducts = () => [
      {
        _id: { toString: () => productId },
        name: 'Pixel 8',
        variations: [
          {
            _id: { toString: () => variationId },
            condition: 'new',
            color: 'black',
            price: 99.99,
            stockQuantity: 10
          }
        ]
      }
    ];

    const setupHappyPath = () => {
      const cart = buildCart();
      Cart.findByUserId.mockResolvedValue(cart);
      Product.find.mockResolvedValue(buildProducts());

      const shippingMethod = {
        _id: 'ship1',
        name: 'Standard',
        calculateCost: vi.fn().mockReturnValue({ cost: 5.99 })
      };
      ShippingMethod.findOne.mockReturnValue({
        sort: vi.fn().mockResolvedValue(shippingMethod)
      });
      // Actually findOne returns a chain that resolves the doc directly;
      // controller does `await ShippingMethod.findOne({...})`. Provide a thenable.
      ShippingMethod.findOne.mockResolvedValue(shippingMethod);

      createOrder.mockResolvedValue({
        result: {
          id: 'PAYPAL-ORDER-1',
          links: [
            { rel: 'approve', href: 'https://paypal.approve/url' },
            { rel: 'self', href: 'https://paypal.self/url' }
          ]
        }
      });

      return { cart, shippingMethod };
    };

    it('creates a PayPal order on happy path (variation-based pricing)', async () => {
      const { shippingMethod } = setupHappyPath();
      req.body = { shippingAddress, shippingMethodId: 'ship1' };

      await createPayPalOrder(req, res);

      expect(createOrder).toHaveBeenCalledTimes(1);
      const call = res.json.mock.calls[0][0];
      expect(call.success).toBe(true);
      expect(call.data.paypalOrderId).toBe('PAYPAL-ORDER-1');
      expect(call.data.approvalUrl).toBe('https://paypal.approve/url');
      // 2 units @ 99.99 = 199.98, shipping 5.99 => 205.97
      expect(call.data.orderSummary.cartTotal).toBeCloseTo(199.98);
      expect(call.data.orderSummary.shippingCost).toBeCloseTo(5.99);
      expect(call.data.orderSummary.orderTotal).toBeCloseTo(205.97);
      expect(call.data.orderSummary.items[0].unitPrice).toBeCloseTo(99.99);
    });

    it('uses salePrice when present', async () => {
      setupHappyPath();
      const products = buildProducts();
      products[0].variations[0].salePrice = 79.99;
      Product.find.mockResolvedValue(products);

      req.body = { shippingAddress, shippingMethodId: 'ship1' };
      await createPayPalOrder(req, res);

      const item = res.json.mock.calls[0][0].data.orderSummary.items[0];
      expect(item.unitPrice).toBeCloseTo(79.99);
    });

    it('threads cartId + shippingMethodId through purchase_unit custom_id', async () => {
      const { cart } = setupHappyPath();
      req.body = { shippingAddress, shippingMethodId: 'ship1' };

      await createPayPalOrder(req, res);

      expect(createOrder).toHaveBeenCalledTimes(1);
      const request = createOrder.mock.calls[0][0].body || createOrder.mock.calls[0][0];
      const customId = request.purchaseUnits[0].customId;

      // PayPal caps custom_id at 127 characters
      expect(customId.length).toBeLessThanOrEqual(127);

      const parsed = JSON.parse(customId);
      expect(parsed.c).toBe(cart._id);
      expect(parsed.s).toBe('ship1');
    });

    it('returns 500 when PayPal client unavailable', async () => {
      delete process.env.PAYPAL_CLIENT_ID;
      delete process.env.PAYPAL_CLIENT_SECRET;
      req.body = { shippingAddress, shippingMethodId: 'ship1' };

      await createPayPalOrder(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'PayPal payment processing is not available'
      });
    });

    it('returns 400 when shippingAddress or shippingMethodId missing', async () => {
      req.body = { shippingAddress }; // missing shippingMethodId
      await createPayPalOrder(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'Shipping address and shipping method are required'
      });
    });

    it('returns 400 when cart lookup throws (no session)', async () => {
      req.user = null; // guest
      req.cookies = {}; // no cartSessionId
      req.body = { shippingAddress, shippingMethodId: 'ship1' };

      await createPayPalOrder(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'No cart session found'
      });
    });

    it('returns 400 when cart is empty', async () => {
      Cart.findByUserId.mockResolvedValue({ ...buildCart(), items: [] });
      req.body = { shippingAddress, shippingMethodId: 'ship1' };

      await createPayPalOrder(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'Cart is empty'
      });
    });

    it('returns 400 when some products no longer available', async () => {
      Cart.findByUserId.mockResolvedValue(buildCart());
      Product.find.mockResolvedValue([]); // none returned

      req.body = { shippingAddress, shippingMethodId: 'ship1' };
      await createPayPalOrder(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'Some products in cart are no longer available'
      });
    });

    it('returns 400 when variation cannot be resolved (no variations)', async () => {
      Cart.findByUserId.mockResolvedValue(buildCart());
      Product.find.mockResolvedValue([
        { _id: { toString: () => productId }, name: 'Pixel 8', variations: [] }
      ]);

      req.body = { shippingAddress, shippingMethodId: 'ship1' };
      await createPayPalOrder(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'Selected variation no longer available'
      });
    });

    it('returns 400 for insufficient stock', async () => {
      Cart.findByUserId.mockResolvedValue(
        buildCart({ items: [{ productId: { toString: () => productId }, variationId, quantity: 50 }] })
      );
      const products = buildProducts();
      products[0].variations[0].stockQuantity = 10;
      Product.find.mockResolvedValue(products);

      req.body = { shippingAddress, shippingMethodId: 'ship1' };
      await createPayPalOrder(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      const err = res.json.mock.calls[0][0];
      expect(err.error).toMatch(/Insufficient stock/);
    });

    it('returns 400 when shipping method invalid (not found)', async () => {
      Cart.findByUserId.mockResolvedValue(buildCart());
      Product.find.mockResolvedValue(buildProducts());
      ShippingMethod.findOne.mockResolvedValue(null);

      req.body = { shippingAddress, shippingMethodId: 'ship1' };
      await createPayPalOrder(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'Invalid shipping method'
      });
    });

    it('returns 400 when shipping cost calculation returns null', async () => {
      Cart.findByUserId.mockResolvedValue(buildCart());
      Product.find.mockResolvedValue(buildProducts());
      ShippingMethod.findOne.mockResolvedValue({
        _id: 'ship1',
        name: 'Standard',
        calculateCost: vi.fn().mockReturnValue(null)
      });

      req.body = { shippingAddress, shippingMethodId: 'ship1' };
      await createPayPalOrder(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'Shipping method not available for this cart and address'
      });
    });

    it('returns 503 when PayPal createOrder throws', async () => {
      setupHappyPath();
      createOrder.mockRejectedValue(new Error('PayPal down'));

      req.body = { shippingAddress, shippingMethodId: 'ship1' };
      await createPayPalOrder(req, res);

      expect(res.status).toHaveBeenCalledWith(503);
      expect(res.json.mock.calls[0][0].success).toBe(false);
    });

    it('returns 500 on unexpected server error', async () => {
      // Cart resolves so findOrCreateCart succeeds; Product.find throws to
      // reach the outer catch (500 path).
      Cart.findByUserId.mockResolvedValue(buildCart());
      Product.find.mockRejectedValue(new Error('DB exploded'));
      req.body = { shippingAddress, shippingMethodId: 'ship1' };

      await createPayPalOrder(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        error: 'Server error occurred while creating PayPal order'
      });
    });
  });

  // ---------- capturePayPalPayment ----------
  describe('capturePayPalPayment', () => {
    // The controller is tested as a contract over the shared payment core
    // (mocked here); the core's own behaviour — ledger gate, idempotency,
    // races, reconciliation — is covered against real persistence in
    // services/payments/__tests__/*.integration.test.js.
    const PRODUCT_ID = '507f1f77bcf86cd799439011';
    const VARIATION_ID = '507f1f77bcf86cd799439012';

    const buildPayPalOrder = (overrides = {}) => ({
      result: {
        id: 'PAYPAL-ORDER-1',
        status: 'APPROVED',
        payer: { emailAddress: 'payer@example.com' },
        purchaseUnits: [{
          customId: JSON.stringify({ c: 'cart1', s: 'ship1' }),
          amount: { currencyCode: 'GBP', value: '205.97', breakdown: { itemTotal: { value: '199.98' }, shipping: { value: '5.99' } } },
          shipping: { name: { fullName: 'Jane Doe' }, address: { addressLine1: '1 Main St', adminArea2: 'London', adminArea1: 'ENG', postalCode: 'W1 1AA', countryCode: 'GB' } },
          payments: { captures: [{ id: 'CAPTURE-1', status: 'COMPLETED', amount: { currencyCode: 'GBP', value: '205.97' } }] }
        }],
        ...overrides
      }
    });

    const fakeAttempt = (over = {}) => ({
      attemptId: 'att-1',
      state: 'AWAITING_CUSTOMER',
      paypalOrderId: 'PAYPAL-ORDER-1',
      ownerKey: 'user:user123',
      customerEmail: 'user@example.com',
      environment: 'sandbox',
      orderKind: 'store',
      orderRef: {},
      fraud: { riskLevel: 'low', indicators: [] },
      quote: {
        quoteId: 'q_1', revision: 1, currency: 'GBP', amountPence: 20597,
        breakdownPence: { itemTotal: 19998, shipping: 599, tax: 0, discount: 0 },
        cartId: 'cart1', shippingMethodId: 'ship1',
        items: [{ productId: PRODUCT_ID, variationId: VARIATION_ID, quantity: 2, unitPricePence: 9999, name: 'Pixel 8', sku: 'PIX-8' }],
        shippingAddress: { addressLine1: '1 Main St', city: 'London', postalCode: 'W1 1AA' },
        expiresAt: new Date(Date.now() + 60_000)
      },
      history: [],
      save: vi.fn().mockResolvedValue(true),
      ...over
    });

    const cart = () => ({
      _id: 'cart1', userId: 'user123',
      items: [{ productId: PRODUCT_ID, variationId: VARIATION_ID, productName: 'Pixel 8', productSlug: 'pixel-8', quantity: 2, unitPrice: 99.99 }],
      save: vi.fn().mockResolvedValue(true)
    });

    const setupHappyPath = () => {
      validateFraudDetectionCookie.mockReturnValue({ ip: '1.2.3.4', deviceFingerprint: 'abc' });
      assessOrderFraudRisk.mockReturnValue({ riskLevel: 'low', indicators: [] });
      Cart.findByUserId.mockResolvedValue(cart());
      Product.findById.mockReturnValue({
        select: vi.fn().mockResolvedValue({
          _id: PRODUCT_ID, name: 'Pixel 8', slug: 'pixel-8',
          variations: [{ _id: VARIATION_ID, sku: 'PIX-8', salePrice: 99.99, price: 99.99, stockQuantity: 10, condition: 'good', color: 'Obsidian', storage: '128GB' }]
        })
      });
      Order.exists.mockResolvedValue(null);
      Order.findById.mockReturnValue({ lean: vi.fn().mockResolvedValue({ _id: 'order1', orderNumber: 'ORD-1', customerEmail: 'user@example.com', totalAmount: 205.97, isGuest: false }) });
      PaymentAttemptMock.findOne.mockResolvedValue(null);
      getOrder.mockResolvedValue(buildPayPalOrder());
      createAttempt.mockImplementation(async (data) => fakeAttempt({ ...data, state: 'NEW' }));
      runCapture.mockResolvedValue({ state: 'COMPLETED', capture: { applied: true, orderId: 'order1' } });
      processOutbox.mockResolvedValue([]);
      assertStockForQuote.mockResolvedValue(true);
      storePaidTransition.mockImplementation(() => vi.fn().mockResolvedValue({ orderId: 'order1', effects: [] }));
    };

    it('captures through the shared core and returns the order on the happy path', async () => {
      setupHappyPath();
      req.body = { paypalOrderId: 'PAYPAL-ORDER-1', payerId: 'PAYER1' };

      await capturePayPalPayment(req, res);

      expect(res.status).not.toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({ success: true, data: { orderId: 'order1', orderNumber: 'ORD-1', amount: 205.97, customerEmail: 'user@example.com', paymentMethod: 'paypal', status: 'captured' } });
      expect(runCapture).toHaveBeenCalledTimes(1);
      const [{ attempt, provider, paidTransition }] = runCapture.mock.calls[0];
      expect(attempt.state).toBe('APPROVED');
      expect(attempt.quote.amountPence).toBe(20597);
      expect(typeof paidTransition).toBe('function');
      // The provider adapter forwards the persisted request key to PayPal
      captureOrder.mockResolvedValue(buildPayPalOrder({ status: 'COMPLETED' }));
      await provider.captureOrder('PAYPAL-ORDER-1', { requestKey: 'capture:att-1' });
      expect(captureOrder).toHaveBeenCalledWith({ id: 'PAYPAL-ORDER-1', paypalRequestId: 'capture:att-1' });
    });

    it('uses the persisted attempt (no PayPal re-read) when one exists for the order', async () => {
      setupHappyPath();
      PaymentAttemptMock.findOne.mockResolvedValue(fakeAttempt());
      req.body = { paypalOrderId: 'PAYPAL-ORDER-1', payerId: 'PAYER1' };

      await capturePayPalPayment(req, res);

      expect(getOrder).not.toHaveBeenCalled();
      expect(createAttempt).not.toHaveBeenCalled();
      expect(runCapture.mock.calls[0][0].attempt.attemptId).toBe('att-1');
      expect(res.json.mock.calls[0][0].data.status).toBe('captured');
    });

    it('returns already_captured from the attempt without re-capturing', async () => {
      setupHappyPath();
      PaymentAttemptMock.findOne.mockResolvedValue(fakeAttempt({ state: 'COMPLETED', orderRef: { orderId: 'order1' } }));
      req.body = { paypalOrderId: 'PAYPAL-ORDER-1' };

      await capturePayPalPayment(req, res);

      expect(runCapture).not.toHaveBeenCalled();
      expect(res.json.mock.calls[0][0].data.status).toBe('already_captured');
    });

    it('returns the existing order (200 already_captured) without re-capturing', async () => {
      setupHappyPath();
      Order.exists.mockResolvedValue({ _id: 'order1' });
      Order.findOne.mockReturnValue({ lean: vi.fn().mockResolvedValue({ _id: 'order1', orderNumber: 'ORD-1', totalAmount: 205.97, customerEmail: 'user@example.com', isGuest: false }) });
      req.body = { paypalOrderId: 'PAYPAL-ORDER-1', payerId: 'PAYER1' };

      await capturePayPalPayment(req, res);

      expect(captureOrder).not.toHaveBeenCalled();
      expect(runCapture).not.toHaveBeenCalled();
      expect(res.json.mock.calls[0][0].data.status).toBe('already_captured');
    });

    it('tells the customer the payment is being confirmed for PENDING/UNKNOWN/CAPTURING attempts', async () => {
      setupHappyPath();
      for (const state of ['PENDING', 'UNKNOWN', 'CAPTURING']) {
        PaymentAttemptMock.findOne.mockResolvedValue(fakeAttempt({ state }));
        await capturePayPalPayment({ ...req, body: { paypalOrderId: 'PAYPAL-ORDER-1' } }, res);
      }
      expect(res.status).toHaveBeenLastCalledWith(202);
      expect(res.json.mock.calls[2][0].data.status).toBe('pending_confirmation');
      expect(runCapture).not.toHaveBeenCalled();
    });

    it('refuses a definitive non-payment state with 409', async () => {
      setupHappyPath();
      PaymentAttemptMock.findOne.mockResolvedValue(fakeAttempt({ state: 'DECLINED' }));
      await capturePayPalPayment({ ...req, body: { paypalOrderId: 'PAYPAL-ORDER-1' } }, res);
      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json.mock.calls[0][0].data.status).toBe('declined');
    });

    it('SAFE-01: denies an attempt that belongs to another session before any capture', async () => {
      setupHappyPath();
      PaymentAttemptMock.findOne.mockResolvedValue(fakeAttempt({ ownerKey: 'cart:someone-else' }));
      req.body = { paypalOrderId: 'PAYPAL-ORDER-1', payerId: 'PAYER1' };

      await capturePayPalPayment(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(runCapture).not.toHaveBeenCalled();
      expect(captureOrder).not.toHaveBeenCalled();
    });

    it('returns 400 (pre-capture) when guest email is missing', async () => {
      setupHappyPath();
      await capturePayPalPayment({ ...req, user: undefined, cookies: { cartSessionId: 'guest-1' }, body: { paypalOrderId: 'PAYPAL-ORDER-1' } }, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json.mock.calls[0][0].error).toBe('Email is required for guest checkout');
      expect(runCapture).not.toHaveBeenCalled();
    });

    it('returns 400 when cart lookup throws BEFORE capture (guest, no session)', async () => {
      setupHappyPath();
      await capturePayPalPayment({ ...req, user: undefined, cookies: {}, body: { paypalOrderId: 'PAYPAL-ORDER-1', customerEmail: 'g@example.com' } }, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(runCapture).not.toHaveBeenCalled();
    });

    it('returns 400 when cart is empty BEFORE capture', async () => {
      setupHappyPath();
      Cart.findByUserId.mockResolvedValue({ ...cart(), items: [] });
      req.body = { paypalOrderId: 'PAYPAL-ORDER-1' };
      await capturePayPalPayment(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json.mock.calls[0][0].error).toBe('Cart is empty');
      expect(runCapture).not.toHaveBeenCalled();
    });

    it('blocks high-risk orders with 403 BEFORE money moves', async () => {
      setupHappyPath();
      assessOrderFraudRisk.mockReturnValue({ riskLevel: 'high', indicators: ['x'], recommendation: { message: 'blocked' } });
      req.body = { paypalOrderId: 'PAYPAL-ORDER-1' };
      await capturePayPalPayment(req, res);
      expect(res.status).toHaveBeenCalledWith(403);
      expect(runCapture).not.toHaveBeenCalled();
      expect(captureOrder).not.toHaveBeenCalled();
    });

    it('rejects with 409 before capture when stock is no longer available (no paid-but-no-order)', async () => {
      setupHappyPath();
      const stockError = Object.assign(new Error('An item in your cart is no longer available in that quantity'), { status: 409, code: 'STOCK_UNAVAILABLE', productId: PRODUCT_ID });
      assertStockForQuote.mockRejectedValue(stockError);
      req.body = { paypalOrderId: 'PAYPAL-ORDER-1' };
      await capturePayPalPayment(req, res);
      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json.mock.calls[0][0].data.status).toBe('stock_unavailable');
      expect(runCapture).not.toHaveBeenCalled();
      expect(createAttempt.mock.calls[0][0].paypalOrderId).toBe('PAYPAL-ORDER-1');
    });

    it('rejects with 409 before capture when the cart changed after approval', async () => {
      setupHappyPath();
      PaymentAttemptMock.findOne.mockResolvedValue(fakeAttempt({ quote: { ...fakeAttempt().quote, cartId: 'cart-OLD' } }));
      req.body = { paypalOrderId: 'PAYPAL-ORDER-1' };
      await capturePayPalPayment(req, res);
      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json.mock.calls[0][0].error).toMatch(/cart changed/i);
      expect(runCapture).not.toHaveBeenCalled();
    });

    it('rejects a legacy PayPal order that does not cover the catalogue price, without capturing', async () => {
      setupHappyPath();
      getOrder.mockResolvedValue(buildPayPalOrder({ purchaseUnits: [{ ...buildPayPalOrder().result.purchaseUnits[0], amount: { currencyCode: 'GBP', value: '100.00' } }] }));
      req.body = { paypalOrderId: 'PAYPAL-ORDER-1' };
      await capturePayPalPayment(req, res);
      expect(res.status).toHaveBeenCalledWith(409);
      expect(res.json.mock.calls[0][0].error).toMatch(/does not cover/i);
      expect(captureOrder).not.toHaveBeenCalled();
    });

    it('maps core outcomes: UNKNOWN → 202 pending, DECLINED → 402, EXCEPTION_HOLD → 409 on_hold', async () => {
      setupHappyPath();
      req.body = { paypalOrderId: 'PAYPAL-ORDER-1' };
      runCapture.mockResolvedValueOnce({ state: 'UNKNOWN', capture: { applied: false }, error: 'ETIMEDOUT' });
      await capturePayPalPayment(req, res);
      expect(res.status).toHaveBeenLastCalledWith(202);
      expect(res.json.mock.calls[0][0].data.status).toBe('pending_confirmation');

      runCapture.mockResolvedValueOnce({ state: 'DECLINED', capture: { applied: false } });
      await capturePayPalPayment(req, res);
      expect(res.status).toHaveBeenLastCalledWith(402);
      expect(res.json.mock.calls[1][0].data.status).toBe('declined');

      runCapture.mockResolvedValueOnce({ state: 'EXCEPTION_HOLD', capture: { applied: false, held: true, reasons: ['AMOUNT_MISMATCH'] } });
      await capturePayPalPayment(req, res);
      expect(res.status).toHaveBeenLastCalledWith(409);
      expect(res.json.mock.calls[2][0].data).toMatchObject({ status: 'on_hold', reasons: ['AMOUNT_MISMATCH'] });
    });

    it('never leaks SDK internals when the capture call throws (a timeout is not a decline)', async () => {
      setupHappyPath();
      // The real core maps a thrown provider call to UNKNOWN; simulate that contract
      runCapture.mockImplementationOnce(async ({ provider }) => {
        try { await provider.captureOrder('PAYPAL-ORDER-1', { requestKey: 'k' }); } catch (e) { return { state: 'UNKNOWN', capture: { applied: false }, error: e.message }; }
        return { state: 'COMPLETED', capture: { applied: true } };
      });
      captureOrder.mockRejectedValue(new Error('EBADRF: socket hang up from sdk internals'));
      req.body = { paypalOrderId: 'PAYPAL-ORDER-1' };
      await capturePayPalPayment(req, res);
      expect(res.status).toHaveBeenCalledWith(202);
      expect(JSON.stringify(res.json.mock.calls[0][0])).not.toMatch(/EBADRF|socket/);
    });

    it('returns 500 when PayPal client unavailable', async () => {
      setupHappyPath();
      delete process.env.PAYPAL_CLIENT_ID;
      delete process.env.PAYPAL_CLIENT_SECRET;
      req.body = { paypalOrderId: 'PAYPAL-ORDER-1' };
      await capturePayPalPayment(req, res);
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json.mock.calls[0][0].error).toBe('PayPal payment processing is not available');
    });

    it('guest checkout: the attempt carries the guest email and the owner key is the cart session', async () => {
      setupHappyPath();
      Cart.findBySessionId.mockResolvedValue({ ...cart(), _id: 'guest-cart-1' });
      getOrder.mockResolvedValue(buildPayPalOrder({ purchaseUnits: [{ ...buildPayPalOrder().result.purchaseUnits[0], customId: JSON.stringify({ c: 'guest-cart-1', s: 'ship1' }) }] }));
      await capturePayPalPayment({ ...req, user: undefined, cookies: { cartSessionId: 'guest-1' }, body: { paypalOrderId: 'PAYPAL-ORDER-1', customerEmail: 'Guest@Example.com' } }, res);
      const created = createAttempt.mock.calls[0][0];
      expect(created).toMatchObject({ ownerKey: 'cart:guest-1', ownerType: 'guest', customerEmail: 'guest@example.com' });
      expect(res.json.mock.calls[0][0].data.status).toBe('captured');
    });
  });

  describe('handlePayPalWebhook', () => {
    it('acknowledges an unknown event type with 200', async () => {
      req.body = { id: 'WH-UNIT-UNKNOWN', event_type: 'SOME.UNKNOWN.EVENT', resource: {} };
      await handlePayPalWebhook(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ received: true });
    });

    it('handles PAYMENT.CAPTURE.COMPLETED event', async () => {
      req.body = {
        id: 'WH-UNIT-1',
        event_type: 'PAYMENT.CAPTURE.COMPLETED',
        resource: {
          supplementary_data: { related_ids: { order_id: 'ORDER-1' } }
        }
      };
      await handlePayPalWebhook(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ received: true });
    });

    it('handles PAYMENT.CAPTURE.DENIED event', async () => {
      req.body = {
        id: 'WH-UNIT-2',
        event_type: 'PAYMENT.CAPTURE.DENIED',
        resource: {
          supplementary_data: { related_ids: { order_id: 'ORDER-1' } }
        }
      };
      await handlePayPalWebhook(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('handles CHECKOUT.ORDER.APPROVED event', async () => {
      req.body = {
        id: 'WH-UNIT-3',
        event_type: 'CHECKOUT.ORDER.APPROVED',
        resource: { id: 'ORDER-1' }
      };
      await handlePayPalWebhook(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('returns 500 when processing throws', async () => {
      // Force a throw by making webhookEvent.event_type access throw via a
      // getter on a property.
      req.body = {};
      Object.defineProperty(req.body, 'event_type', {
        get() { throw new Error('boom'); },
        configurable: true
      });

      await handlePayPalWebhook(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({ error: 'Webhook processing failed' });
    });
  });
});
