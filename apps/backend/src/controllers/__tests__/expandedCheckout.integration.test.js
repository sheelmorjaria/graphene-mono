import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../../models/User.js';
import Product from '../../models/Product.js';
import Cart from '../../models/Cart.js';
import ShippingMethod from '../../models/ShippingMethod.js';
import Order from '../../models/Order.js';
import PaymentAttempt from '../../models/PaymentAttempt.js';
import expandedRoutes from '../../routes/payments-expanded.js';
import paymentRoutes from '../../routes/payment.js';
import { runReconciliation } from '../../services/payments/reconciliation.js';

// Plan §8 "Proposed internal API contracts" — exercised end-to-end against
// the real payment core with the PayPal SDK mocked.

vi.mock('../../services/paypalWebhookVerificationService.js', () => ({ verifyPayPalWebhookSignature: vi.fn() }));

const paypal = vi.hoisted(() => ({
  createOrder: vi.fn(),
  getOrder: vi.fn(),
  captureOrder: vi.fn(),
  fetchToken: vi.fn()
}));

vi.mock('@paypal/paypal-server-sdk', () => ({
  Client: vi.fn(function () { return {}; }),
  OrdersController: vi.fn(function () {
    return { createOrder: paypal.createOrder, getOrder: paypal.getOrder, captureOrder: paypal.captureOrder };
  }),
  PaymentsController: vi.fn(function () { return {}; }),
  Environment: { Sandbox: 'https://api-m.sandbox.paypal.com', Production: 'https://api-m.paypal.com' }
}));

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/checkout', expandedRoutes.checkout);
app.use('/api/paypal', expandedRoutes.paypal);
app.use('/api/payments', paymentRoutes);

let userToken;
let product;
let shippingMethod;

beforeEach(async () => {
  paypal.createOrder.mockReset().mockResolvedValue({ result: { id: 'PP-EXP-1', status: 'CREATED', links: [{ rel: 'approve', href: 'https://www.sandbox.paypal.com/checkoutnow?token=PP-EXP-1' }] } });
  paypal.getOrder.mockReset().mockResolvedValue({ result: { id: 'PP-EXP-1', status: 'APPROVED', purchaseUnits: [{ payments: { captures: [] } }] } });
  paypal.captureOrder.mockReset();
  paypal.fetchToken.mockReset();
  vi.stubGlobal('fetch', paypal.fetchToken);

  process.env.PAYPAL_CLIENT_ID = 'test-client-id';
  process.env.PAYPAL_CLIENT_SECRET = 'test-client-secret';
  process.env.PAYPAL_ENVIRONMENT = 'sandbox';
  for (const k of ['PAYPAL_EXPANDED_CHECKOUT_ENABLED', 'PAYPAL_GUEST_CARDS_ENABLED', 'PAYPAL_APPLE_PAY_ENABLED', 'PAYPAL_GOOGLE_PAY_ENABLED', 'PAYPAL_PAY_LATER_ENABLED', 'PAYPAL_CREDIT_STANDALONE_ENABLED', 'PAYPAL_APPLE_PAY_DOMAINS', 'PAYPAL_CREDIT_APPROVAL_REF']) delete process.env[k];

  const user = await User.create({ email: 'exp@example.com', password: 'TestPass123!', firstName: 'Ex', lastName: 'Panded', role: 'customer', isActive: true, accountStatus: 'active' });
  userToken = jwt.sign({ userId: user._id, role: 'customer' }, process.env.JWT_SECRET || 'your-secret-key', { expiresIn: '1h' });
  product = await Product.create({
    name: 'GrapheneOS Pixel 8', slug: 'grapheneos-pixel-8', baseModel: '8', sku: 'PIX-8', isActive: true,
    price: 254.99, images: ['/images/products/8.webp'],
    variations: [{ condition: 'fair', color: 'Obsidian', storage: '128GB', price: 254.99, stockQuantity: 10, stockStatus: 'in_stock', sku: 'PIX-8-128-OB-C', images: ['/images/products/8.webp'] }]
  });
  shippingMethod = await ShippingMethod.create({ name: 'Royal Mail Special Delivery', code: 'RMSD', isActive: true, baseCost: 20.45, supportedCountries: ['GB'], minOrderValue: 0, maxOrderValue: 10000, estimatedDeliveryDays: { min: 1, max: 2 } });
  await Cart.create({ userId: user._id, items: [{ productId: product._id, variationId: product.variations[0]._id, productName: product.name, productSlug: product.slug, quantity: 1, unitPrice: 254.99, subtotal: 254.99 }], totalItems: 1, totalAmount: 254.99 });
});

