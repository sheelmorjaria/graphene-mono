import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import PaymentAttempt from '../../../models/PaymentAttempt.js';
import CaptureLedger from '../../../models/CaptureLedger.js';
import FulfilmentOutbox from '../../../models/FulfilmentOutbox.js';
import WebhookInbox from '../../../models/WebhookInbox.js';
import { createAttempt } from '../paymentProcessor.js';
import { recordVerifiedEvent, processInboxEvent } from '../webhookInbox.js';

// Plan §9 against real persistence: an accepted event is stored before it is
// acknowledged, event ids and capture ids are deduplicated independently,
// processing goes through the shared reducer, and unrelated or inconsistent
// events are quarantined or held rather than forced onto an order.

const quote = () => ({
  quoteId: 'q_1', revision: 1, currency: 'GBP', amountPence: 10544,
  breakdownPence: { itemTotal: 8499, shipping: 2045, tax: 0, discount: 0 },
  items: [{ productId: new mongoose.Types.ObjectId(), variationId: new mongoose.Types.ObjectId(), quantity: 1, unitPricePence: 8499, name: 'Pixel 8', sku: 'X' }],
  expiresAt: new Date(Date.now() + 60_000)
});

const makeAttempt = async (state = 'CAPTURING') => {
  const a = await createAttempt({ orderKind: 'store', ownerKey: 'user:1', ownerType: 'user', customerEmail: 'b@example.com', method: 'paypal', quote: quote(), environment: 'sandbox', paypalOrderId: 'PP-1' });
  a.state = state; await a.save();
  return a;
};

const capture = (over = {}) => ({ id: 'CAP-1', status: 'COMPLETED', amount: { currency_code: 'GBP', value: '105.44' }, ...over });
const orderResult = (over = {}) => ({ result: { id: 'PP-1', status: 'COMPLETED', purchaseUnits: [{ payments: { captures: [capture()] } }] }, ...over });

const completedEvent = (eventId, over = {}) => ({
  id: eventId,
  event_type: 'PAYMENT.CAPTURE.COMPLETED',
  resource_type: 'capture',
  resource: {
    id: 'CAP-1',
    status: 'COMPLETED',
    amount: { currency_code: 'GBP', value: '105.44' },
    supplementary_data: { related_ids: { order_id: 'PP-1' } },
    ...over
  }
});

const paidTransition = async (session, { attempt }) => ({
  orderId: new mongoose.Types.ObjectId(),
  effects: [{ effectType: 'order_confirmation_email', key: `email:${attempt.attemptId}`, payload: {} }]
});

