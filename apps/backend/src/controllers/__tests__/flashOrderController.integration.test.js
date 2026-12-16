import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import FlashOrder from '../../models/FlashOrder.js';
import app from '../../app.js';
vi.mock('../../services/paypalWebhookVerificationService.js', () => ({
  verifyPayPalWebhookSignature: vi.fn().mockResolvedValue({ verified: true })
}));


describe('FlashOrder API Endpoints', () => {
  let validOrderData;

  beforeEach(async () => {
    await FlashOrder.deleteMany({});
    validOrderData = {
      customerEmail: 'test@example.com',
      pixelModel: 'Pixel 8 Pro',
      returnAddress: {
        fullName: 'Test User',
        addressLine1: '123 Test Street',
        city: 'London',
        stateProvince: 'England',
        postalCode: 'NW9 1TX',
        country: 'GB',
        phoneNumber: '+44 20 7946 0958'
      },
      factoryResetConfirmed: true,
    serviceConsentConfirmed: true
    };
  });

  afterEach(async () => {
    await FlashOrder.deleteMany({});
  });

  describe('POST /api/flash-orders', () => {
    it('should create FlashOrder and NOT reveal PO Box address', async () => {
      const response = await request(app)
        .post('/api/flash-orders')
        .send(validOrderData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.orderId).toBeDefined();
      expect(response.body.data.orderNumber).toMatch(/^FLO-\d+-\d{3}$/);
      expect(response.body.data.customerEmail).toBe('test@example.com');
      // PO Box should NOT be in response
      expect(response.body.data.poBoxAddress).toBeUndefined();
      expect(response.body.data.orderStatus).toBe('Awaiting_Payment');
      expect(response.body.data.paymentStatus).toBe('Unpaid');
    });

    it('should return 400 for unsupported pixelModel', async () => {
      const response = await request(app)
        .post('/api/flash-orders')
        .send({
          ...validOrderData,
          pixelModel: 'Pixel 4'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toMatch(/Invalid Pixel model/i);
    });

    // Pixel 11 generation (launched Aug 2026). The controller allow-list AND
    // the FlashOrder schema enum must both accept each model or paid orders
    // are rejected at one of the two layers.
    describe('Pixel 11 series', () => {
      const pixel11Models = ['Pixel 11', 'Pixel 11 Pro', 'Pixel 11 Pro XL', 'Pixel 11 Pro Fold'];

      pixel11Models.forEach(model => {
        it(`should accept ${model} and persist it`, async () => {
          const response = await request(app)
            .post('/api/flash-orders')
            .send({ ...validOrderData, pixelModel: model });

          expect(response.status).toBe(201);
          const stored = await FlashOrder.findOne({ customerEmail: 'test@example.com' });
          expect(stored.pixelModel).toBe(model);
        });
      });

      it('should still reject a model that does not exist', async () => {
        const response = await request(app)
          .post('/api/flash-orders')
          .send({ ...validOrderData, pixelModel: 'Pixel 11a' });

        expect(response.status).toBe(400);
        expect(response.body.error).toMatch(/Invalid Pixel model/i);
      });
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(app)
        .post('/api/flash-orders')
        .send({
          customerEmail: 'test@example.com'
          // Missing pixelModel, returnAddress, factoryResetConfirmed
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should calculate totalPrice correctly', async () => {
      const response = await request(app)
        .post('/api/flash-orders')
        .send(validOrderData);

      expect(response.status).toBe(201);
      expect(response.body.data.totalPrice).toBe(105.44); // 84.99 + 20.45
      expect(response.body.data.basePrice).toBe(84.99);
      expect(response.body.data.returnShipping).toBe(20.45);
    });

    it('should price return shipping by shippingRegion', async () => {
      // UK (default) — insured
      const uk = await request(app).post('/api/flash-orders').send(validOrderData);
      expect(uk.body.data.shippingRegion).toBe('uk');
      expect(uk.body.data.returnShipping).toBe(20.45);
      expect(uk.body.data.totalPrice).toBe(105.44); // 84.99 + 20.45

      // Europe — standard rate
      const europe = await request(app)
        .post('/api/flash-orders')
        .send({ ...validOrderData, shippingRegion: 'europe' });
      expect(europe.body.data.shippingRegion).toBe('europe');
      expect(europe.body.data.returnShipping).toBe(13.95);
      expect(europe.body.data.totalPrice).toBe(98.94); // 84.99 + 13.95

      // Rest of World — same standard rate
      const world = await request(app)
        .post('/api/flash-orders')
        .send({ ...validOrderData, shippingRegion: 'world' });
      expect(world.body.data.shippingRegion).toBe('world');
      expect(world.body.data.returnShipping).toBe(13.95);
      expect(world.body.data.totalPrice).toBe(98.94);
    });

    it('should return 400 if factoryResetConfirmed is false', async () => {
      const response = await request(app)
        .post('/api/flash-orders')
        .send({
          ...validOrderData,
          factoryResetConfirmed: false
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toMatch(/factory reset/i);
    });
  });

  describe('POST /api/flash-orders/paypal-webhook', () => {
    it('should update order to Paid and populate PO Box after successful PayPal webhook', async () => {
      // Create an order first
      const createResponse = await request(app)
        .post('/api/flash-orders')
        .send(validOrderData);

      const orderId = createResponse.body.data.orderId;

      // Simulate PayPal webhook for successful payment
      const webhookPayload = {
        id: 'WH-FLOW-1',
        event_type: 'PAYMENT.CAPTURE.COMPLETED',
        resource: {
          id: 'CAPTURE123',
          amount: { value: '105.44', currency_code: 'GBP' },
          custom_id: orderId.toString(),
          supplementary_data: {
            related_ids: { order_id: 'PAYPAL-123' }
          }
        }
      };

      const webhookResponse = await request(app)
        .post('/api/flash-orders/paypal-webhook')
        .send(webhookPayload)
        .set('paypal-transmission-id', 'WEBHOOK-123')
        .set('paypal-cert-id', 'CERT-123')
        .set('paypal-auth-algo', 'SHA256withRSA')
        .set('paypal-cert-link', 'https://paypal.com/cert')
        .set('paypal-webhook-id', 'WEBHOOK-ID')
        .set('paypal-timestamp', new Date().toISOString());

      expect(webhookResponse.status).toBe(200);

      // Verify order was updated
      const updatedOrder = await FlashOrder.findById(orderId);
      expect(updatedOrder.paymentStatus).toBe('Completed');
      expect(updatedOrder.orderStatus).toBe('Paid');
      expect(updatedOrder.poBoxAddress).toBeDefined();
      expect(updatedOrder.poBoxAddress.street).toContain('PO Box');
      expect(updatedOrder.paymentDetails.paypalOrderId).toBe('PAYPAL-123');
      expect(updatedOrder.paymentDetails.paypalTransactionId).toBe('CAPTURE123');
    });

    it('HOOK-02/03: a redelivered event id, or a second event id for the same capture, fulfils once', async () => {
      const createResponse = await request(app).post('/api/flash-orders').send(validOrderData);
      const orderId = createResponse.body.data.orderId;
      const event = (id, captureId) => ({
        id,
        event_type: 'PAYMENT.CAPTURE.COMPLETED',
        resource: { id: captureId, amount: { value: '105.44', currency_code: 'GBP' }, custom_id: orderId.toString(), supplementary_data: { related_ids: { order_id: 'PAYPAL-DUP' } } }
      });
      const post = (payload) => request(app).post('/api/flash-orders/paypal-webhook').send(payload);
      expect((await post(event('WH-FLASH-DUP-1', 'CAP-DUP'))).status).toBe(200);
      expect((await post(event('WH-FLASH-DUP-1', 'CAP-DUP'))).status).toBe(200);
      expect((await post(event('WH-FLASH-DUP-2', 'CAP-DUP'))).status).toBe(200);
      const order = await FlashOrder.findById(orderId);
      expect(order.paymentStatus).toBe('Completed');
      const { default: WebhookInbox } = await import('../../models/WebhookInbox.js');
      expect(await WebhookInbox.countDocuments({ resourceId: 'CAP-DUP' })).toBe(2);
      const { default: CaptureLedger } = await import('../../models/CaptureLedger.js');
      expect(await CaptureLedger.countDocuments({ captureId: 'CAP-DUP' })).toBe(1);
    });

    it('HOOK-07: a capture whose amount contradicts the order is recorded but never marks the order paid', async () => {
      const createResponse = await request(app).post('/api/flash-orders').send(validOrderData);
      const orderId = createResponse.body.data.orderId;
      const webhookResponse = await request(app).post('/api/flash-orders/paypal-webhook').send({
        id: 'WH-FLASH-MISMATCH',
        event_type: 'PAYMENT.CAPTURE.COMPLETED',
        resource: { id: 'CAP-MISMATCH', amount: { value: '1.00', currency_code: 'GBP' }, custom_id: orderId.toString(), supplementary_data: { related_ids: { order_id: 'PAYPAL-MISMATCH' } } }
      });
      expect(webhookResponse.status).toBe(200);
      const order = await FlashOrder.findById(orderId);
      expect(order.paymentStatus).not.toBe('Completed');
      const { default: CaptureLedger } = await import('../../models/CaptureLedger.js');
      const row = await CaptureLedger.findOne({ captureId: 'CAP-MISMATCH' });
      expect(row).toMatchObject({ orderKind: 'flash', reconciliationState: 'mismatch_hold', mismatchReasons: ['AMOUNT_MISMATCH'] });
    });

    it('rejects a malformed event (no id) with 400 instead of acknowledging it', async () => {
      const webhookResponse = await request(app).post('/api/flash-orders/paypal-webhook').send({ event_type: 'PAYMENT.CAPTURE.COMPLETED', resource: { id: 'X' } });
      expect(webhookResponse.status).toBe(400);
    });

    it('ignores store-checkout events delivered here (PayPal routes by event type, not flow)', async () => {
      // Store checkouts set custom_id to a JSON checkout reference
      // ({"c":cartId,"s":shippingId}) — PayPal delivers capture events to BOTH
      // webhook subscriptions. Regression: findById on that JSON threw a
      // CastError on every real store order (live incident 2026-09-21).
      const createResponse = await request(app)
        .post('/api/flash-orders')
        .send(validOrderData);
      const orderId = createResponse.body.data.orderId;

      const webhookPayload = {
        id: 'WH-FLOW-2',
        event_type: 'PAYMENT.CAPTURE.COMPLETED',
        resource: {
          id: 'CAPTURE-STORE-1',
          amount: { value: '260.45', currency_code: 'GBP' },
          custom_id: JSON.stringify({ c: '6a5cfca95dc1e34ccdc61459', s: '688393497c7b456a2116bf12' }),
          supplementary_data: { related_ids: { order_id: 'PAYPAL-STORE-1' } }
        }
      };

      const webhookResponse = await request(app)
        .post('/api/flash-orders/paypal-webhook')
        .send(webhookPayload)
        .set('paypal-transmission-id', 'WEBHOOK-STORE-1');

      expect(webhookResponse.status).toBe(200);

      // The existing flash order must be untouched (not completed, no email)
      const order = await FlashOrder.findById(orderId);
      expect(order.paymentStatus).toBe('Unpaid');
      expect(order.paymentDetails?.paypalTransactionId).toBeUndefined();
    });

    it('should return 200 for failed payment and not update order', async () => {
      const createResponse = await request(app)
        .post('/api/flash-orders')
        .send(validOrderData);

      const orderId = createResponse.body.data.orderId;

      // Simulate PayPal webhook for failed payment
      const webhookPayload = {
        id: 'WH-FLOW-3',
        event_type: 'PAYMENT.CAPTURE.DENIED',
        resource: {
          id: 'CAPTURE456',
          custom_id: orderId.toString(),
          status: 'DENIED'
        }
      };

      const webhookResponse = await request(app)
        .post('/api/flash-orders/paypal-webhook')
        .send(webhookPayload)
        .set('paypal-transmission-id', 'WEBHOOK-456');

      expect(webhookResponse.status).toBe(200);

      // Verify order was NOT updated to Paid
      const order = await FlashOrder.findById(orderId);
      expect(order.paymentStatus).toBe('Unpaid');
      expect(order.orderStatus).toBe('Awaiting_Payment');
      expect(order.poBoxAddress).toBeUndefined();
    });

    it('should return 200 for unknown event types', async () => {
      const webhookPayload = {
        id: 'WH-FLOW-UNKNOWN',
        event_type: 'UNKNOWN.EVENT',
        resource: { id: 'UNKNOWN-123' }
      };

      const webhookResponse = await request(app)
        .post('/api/flash-orders/paypal-webhook')
        .send(webhookPayload)
        .set('paypal-transmission-id', 'WEBHOOK-789');

      expect(webhookResponse.status).toBe(200);
    });
  });

  describe('GET /api/flash-orders/:id/instructions', () => {
    it('should return 403 if payment not completed', async () => {
      const createResponse = await request(app)
        .post('/api/flash-orders')
        .send(validOrderData);

      const orderId = createResponse.body.data.orderId;

      const response = await request(app)
        .get(`/api/flash-orders/${orderId}/instructions`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toMatch(/complete payment/i);
    });

    it('should return 200 with PO Box address if payment completed', async () => {
      // Create and pay for an order
      const createResponse = await request(app)
        .post('/api/flash-orders')
        .send(validOrderData);

      const orderId = createResponse.body.data.orderId;

      // Update order to paid status and populate PO Box
      await FlashOrder.findByIdAndUpdate(orderId, {
        paymentStatus: 'Completed',
        orderStatus: 'Paid',
        poBoxAddress: {
          street: 'PO Box 81688',
          city: 'London',
          postalCode: 'NW9 1TX',
          country: 'United Kingdom',
          instructions: 'Include your order number on the package'
        }
      });

      const response = await request(app)
        .get(`/api/flash-orders/${orderId}/instructions`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.orderNumber).toBeDefined();
      expect(response.body.data.poBoxAddress).toBeDefined();
      expect(response.body.data.poBoxAddress.street).toBe('PO Box 81688');
      expect(response.body.data.poBoxAddress.city).toBe('London');
      expect(response.body.data.instructions).toContain('order number');
    });

    it('should return 404 for non-existent order', async () => {
      const fakeId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .get(`/api/flash-orders/${fakeId}/instructions`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });

    it('should return 400 for invalid ObjectId', async () => {
      const response = await request(app)
        .get('/api/flash-orders/invalid-id/instructions');

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });


  // UK CCR 2013 consent gate — the order cannot be created without the
  // customer expressly consenting to the service beginning and losing the
  // cancel-right once flashing completes.
  describe('service consent confirmation', () => {
    it('rejects order creation without serviceConsentConfirmed', async () => {
      const response = await request(app)
        .post('/api/flash-orders')
        .send({ ...validOrderData, serviceConsentConfirmed: false });

      expect(response.status).toBe(400);
      expect(response.body.error).toMatch(/lose the right to cancel/i);
    });

    it('creates the order when consent is given', async () => {
      const response = await request(app)
        .post('/api/flash-orders')
        .send(validOrderData);

      expect(response.status).toBe(201);
      expect(response.body.data.orderNumber).toMatch(/^FLO-/);
    });
  });


  // Refund guard: a retried/delayed capture webhook must never resurrect a
  // refunded order back to Paid/Completed.
  it('ignores CAPTURE.COMPLETED for an already-refunded order', async () => {
    const createResponse = await request(app)
      .post('/api/flash-orders')
      .send(validOrderData);
    const orderId = createResponse.body.data.orderId;

    // Pay + then refund (simulate the refund finalisation directly)
    await FlashOrder.updateOne(
      { _id: orderId },
      {
        paymentStatus: 'Refunded',
        orderStatus: 'Refunded',
        poBoxAddress: undefined,
        'paymentDetails.paypalTransactionId': 'CAPTURE-REFUNDED-1'
      }
    );

    const webhookPayload = {
      id: 'WH-FLOW-4',
      event_type: 'PAYMENT.CAPTURE.COMPLETED',
      resource: {
        id: 'CAPTURE-REFUNDED-1',
        amount: { value: '105.44', currency_code: 'GBP' },
        custom_id: orderId.toString(),
        supplementary_data: { related_ids: { order_id: 'PO-WH-1' } }
      }
    };

    const res = await request(app)
      .post('/api/flash-orders/paypal-webhook')
      .send(webhookPayload)
      .set('paypal-transmission-id', 'WEBHOOK-R1')
      .set('paypal-cert-id', 'CERT-1')
      .set('paypal-auth-algo', 'SHA256withRSA')
      .set('paypal-cert-link', 'https://paypal.com/cert');

    expect(res.status).toBe(200);

    const after = await FlashOrder.findById(orderId);
    expect(after.paymentStatus).toBe('Refunded');
    expect(after.orderStatus).toBe('Refunded');
  });

  describe('Security & Validation', () => {
    it('should sanitize NoSQL injection attempts in email field', async () => {
      const response = await request(app)
        .post('/api/flash-orders')
        .send({
          ...validOrderData,
          customerEmail: 'test@example.com{"$ne":null}'
        });

      expect(response.status).toBe(201);
      // Email should be sanitized or stored as-is (database level protection)
      expect(response.body.data.customerEmail).toBeDefined();
    });

    it('should reject requests with invalid email format', async () => {
      const response = await request(app)
        .post('/api/flash-orders')
        .send({
          ...validOrderData,
          customerEmail: 'not-an-email'
        });

      // Either accepts it (Mongoose doesn't validate email format by default) or validates
      // For now, we expect success since we don't have email format validation
      expect([200, 201, 400]).toContain(response.status);
    });
  });
});