afterEach(() => { vi.unstubAllGlobals(); });

const auth = (extra = {}) => ({ Authorization: `Bearer ${userToken}`, ...extra });
const shippingAddress = { firstName: 'Ex', lastName: 'Panded', addressLine1: '1 Main St', city: 'London', stateProvince: 'ENG', postalCode: 'W1 1AA', country: 'GB', phoneNumber: '07700900000' };

describe('POST /api/checkout/quote (MONEY-01/03/04)', () => {
  beforeEach(() => { process.env.PAYPAL_EXPANDED_CHECKOUT_ENABLED = 'true'; });
  it('returns a server-computed quote in pence with an expiry', async () => {
    const r = await request(app).post('/api/checkout/quote').set(auth()).send({ shippingAddress, shippingMethodId: shippingMethod._id });
    expect(r.status).toBe(200);
    expect(r.body.data).toMatchObject({ currency: 'GBP', amountPence: 27544, breakdownPence: { itemTotal: 25499, shipping: 2045, tax: 0, discount: 0 } });
    expect(r.body.data.methods).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'paypal' })]));
    expect(r.body.data.quoteId).toMatch(/^q_/);
    expect(r.body.data.items[0]).toMatchObject({ quantity: 1, unitPricePence: 25499 });
    expect(new Date(r.body.data.expiresAt).getTime()).toBeGreaterThan(Date.now());
  });

  it('ignores any client-supplied prices (MONEY-01)', async () => {
    const r = await request(app).post('/api/checkout/quote').set(auth()).send({ shippingAddress, shippingMethodId: shippingMethod._id, amountPence: 1, total: 0.01, currency: 'EUR' });
    expect(r.status).toBe(200);
    expect(r.body.data.amountPence).toBe(27544);
  });

  it('rejects an empty cart and a missing shipping method', async () => {
    await Cart.updateOne({}, { $set: { items: [], totalAmount: 0 } });
    const empty = await request(app).post('/api/checkout/quote').set(auth()).send({ shippingAddress, shippingMethodId: shippingMethod._id });
    expect(empty.status).toBe(400);
    const bad = await request(app).post('/api/checkout/quote').set(auth()).send({ shippingAddress, shippingMethodId: new mongoose.Types.ObjectId() });
    expect(bad.status).toBe(400);
  });
});

describe('POST /api/paypal/client-token (A4)', () => {
  beforeEach(() => { process.env.PAYPAL_EXPANDED_CHECKOUT_ENABLED = 'true'; });
  it('issues a browser-safe client token from the server and forbids caching', async () => {
    paypal.fetchToken.mockResolvedValue({ ok: true, json: async () => ({ access_token: 'client-token-abc', expires_in: 900 }) });
    const r = await request(app).post('/api/paypal/client-token').set(auth()).send({});
    expect(r.status).toBe(200);
    expect(r.body.data.clientToken).toBe('client-token-abc');
    expect(r.body.data.clientSecret).toBeUndefined();
    expect(r.headers['cache-control']).toMatch(/no-store/);
    const [url, init] = paypal.fetchToken.mock.calls[0];
    expect(url).toMatch(/\/v1\/oauth2\/token$/);
    expect(init.headers.Authorization).toMatch(/^Basic /);
    expect(init.body).toMatch(/response_type=client_token/);
    expect(init.body).toMatch(/intent=sdk_init/);
  });

  it('fails closed when the token endpoint fails (never a fake token)', async () => {
    paypal.fetchToken.mockResolvedValue({ ok: false, status: 401, text: async () => 'nope' });
    const r = await request(app).post('/api/paypal/client-token').set(auth()).send({});
    expect(r.status).toBe(503);
    expect(r.body.data).toBeUndefined();
  });

  it('is refused when the expanded checkout flag is off', async () => {
    delete process.env.PAYPAL_EXPANDED_CHECKOUT_ENABLED;
    const r = await request(app).post('/api/paypal/client-token').set(auth()).send({});
    expect(r.status).toBe(404);
    expect(paypal.fetchToken).not.toHaveBeenCalled();
  });
});

