import { describe, it, expect, beforeEach } from 'vitest';
import mongoose from 'mongoose';
import PaymentAttempt from '../../../models/PaymentAttempt.js';
import PaymentOperation from '../../../models/PaymentOperation.js';
import CaptureLedger from '../../../models/CaptureLedger.js';
import FulfilmentOutbox from '../../../models/FulfilmentOutbox.js';
import {
  PAYMENT_STATES,
  canTransition,
  assertTransition
} from '../stateMachine.js';
import {
  createAttempt,
  reserveOperation,
  recordOperationResult,
  runCapture,
  validateCapture,
  applyCompletedCapture,
  reconcileAttempt,
  processOutbox
} from '../paymentProcessor.js';

// Plan §5–§7 against REAL persistence (mongodb-memory-server replica set):
// "The race test must run against the actual persistence adapter/transaction
// constraints, not merely an in-memory mock whose calls happen to execute
// sequentially."

const baseQuote = (over = {}) => ({
  quoteId: 'q_1',
  revision: 1,
  currency: 'GBP',
  amountPence: 10544,
  breakdownPence: { itemTotal: 8499, shipping: 2045, tax: 0, discount: 0 },
  items: [{ productId: new mongoose.Types.ObjectId(), variationId: new mongoose.Types.ObjectId(), quantity: 1, unitPricePence: 8499, name: 'GrapheneOS Pixel 8', sku: 'PIX-8-128-OB-A' }],
  expiresAt: new Date(Date.now() + 30 * 60 * 1000),
  ...over
});

const makeAttempt = async (over = {}) =>
  createAttempt({
    orderKind: 'store',
    ownerKey: 'guest:abc',
    ownerType: 'guest',
    customerEmail: 'buyer@example.com',
    method: 'paypal',
    quote: baseQuote(),
    environment: 'sandbox',
    ...over
  });

const completedCapture = (over = {}) => ({
  id: 'CAPTURE-1',
  status: 'COMPLETED',
  amount: { currency_code: 'GBP', value: '105.44' },
  final_capture: true,
  ...over
});

// A paid transition that records its effects as outbox tasks, like the
// store flow will (order + stock inside the transaction, email via outbox).
const paidTransition = async (session, { attempt }) => {
  await FulfilmentOutbox.collection.insertOne(
    { taskKey: `order:${attempt.attemptId}`, effectType: 'order_created', state: 'done' },
    { session }
  );
  return {
    orderId: new mongoose.Types.ObjectId(),
    effects: [{ effectType: 'order_confirmation_email', key: `email:${attempt.attemptId}`, payload: { to: 'buyer@example.com' } }]
  };
};

describe('payment state machine (§7)', () => {
  it('follows the documented happy path and nothing else', () => {
    expect(PAYMENT_STATES).toEqual(expect.arrayContaining(['NEW', 'CREATING', 'AWAITING_CUSTOMER', 'APPROVED', 'CAPTURING', 'COMPLETED', 'PENDING', 'UNKNOWN', 'DECLINED', 'EXPIRED', 'CANCELLED', 'ACTION_REQUIRED', 'EXCEPTION_HOLD']));
    const path = ['NEW', 'CREATING', 'AWAITING_CUSTOMER', 'APPROVED', 'CAPTURING', 'COMPLETED'];
    for (let i = 1; i < path.length; i++) expect(canTransition(path[i - 1], path[i]), `${path[i - 1]}→${path[i]}`).toBe(true);
    expect(canTransition('COMPLETED', 'CANCELLED')).toBe(false);
    expect(canTransition('COMPLETED', 'PENDING')).toBe(false);
    expect(canTransition('DECLINED', 'CAPTURING')).toBe(false);
    expect(() => assertTransition('COMPLETED', 'CANCELLED')).toThrow(/illegal .*transition/i);
  });

  it('allows reconciliation states to resolve to a terminal outcome', () => {
    for (const s of ['UNKNOWN', 'PENDING', 'CAPTURING']) {
      expect(canTransition(s, 'COMPLETED'), `${s}→COMPLETED`).toBe(true);
      expect(canTransition(s, 'DECLINED'), `${s}→DECLINED`).toBe(true);
    }
    expect(canTransition('AWAITING_CUSTOMER', 'CANCELLED')).toBe(true);
    expect(canTransition('AWAITING_CUSTOMER', 'EXPIRED')).toBe(true);
  });
});