describe('webhook inbox', () => {
  it('HOOK-02: the same event id delivered twice is processed once', async () => {
    const a = await makeAttempt();
    const first = await recordVerifiedEvent({ environment: 'sandbox', webhookId: 'WH-1', event: completedEvent('EV-1') });
    expect(first.duplicate).toBe(false);
    const r1 = await processInboxEvent(first.doc, { getOrder: async () => orderResult(), paidTransition });
    expect(r1.state).toBe('processed');
    const second = await recordVerifiedEvent({ environment: 'sandbox', webhookId: 'WH-1', event: completedEvent('EV-1') });
    expect(second.duplicate).toBe(true);
    await processInboxEvent(second.doc, { getOrder: async () => orderResult(), paidTransition });
    expect(await WebhookInbox.countDocuments({ eventId: 'EV-1' })).toBe(1);
    expect(await CaptureLedger.countDocuments({ captureId: 'CAP-1' })).toBe(1);
    expect(await FulfilmentOutbox.countDocuments({ taskKey: `email:${a.attemptId}` })).toBe(1);
    expect((await PaymentAttempt.findById(a._id)).state).toBe('COMPLETED');
  });

  it('HOOK-03: different event ids referring to the same capture still fulfil once', async () => {
    await makeAttempt();
    const d1 = await recordVerifiedEvent({ environment: 'sandbox', webhookId: 'WH-1', event: completedEvent('EV-1') });
    await processInboxEvent(d1.doc, { getOrder: async () => orderResult(), paidTransition });
    const d2 = await recordVerifiedEvent({ environment: 'sandbox', webhookId: 'WH-1', event: completedEvent('EV-2') });
    const r2 = await processInboxEvent(d2.doc, { getOrder: async () => orderResult(), paidTransition });
    expect(r2.applied.applied).toBe(false);
    expect(await WebhookInbox.countDocuments({})).toBe(2);
    expect(await CaptureLedger.countDocuments({ captureId: 'CAP-1' })).toBe(1);
    expect(await FulfilmentOutbox.countDocuments({ effectType: 'order_confirmation_email' })).toBe(1);
  });

  it('HOOK-06: a recognised event with no local relation is quarantined, never attached to an arbitrary order', async () => {
    const d = await recordVerifiedEvent({ environment: 'sandbox', webhookId: 'WH-1', event: completedEvent('EV-9', { supplementary_data: { related_ids: { order_id: 'PP-UNKNOWN' } } }) });
    const r = await processInboxEvent(d.doc, { getOrder: async () => { throw new Error('not found'); }, paidTransition });
    expect(r.state).toBe('quarantined');
    expect(await CaptureLedger.countDocuments({})).toBe(0);
    expect((await WebhookInbox.findOne({ eventId: 'EV-9' })).processingState).toBe('quarantined');
  });

  it('HOOK-07: a valid event whose amount contradicts the quote is held with the real money recorded', async () => {
    await makeAttempt();
    const d = await recordVerifiedEvent({ environment: 'sandbox', webhookId: 'WH-1', event: completedEvent('EV-7', { amount: { currency_code: 'GBP', value: '1.00' } }) });
    const r = await processInboxEvent(d.doc, { getOrder: async () => orderResult({ result: { id: 'PP-1', status: 'COMPLETED', purchaseUnits: [{ payments: { captures: [capture({ amount: { currency_code: 'GBP', value: '1.00' } })] } }] } }), paidTransition });
    expect(r.applied.held).toBe(true);
    expect(r.applied.reasons).toEqual(['AMOUNT_MISMATCH']);
    expect(await CaptureLedger.countDocuments({ reconciliationState: 'mismatch_hold' })).toBe(1);
    expect(await FulfilmentOutbox.countDocuments({})).toBe(0);
  });

  it('HOOK-11 / PAY-11: a DENIED event after completion leaves the financial state intact', async () => {
    const a = await makeAttempt();
    const d1 = await recordVerifiedEvent({ environment: 'sandbox', webhookId: 'WH-1', event: completedEvent('EV-1') });
    await processInboxEvent(d1.doc, { getOrder: async () => orderResult(), paidTransition });
    const d2 = await recordVerifiedEvent({ environment: 'sandbox', webhookId: 'WH-1', event: { id: 'EV-2', event_type: 'PAYMENT.CAPTURE.DENIED', resource_type: 'capture', resource: { id: 'CAP-1', supplementary_data: { related_ids: { order_id: 'PP-1' } } } } });
    await processInboxEvent(d2.doc, { getOrder: async () => orderResult(), paidTransition });
    expect((await PaymentAttempt.findById(a._id)).state).toBe('COMPLETED');
  });

  it('HOOK-04: a refund event before any local capture records nothing invented', async () => {
    await makeAttempt('APPROVED');
    const d = await recordVerifiedEvent({ environment: 'sandbox', webhookId: 'WH-1', event: { id: 'EV-R', event_type: 'PAYMENT.CAPTURE.REFUNDED', resource_type: 'refund', resource: { id: 'REF-1', amount: { currency_code: 'GBP', value: '105.44' }, supplementary_data: { related_ids: { order_id: 'PP-1', capture_id: 'CAP-1' } } } } });
    const r = await processInboxEvent(d.doc, { getOrder: async () => orderResult(), paidTransition });
    expect(r.state).toBe('processed');
    expect(await CaptureLedger.countDocuments({})).toBe(0);
    expect((await WebhookInbox.findOne({ eventId: 'EV-R' })).processingState).toBe('processed');
  });

  it('refuses to record an event without an id', async () => {
    await expect(recordVerifiedEvent({ environment: 'sandbox', webhookId: 'WH-1', event: { event_type: 'X' } })).rejects.toThrow(/event id/i);
  });
});