describe('POST /api/paypal/orders (FIN-01/02/04, MONEY-04)', () => {
  it('creates a persisted attempt + PayPal order for an allowed method and returns only references', async () => {
    process.env.PAYPAL_EXPANDED_CHECKOUT_ENABLED = 'true';
    process.env.PAYPAL_GUEST_CARDS_ENABLED = 'true';
    const r = await request(app).post('/api/paypal/orders').set(auth()).send({ shippingAddress, shippingMethodId: shippingMethod._id, method: 'card', customerEmail: 'exp@example.com' });
    expect(r.status).toBe(201);
    expect(r.body.data).toMatchObject({ attemptId: expect.stringMatching(/^att_/), paypalOrderId: 'PP-EXP-1' });
    expect(r.body.data.amountPence).toBe(27544);
    const attempt = await PaymentAttempt.findOne({ attemptId: r.body.data.attemptId });
    expect(attempt).toMatchObject({ state: 'AWAITING_CUSTOMER', method: 'card', environment: 'sandbox', ownerKey: `user:${(await User.findOne({}))._id}` });
    expect(attempt.quote.amountPence).toBe(27544);
    expect(paypal.createOrder.mock.calls[0][0].paypalRequestId).toMatch(/^create:/);
    expect(paypal.createOrder.mock.calls[0][0].body.intent).toBe('CAPTURE');
  });

  it('refuses a method the merchant has not enabled (FIN-02/04) and standalone Credit without approval', async () => {
    process.env.PAYPAL_EXPANDED_CHECKOUT_ENABLED = 'true';
    const card = await request(app).post('/api/paypal/orders').set(auth()).send({ shippingAddress, shippingMethodId: shippingMethod._id, method: 'card' });
    expect(card.status).toBe(400);
    process.env.PAYPAL_CREDIT_STANDALONE_ENABLED = 'true';
    const credit = await request(app).post('/api/paypal/orders').set(auth()).send({ shippingAddress, shippingMethodId: shippingMethod._id, method: 'credit' });
    expect([400, 500]).toContain(credit.status);
    expect(credit.body.data).toBeUndefined();
    expect(paypal.createOrder).not.toHaveBeenCalled();
  });

  it('MONEY-04: rejects a stale quote total and asks for a fresh approval', async () => {
    process.env.PAYPAL_EXPANDED_CHECKOUT_ENABLED = 'true';
    const r = await request(app).post('/api/paypal/orders').set(auth()).send({ shippingAddress, shippingMethodId: shippingMethod._id, method: 'paypal', quote: { amountPence: 100 } });
    expect(r.status).toBe(409);
    expect(r.body.error).toMatch(/changed/i);
    expect(paypal.createOrder).not.toHaveBeenCalled();
  });

  it('refuses when the expanded checkout flag is off (nothing new is reachable)', async () => {
    const r = await request(app).post('/api/paypal/orders').set(auth()).send({ shippingAddress, shippingMethodId: shippingMethod._id, method: 'paypal' });
    expect(r.status).toBe(404);
  });
});