describe('persisted attempts and operations (§6)', () => {
  it('creates an attempt in NEW with the quote snapshot in pence', async () => {
    const a = await makeAttempt();
    expect(a.state).toBe('NEW');
    expect(a.quote.amountPence).toBe(10544);
    expect(a.paypalOrderId).toBeUndefined();
    expect(a.history).toHaveLength(1);
  });

  it('reserves an operation with a unique request key and reuses it on retry (PAY-05)', async () => {
    const a = await makeAttempt();
    const first = await reserveOperation({ attempt: a, intent: 'capture', requestKey: `capture:${a.attemptId}` });
    expect(first).toMatchObject({ state: 'reserved', intent: 'capture', requestKey: `capture:${a.attemptId}` });
    const again = await reserveOperation({ attempt: a, intent: 'capture', requestKey: `capture:${a.attemptId}` });
    expect(again.operationId).toBe(first.operationId);
    expect(await PaymentOperation.countDocuments({ attemptId: a.attemptId })).toBe(1);
  });

  it('rejects a second monetary operation for the same attempt while one is unresolved (PAY-06)', async () => {
    const a = await makeAttempt();
    await reserveOperation({ attempt: a, intent: 'capture', requestKey: 'k1' });
    await expect(reserveOperation({ attempt: a, intent: 'capture', requestKey: 'k2' })).rejects.toThrow(/unresolved/i);
  });

  it('records results and releases the reservation only on a definitive outcome', async () => {
    const a = await makeAttempt();
    const op = await reserveOperation({ attempt: a, intent: 'capture', requestKey: 'k1' });
    await recordOperationResult({ operation: op, state: 'unknown', error: 'timeout' });
    await expect(reserveOperation({ attempt: a, intent: 'capture', requestKey: 'k2' })).rejects.toThrow(/unresolved/i);
    await recordOperationResult({ operation: op, state: 'failed', error: 'declined' });
    await reserveOperation({ attempt: a, intent: 'capture', requestKey: 'k2' });
    expect(await PaymentOperation.countDocuments({ attemptId: a.attemptId })).toBe(2);
  });
});

describe('validateCapture (§7 "Before enabling fulfilment")', () => {
  const attempt = { quote: { amountPence: 10544, currency: 'GBP' }, paypalOrderId: 'PP-1', environment: 'sandbox', payee: 'merchant@example.com' };

  it('accepts a completed capture that matches amount, currency, payee, environment and order', () => {
    const r = validateCapture(completedCapture(), { attempt, capture: { order_id: 'PP-1' } });
    expect(r).toEqual({ ok: true, reasons: [] });
  });

  it('flags every mismatch class as a hold, never a silent failure (PAY-12)', () => {
    expect(validateCapture(completedCapture({ amount: { currency_code: 'GBP', value: '100.00' } }), { attempt, order: { id: 'PP-1' } }).reasons).toEqual(['AMOUNT_MISMATCH']);
    expect(validateCapture(completedCapture({ amount: { currency_code: 'USD', value: '105.44' } }), { attempt }).reasons).toEqual(['CURRENCY_MISMATCH']);
    expect(validateCapture(completedCapture({ status: 'PENDING' }), { attempt }).reasons).toEqual(['NOT_COMPLETED']);
    expect(validateCapture(completedCapture(), { attempt, order: { id: 'PP-OTHER' } }).reasons).toEqual(['ORDER_MISMATCH']);
    expect(validateCapture(completedCapture(), { attempt, order: { id: 'PP-1', environment: 'live' } }).reasons).toEqual(['ENVIRONMENT_MISMATCH']);
    expect(validateCapture(completedCapture(), { attempt, order: { id: 'PP-1' }, payee: 'someone-else@example.com' }).reasons).toEqual(['PAYEE_MISMATCH']);
    expect(validateCapture(completedCapture(), { attempt, payee: 'someone-else@example.com' }).reasons).toEqual(['PAYEE_MISMATCH']);
  });

  it('accepts an absent payee in the event payload only when the authoritative resource is looked up', () => {
    // No payee anywhere → must look up the order; the caller passes the authoritative payee
    expect(validateCapture(completedCapture(), { attempt, order: { id: 'PP-1' }, payee: undefined }).reasons).toEqual([]);
    expect(validateCapture(completedCapture(), { attempt, order: { id: 'PP-1' }, payee: 'x@y.z' }).reasons).toEqual(['PAYEE_MISMATCH']);
  });
});

