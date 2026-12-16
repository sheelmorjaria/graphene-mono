import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import PaymentAttempt from '../../../models/PaymentAttempt.js';
import CaptureLedger from '../../../models/CaptureLedger.js';
import FulfilmentOutbox from '../../../models/FulfilmentOutbox.js';
import WebhookInbox from '../../../models/WebhookInbox.js';
import { createAttempt, runCapture } from '../paymentProcessor.js';
import { runReconciliation } from '../reconciliation.js';

// Plan §9: reconciliation covers timed-out provider requests, missing
// browser returns, delayed/missing events, abandoned outbox jobs, and the
// crash window between recording a capture and completing its effects.

const quote = (over = {}) => ({
  quoteId: 'q_1', revision: 1, currency: 'GBP', amountPence: 10544,
  breakdownPence: { itemTotal: 8499, shipping: 2045, tax: 0, discount: 0 },
  items: [{ productId: new mongoose.Types.ObjectId(), variationId: new mongoose.Types.ObjectId(), quantity: 1, unitPricePence: 8499, name: 'Pixel 8', sku: 'X' }],
  expiresAt: new Date(Date.now() + 60_000), ...over
});
const capture = (over = {}) => ({ id: 'CAP-1', status: 'COMPLETED', amount: { currency_code: 'GBP', value: '105.44' }, ...over });
const orderResult = (over = {}) => ({ result: { id: 'PP-1', status: 'COMPLETED', purchaseUnits: [{ payments: { captures: [capture()] } }] }, ...over });

const paidTransition = async (session, { attempt }) => ({
  orderId: new mongoose.Types.ObjectId(),
  effects: [{ effectType: 'order_confirmation_email', key: `email:${attempt.attemptId}`, payload: {} }]
});

const makeAttempt = async (state, over = {}) => {
  const a = await createAttempt({ orderKind: 'store', ownerKey: 'user:1', ownerType: 'user', customerEmail: 'b@example.com', method: 'paypal', quote: quote(), environment: 'sandbox', paypalOrderId: 'PP-1', ...over });
  a.state = state; await a.save();
  // (timestamps reset updatedAt on update; the tests pass olderThanMs: 0)
  return PaymentAttempt.findById(a._id);
};

describe('reconciliation job', () => {
  it('HOOK-08 / PAY-04: an UNKNOWN attempt with no callback and no webhook is completed from the provider', async () => {
    await makeAttempt('UNKNOWN');
    const ordersController = { getOrder: async () => orderResult(), captureOrder: async () => { throw new Error('must not capture'); } };
    const r = await runReconciliation({ ordersController, emailService: {}, olderThanMs: 0, paidTransition });
    expect(r.completed).toBe(1);
    expect((await PaymentAttempt.findOne({ paypalOrderId: 'PP-1' })).state).toBe('COMPLETED');
    expect(await CaptureLedger.countDocuments({})).toBe(1);
    expect(await FulfilmentOutbox.countDocuments({ effectType: 'order_confirmation_email' })).toBe(1);
  });

  it('HOOK-10: a crash between recording the capture and committing its effects is recovered exactly once', async () => {
    const a = await makeAttempt('CAPTURING');
    await CaptureLedger.create({ environment: 'sandbox', captureId: 'CAP-1', attemptId: a.attemptId, orderKind: 'store', paypalOrderId: 'PP-1', amountPence: 10544, currency: 'GBP', source: 'capture_response', reconciliationState: 'matched', transitionApplied: false });
    const ordersController = { getOrder: async () => orderResult() };
    const r1 = await runReconciliation({ ordersController, emailService: {}, olderThanMs: 0, paidTransition });
    expect(r1.recovered + r1.completed).toBe(1);
    const r2 = await runReconciliation({ ordersController, emailService: {}, olderThanMs: 0, paidTransition });
    expect(r2.recovered + r2.completed).toBe(0);
    expect(await FulfilmentOutbox.countDocuments({ effectType: 'order_confirmation_email' })).toBe(1);
    expect((await CaptureLedger.findOne({})).transitionApplied).toBe(true);
  });

  it('PAY-13: a paid transition that failed for stock is held, then completed by reconciliation once stock is back', async () => {
    const a = await makeAttempt('APPROVED');
    let stockAvailable = false;
    const paidTransition = async () => {
      if (!stockAvailable) { const e = new Error('stock unavailable'); e.reason = 'STOCK_UNAVAILABLE'; throw e; }
      return { orderId: new mongoose.Types.ObjectId(), effects: [{ effectType: 'order_confirmation_email', key: `email:${a.attemptId}`, payload: {} }] };
    };
    const provider = { captureOrder: async () => orderResult() };
    const r = await runCapture({ attempt: PaymentAttempt.findById(a._id), provider, paidTransition });
    expect(r.state).toBe('EXCEPTION_HOLD');
    expect(await CaptureLedger.countDocuments({ reconciliationState: 'matched', transitionApplied: false })).toBe(1);

    stockAvailable = true;
    const rec = await runReconciliation({ ordersController: { getOrder: async () => orderResult() }, emailService: {}, olderThanMs: 0, paidTransition });
    expect(rec.recovered).toBe(1);
    const fresh = await PaymentAttempt.findById(a._id);
    expect(fresh.state).toBe('COMPLETED');
    expect(await FulfilmentOutbox.countDocuments({ taskKey: `email:${a.attemptId}` })).toBe(1);
  });

  it('retries failed inbox events with bounded attempts and never touches mismatch holds', async () => {
    const a = await makeAttempt('CAPTURING');
    await CaptureLedger.create({ environment: 'sandbox', captureId: 'CAP-BAD', attemptId: a.attemptId, orderKind: 'store', paypalOrderId: 'PP-1', amountPence: 100, currency: 'GBP', source: 'webhook', reconciliationState: 'mismatch_hold', mismatchReasons: ['AMOUNT_MISMATCH'], transitionApplied: true });
    await PaymentAttempt.updateOne({ _id: a._id }, { $set: { state: 'EXCEPTION_HOLD' } });
    await WebhookInbox.create({ provider: 'paypal', environment: 'sandbox', eventId: 'EV-F', webhookId: 'WH', eventType: 'PAYMENT.CAPTURE.COMPLETED', resourceId: 'CAP-1', relatedOrderId: 'PP-1', verification: { verified: true, at: new Date() }, processingState: 'failed', attempts: 1, lastError: 'lookup failed' });
    const r = await runReconciliation({ ordersController: { getOrder: async () => orderResult() }, emailService: {}, olderThanMs: 0, paidTransition });
    expect(r.eventsRetried).toBe(1);
    expect((await WebhookInbox.findOne({ eventId: 'EV-F' })).processingState).toBe('processed');
    // the mismatch hold is left for an operator
    expect((await PaymentAttempt.findById(a._id)).state).toBe('EXCEPTION_HOLD');
    expect(await CaptureLedger.countDocuments({ reconciliationState: 'mismatch_hold' })).toBe(1);
  });

  it('is inert without a PayPal client and never throws into the scheduler', async () => {
    await makeAttempt('UNKNOWN');
    const r = await runReconciliation({ ordersController: null, emailService: {} });
    expect(r.skipped).toBe(true);
    const failing = await runReconciliation({ ordersController: { getOrder: async () => { throw new Error('down'); } }, emailService: {}, olderThanMs: 0, paidTransition });
    expect(failing.failed).toBe(1);
  });
});