describe('POST /api/paypal/attempts/:attemptId/capture + GET /api/checkout/:attemptId/status', () => {
  const setup = async () => {
    process.env.PAYPAL_EXPANDED_CHECKOUT_ENABLED = 'true';
    const created = await request(app).post('/api/paypal/orders').set(auth()).send({ shippingAddress, shippingMethodId: shippingMethod._id, method: 'paypal' });
    const { attemptId, paypalOrderId } = created.body.data;
    paypal.captureOrder.mockResolvedValue({ result: { id: paypalOrderId, status: 'COMPLETED', payer: { emailAddress: 'exp@example.com' }, purchaseUnits: [{ payments: { captures: [{ id: 'CAP-EXP-1', status: 'COMPLETED', amount: { currency_code: 'GBP', value: '275.44' } }] } }] } });
    return { attemptId, paypalOrderId };
  };

  it('captures the stored provider order after approval and creates exactly one order', async () => {
    const { attemptId, paypalOrderId } = await setup();
    const approve = await PaymentAttempt.updateOne({ attemptId }, { $set: { state: 'APPROVED' } });
    expect(approve.modifiedCount).toBe(1);
    const r = await request(app).post(`/api/paypal/attempts/${attemptId}/capture`).set(auth()).send({ payerId: 'PAYER-1' });
    expect(r.status).toBe(200);
    expect(r.body.data).toMatchObject({ status: 'captured', paymentMethod: 'paypal' });
    expect(await Order.countDocuments({ paymentAttemptId: attemptId })).toBe(1);
    expect(await Order.countDocuments({ 'paymentDetails.paypalOrderId': paypalOrderId })).toBe(1);
    expect(paypal.captureOrder).toHaveBeenCalledWith({ id: paypalOrderId, paypalRequestId: `capture:${attemptId}` });
  });

  it('SAFE-01: refuses another session and refuses before approval', async () => {
    const { attemptId } = await setup();
    const other = await request(app).post(`/api/paypal/attempts/${attemptId}/capture`).set('Cookie', ['cartSessionId=guest-x']).send({ customerEmail: 'x@example.com' });
    expect(other.status).toBe(403);
    expect(paypal.captureOrder).not.toHaveBeenCalled();
    paypal.captureOrder.mockRejectedValueOnce(Object.assign(new Error('ORDER_NOT_APPROVED'), { statusCode: 422 }));
    const early = await request(app).post(`/api/paypal/attempts/${attemptId}/capture`).set(auth()).send({});
    expect(early.status).toBe(409);
    expect(early.body.data.status).toBe('not_approved');
  });

  it('a lost capture response yields pending, and the status endpoint recovers it after reconciliation (PAY-04, SAFE-02)', async () => {
    const { attemptId, paypalOrderId } = await setup();
    await PaymentAttempt.updateOne({ attemptId }, { $set: { state: 'APPROVED' } });
    paypal.captureOrder.mockRejectedValue(new Error('ETIMEDOUT'));
    const r = await request(app).post(`/api/paypal/attempts/${attemptId}/capture`).set(auth()).send({});
    expect(r.status).toBe(202);
    expect(r.body.data.status).toBe('pending_confirmation');

    const pending = await request(app).get(`/api/checkout/${attemptId}/status`).set(auth());
    expect(pending.body.data).toMatchObject({ state: 'UNKNOWN' });

    paypal.getOrder.mockResolvedValue({ result: { id: paypalOrderId, status: 'COMPLETED', purchaseUnits: [{ payments: { captures: [{ id: 'CAP-EXP-1', status: 'COMPLETED', amount: { currency_code: 'GBP', value: '275.44' } }] } }] } });
    const { OrdersController } = await import('@paypal/paypal-server-sdk');
    const controller = new OrdersController({});
    await runReconciliation({ ordersController: controller, emailService: { sendOrderConfirmationEmail: async () => {} }, olderThanMs: 0 });

    const done = await request(app).get(`/api/checkout/${attemptId}/status`).set(auth());
    expect(done.body.data).toMatchObject({ state: 'COMPLETED' });
    expect(done.body.data.orderNumber).toMatch(/^ORD/);
    expect(done.body.data.customerEmail).toBeUndefined();
    expect(await Order.countDocuments({ paymentAttemptId: attemptId })).toBe(1);
  });

  it('status endpoint: 404 for unknown attempts, 403 for other sessions, minimal payload', async () => {
    const { attemptId } = await setup();
    expect((await request(app).get('/api/checkout/att_unknown').set(auth())).status).toBe(404);
    expect((await request(app).get(`/api/checkout/${attemptId}/status`).set('Cookie', ['cartSessionId=guest-x'])).status).toBe(403);
    const r = await request(app).get(`/api/checkout/${attemptId}/status`).set(auth());
    expect(r.status).toBe(200);
    expect(Object.keys(r.body.data).sort()).toEqual(['state']);
  });
});

describe('GET /api/payments/methods reflects the flags (BASE-08)', () => {
  it('lists only PayPal while the expanded checkout is off', async () => {
    const r = await request(app).get('/api/payments/methods').set(auth());
    expect(r.status).toBe(200);
    expect(r.body.data.paymentMethods.map((m) => m.id)).toEqual(['paypal']);
    expect(r.body.data.paymentMethods[0].expanded).toBeUndefined();
  });

  it('with the flag on, offers the enabled methods and marks PayPal as expanded (one SDK generation per page)', async () => {
    process.env.PAYPAL_EXPANDED_CHECKOUT_ENABLED = 'true';
    process.env.PAYPAL_GUEST_CARDS_ENABLED = 'true';
    process.env.PAYPAL_PAY_LATER_ENABLED = 'true';
    const r = await request(app).get('/api/payments/methods').set(auth());
    const ids = r.body.data.paymentMethods.map((m) => m.id);
    expect(ids).toEqual(expect.arrayContaining(['paypal', 'card', 'paylater']));
    expect(ids).not.toContain('credit');
    expect(r.body.data.paymentMethods.find((m) => m.id === 'paypal')).toMatchObject({ expanded: true });
    expect(r.body.data.paymentMethods.find((m) => m.id === 'card')).toMatchObject({ name: 'Debit or credit card' });
  });
});