describe('runCapture + applyCompletedCapture against real persistence', () => {
  it('PAY-01: one paid transition, one ledger row, deduplicated outbox task', async () => {
    const a = await makeAttempt({ paypalOrderId: 'PP-1' });
    a.state = 'APPROVED'; await a.save();
    const provider = { captureOrder: async () => ({ result: { id: 'PP-1', status: 'COMPLETED', purchaseUnits: [{ payments: { captures: [completedCapture()] } }] } }) };
    const r = await runCapture({ attempt: a, provider, paidTransition });
    expect(r.state).toBe('COMPLETED');
    expect(r.capture.applied).toBe(true);
    expect(await CaptureLedger.countDocuments({ attemptId: a.attemptId })).toBe(1);
    expect(await FulfilmentOutbox.countDocuments({ taskKey: `email:${a.attemptId}` })).toBe(1);
    expect((await PaymentAttempt.findById(a._id)).state).toBe('COMPLETED');
  });

  it('PAY-04: capture succeeds but the response is lost → UNKNOWN → reconciliation finds the same capture, no second charge', async () => {
    const a = await makeAttempt({ paypalOrderId: 'PP-1' });
    a.state = 'APPROVED'; await a.save();
    const provider = {
      captureCalls: 0,
      captureOrder: async () => { provider.captureCalls++; throw new Error('ETIMEDOUT'); },
      getOrder: async () => ({ result: { id: 'PP-1', status: 'COMPLETED', purchaseUnits: [{ payments: { captures: [completedCapture()] } }] } })
    };
    const r = await runCapture({ attempt: a, provider, paidTransition });
    expect(r.state).toBe('UNKNOWN');
    expect(await CaptureLedger.countDocuments({})).toBe(0);
    expect(await FulfilmentOutbox.countDocuments({})).toBe(0);

    const rec = await reconcileAttempt({ attemptId: a.attemptId, provider, paidTransition });
    expect(rec.state).toBe('COMPLETED');
    expect(await CaptureLedger.countDocuments({ captureId: 'CAPTURE-1' })).toBe(1);
    expect(await FulfilmentOutbox.countDocuments({ taskKey: `email:${a.attemptId}` })).toBe(1);
    // reconciliation must look the order up, never re-capture
    expect(provider.captureCalls).toBe(1); // the one attempt that timed out, above
  });

  it('PAY-05: two concurrent capture requests produce one ledger row and one fulfilment', async () => {
    const a = await makeAttempt({ paypalOrderId: 'PP-1' });
    a.state = 'APPROVED'; await a.save();
    const provider = { captureOrder: async () => ({ result: { id: 'PP-1', status: 'COMPLETED', purchaseUnits: [{ payments: { captures: [completedCapture()] } }] } }) };
    const [r1, r2] = await Promise.all([
      runCapture({ attempt: a, provider, paidTransition }),
      runCapture({ attempt: PaymentAttempt.findById(a._id), provider, paidTransition })
    ]);
    expect(await CaptureLedger.countDocuments({ captureId: 'CAPTURE-1' })).toBe(1);
    expect(await FulfilmentOutbox.countDocuments({ taskKey: `order:${a.attemptId}` })).toBe(1);
    const states = [r1.state, r2.state].sort();
    expect(states).toEqual(['COMPLETED', 'COMPLETED']);
    expect([r1.capture.applied, r2.capture.applied].filter(Boolean)).toHaveLength(1);
  });

  it('PAY-08: provider says already captured on retry → retrieve and validate the existing capture, no new order', async () => {
    const a = await makeAttempt({ paypalOrderId: 'PP-1' });
    a.state = 'CAPTURING'; await a.save();
    await CaptureLedger.create({ environment: 'sandbox', captureId: 'CAPTURE-OLD', attemptId: a.attemptId, orderKind: 'store', paypalOrderId: 'PP-1', amountPence: 10544, currency: 'GBP', source: 'capture_response' });
    const provider = {
      captureCalls: 0,
      captureOrder: async () => { provider.captureCalls++; throw new Error('ORDER_ALREADY_CAPTURED'); },
      getOrder: async () => ({ result: { id: 'PP-1', status: 'COMPLETED', purchaseUnits: [{ payments: { captures: [completedCapture({ id: 'CAPTURE-OLD' })] } }] } })
    };
    const r = await reconcileAttempt({ attemptId: a.attemptId, provider, paidTransition });
    expect(r.state).toBe('COMPLETED');
    expect(await CaptureLedger.countDocuments({})).toBe(1);
    expect(provider.captureCalls).toBe(0);
  });

  it('PAY-12: wrong amount → hold, ledger records the real money, nothing fulfilled', async () => {
    const a = await makeAttempt({ paypalOrderId: 'PP-1' });
    a.state = 'APPROVED'; await a.save();
    const provider = { captureOrder: async () => ({ result: { id: 'PP-1', status: 'COMPLETED', purchaseUnits: [{ payments: { captures: [completedCapture({ amount: { currency_code: 'GBP', value: '99.00' } })] } }] } }) };
    const r = await runCapture({ attempt: a, provider, paidTransition });
    expect(r.state).toBe('EXCEPTION_HOLD');
    expect(await FulfilmentOutbox.countDocuments({})).toBe(0);
    const held = await PaymentAttempt.findById(a._id);
    expect(held.exception.reasons).toEqual(['AMOUNT_MISMATCH']);
    // The real payment is recorded, never discarded
    expect(await CaptureLedger.countDocuments({ captureId: 'CAPTURE-1', reconciliationState: 'mismatch_hold' })).toBe(1);
  });

  it('PAY-11: a cancel/pending signal after completion cannot regress the financial state', async () => {
    const a = await makeAttempt({ paypalOrderId: 'PP-1' });
    a.state = 'APPROVED'; await a.save();
    const provider = { captureOrder: async () => ({ result: { id: 'PP-1', status: 'COMPLETED', purchaseUnits: [{ payments: { captures: [completedCapture()] } }] } }) };
    await runCapture({ attempt: a, provider, paidTransition });
    const r = await applyCompletedCapture({ attempt: PaymentAttempt.findById(a._id), capture: completedCapture(), source: 'webhook', paidTransition, nonPaymentSignal: 'CANCELLED' });
    expect(r.applied).toBe(false);
    expect((await PaymentAttempt.findById(a._id)).state).toBe('COMPLETED');
    expect(await FulfilmentOutbox.countDocuments({ taskKey: `email:${a.attemptId}` })).toBe(1);
  });

  it('PAY-14: two genuine captures for one attempt → both recorded, one fulfilment', async () => {
    const a = await makeAttempt({ paypalOrderId: 'PP-1' });
    a.state = 'APPROVED'; await a.save();
    const r1 = await applyCompletedCapture({ attempt: PaymentAttempt.findById(a._id), capture: completedCapture({ id: 'CAP-A' }), source: 'capture_response', paidTransition });
    const r2 = await applyCompletedCapture({ attempt: PaymentAttempt.findById(a._id), capture: completedCapture({ id: 'CAP-B' }), source: 'webhook', paidTransition });
    expect(r1.applied).toBe(true);
    expect(r2.applied).toBe(false);
    expect(await CaptureLedger.countDocuments({})).toBe(2);
    expect(await FulfilmentOutbox.countDocuments({ taskKey: `order:${a.attemptId}` })).toBe(1);
    const second = await CaptureLedger.findOne({ captureId: 'CAP-B' });
    expect(second.reconciliationState).toBe('duplicate_capture_hold');
  });

  it('processOutbox runs pending effects once and keeps failures for retry (REFUND-08)', async () => {
    const a = await makeAttempt({ paypalOrderId: 'PP-1' });
    a.state = 'APPROVED'; await a.save();
    const provider = { captureOrder: async () => ({ result: { id: 'PP-1', status: 'COMPLETED', purchaseUnits: [{ payments: { captures: [completedCapture()] } }] } }) };
    await runCapture({ attempt: a, provider, paidTransition });
    let calls = 0;
    const handlers = { order_confirmation_email: async () => { calls++; if (calls === 1) throw new Error('SES down'); } };
    const failed = await processOutbox({ handlers });
    expect(failed.filter((t) => t.state === 'failed')).toHaveLength(1);
    const ok = await processOutbox({ handlers, now: new Date(Date.now() + 60_000) });
    expect(calls).toBe(2);
    expect(ok.filter((t) => t.state === 'done')).toHaveLength(1);
    const task = await FulfilmentOutbox.findOne({ effectType: 'order_confirmation_email' });
    expect(task.attempts).toBe(2);
    expect(task.state).toBe('done');
  });
});
