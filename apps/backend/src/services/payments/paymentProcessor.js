// Shared server-side payment service (Expanded Checkout plan §5–§7).
//
// Every financial operation belongs to one PaymentAttempt:
//   reserve a PaymentOperation (persisted before the provider call, its
//   requestKey is the PayPal-Request-Id) → call the provider → validate the
//   authoritative capture → gate the paid transition on a unique
//   CaptureLedger row → run the paid transition + enqueue fulfilment effects
//   in ONE transaction. The same applyCompletedCapture reducer serves the
//   synchronous capture response, verified webhooks and reconciliation, so
//   a race between them produces exactly one ledger row and one fulfilment.
//
// The provider is injected ({ captureOrder, getOrder }) so the same code is
// exercised in tests against real persistence without the PayPal network.

import { randomUUID, createHash } from 'crypto';
import mongoose from 'mongoose';
import PaymentAttempt from '../../models/PaymentAttempt.js';
import PaymentOperation from '../../models/PaymentOperation.js';
import CaptureLedger from '../../models/CaptureLedger.js';
import FulfilmentOutbox from '../../models/FulfilmentOutbox.js';
import { toPence, sumPence, assertSupportedCurrency, assertPositivePence } from '../../utils/money.js';
import { transition, canTransition, CAN_COMPLETE_FROM, RECONCILABLE } from './stateMachine.js';

const UNRESOLVED_OPERATION_STATES = ['reserved', 'sent', 'unknown'];
const backoffMs = (attempts) => Math.min(60 * 60 * 1000, 10_000 * 2 ** Math.max(0, attempts - 1));

const now = () => new Date();

/** Validate a quote snapshot at the moment it is taken (MONEY-01/03). */
export const assertQuoteIntegrity = (quote) => {
  assertSupportedCurrency(quote?.currency);
  assertPositivePence(quote?.amountPence);
  const { itemTotal, shipping, tax = 0, discount = 0 } = quote.breakdownPence;
  const computedItems = sumPence((quote.items || []).map((i) => i.unitPricePence * i.quantity));
  if (computedItems !== itemTotal) throw new Error('Quote item total does not match its items');
  const total = sumPence([itemTotal, shipping, tax]) - discount;
  if (total !== quote.amountPence) throw new Error('Quote total does not match its breakdown');
  for (const item of quote.items || []) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1) throw new Error('Quote item quantity must be a positive integer');
  }
  return true;
};

export const createAttempt = async ({ orderKind, ownerKey, ownerType, customerEmail, method, quote, environment, orderRef = {}, paypalOrderId }) => {
  assertQuoteIntegrity(quote);
  return PaymentAttempt.create({
    attemptId: `att_${randomUUID()}`,
    orderKind,
    orderRef,
    ownerKey,
    ownerType,
    customerEmail,
    quote,
    environment,
    method,
    ...(paypalOrderId ? { paypalOrderId } : {}),
    state: 'NEW',
    history: [{ state: 'NEW', at: now(), source: 'create' }]
  });
};

const fingerprint = (payload) => createHash('sha256').update(JSON.stringify(payload)).digest('hex');

/**
 * Persist the intent to call the provider. Reusing the same requestKey
 * returns the existing operation (retry semantics); a different requestKey
 * while another operation for the attempt is unresolved is refused (PAY-06).
 */
export const reserveOperation = async ({ attempt, intent, requestKey, payload = {} }) => {
  const unresolved = await PaymentOperation.findOne({ attemptId: attempt.attemptId, state: { $in: UNRESOLVED_OPERATION_STATES } });
  if (unresolved && unresolved.requestKey !== requestKey) {
    throw new Error(`Attempt ${attempt.attemptId} already has an unresolved ${unresolved.intent} operation (${unresolved.requestKey})`);
  }
  const existing = await PaymentOperation.findOne({ requestKey });
  if (existing) return existing;
  try {
    return await PaymentOperation.create({
      operationId: `op_${randomUUID()}`,
      attemptId: attempt.attemptId,
      intent,
      requestKey,
      payloadFingerprint: fingerprint(payload),
      state: 'reserved'
    });
  } catch (error) {
    if (error?.code === 11000) return PaymentOperation.findOne({ requestKey });
    throw error;
  }
};

export const markOperationSent = async (operation) => {
  operation.state = 'sent';
  operation.attempts = (operation.attempts || 0) + 1;
  operation.sentAt = now();
  return operation.save();
};

export const recordOperationResult = async ({ operation, state, providerOperationId, result, error }) => {
  operation.state = state;
  if (providerOperationId) operation.providerOperationId = providerOperationId;
  if (result) operation.result = result;
  if (error) operation.error = String(error).slice(0, 500);
  if (state !== 'sent') operation.completedAt = now();
  return operation.save();
};

/** Pull the first capture object out of an Orders v2 order or capture response. */
export const extractCapture = (orderResult) => {
  const unit = orderResult?.purchaseUnits?.[0] || orderResult?.purchase_units?.[0];
  const capture = unit?.payments?.captures?.[0];
  if (!capture) return null;
  // A capture inside a COMPLETED order is completed even if the payload
  // omitted the field; the order-level status is authoritative for it.
  return { ...capture, status: capture.status || orderResult?.status };
};

/**
 * Validate a completed capture against the attempt's expectations (§7).
 * `order` is the authoritative order resource when the caller has one
 * (webhook/reconciliation fetch it; the capture response is the order).
 * `payee` is the authoritative payee when known — a webhook payload that
 * omits it must have looked it up before calling (the adapter does).
 */
export const validateCapture = (capture, { attempt, order, payee } = {}) => {
  const reasons = [];
  if (!capture) return { ok: false, reasons: ['NO_CAPTURE'] };
  if (capture.status !== 'COMPLETED') reasons.push('NOT_COMPLETED');
  const currency = capture.amount?.currency_code;
  if (currency && currency !== attempt.quote.currency) reasons.push('CURRENCY_MISMATCH');
  if (capture.amount?.value !== undefined) {
    const pence = toPence(capture.amount.value);
    if (pence !== attempt.quote.amountPence) reasons.push('AMOUNT_MISMATCH');
  }
  const orderId = order?.id ?? capture.order_id;
  if (orderId && attempt.paypalOrderId && orderId !== attempt.paypalOrderId) reasons.push('ORDER_MISMATCH');
  if (order?.environment && order.environment !== attempt.environment) reasons.push('ENVIRONMENT_MISMATCH');
  const authoritativePayee = payee ?? order?.payee;
  if (authoritativePayee && attempt.payee && authoritativePayee !== attempt.payee) reasons.push('PAYEE_MISMATCH');
  return { ok: reasons.length === 0, reasons };
};

const toLedgerRow = ({ attempt, capture, source, reconciliationState, reasons }) => ({
  environment: attempt.environment,
  captureId: capture.id,
  attemptId: attempt.attemptId,
  orderKind: attempt.orderKind,
  orderId: attempt.orderRef?.orderId,
  paypalOrderId: attempt.paypalOrderId,
  amountPence: toPence(capture.amount?.value ?? '0'),
  currency: capture.amount?.currency_code || attempt.quote.currency,
  source,
  reconciliationState,
  mismatchReasons: reasons || [],
  capturedAt: capture.create_time ? new Date(capture.create_time) : now()
});

/**
 * The single paid transition. Idempotent by capture id: the first caller
 * to insert the ledger row wins; every later delivery of the same capture
 * (webhook after response, retry, second tab) returns { applied: false }.
 *
 * paidTransition(session, { attempt, capture }) runs inside the transaction
 * and returns { orderId, effects: [{ effectType, key, payload }] }.
 */
export const applyCompletedCapture = async ({ attempt: attemptOrQuery, capture, source, paidTransition, nonPaymentSignal }) => {
  const attempt = await attemptOrQuery;
  if (!attempt) throw new Error('applyCompletedCapture: attempt not found');
  if (nonPaymentSignal && attempt.state === 'COMPLETED') {
    // PAY-11: a cancel/pending/denied signal after completion is recorded, never applied
    return { applied: false, duplicate: true, reason: 'already_completed' };
  }
  if (capture?.status !== 'COMPLETED') return { applied: false, reason: 'not_completed' };

  // Gate on the unique ledger row (atomic upsert; insertionToken tells us whether we created it)
  const token = randomUUID();
  const gate = await CaptureLedger.findOneAndUpdate(
    { environment: attempt.environment, captureId: capture.id },
    { $setOnInsert: { ...toLedgerRow({ attempt, capture, source, reconciliationState: 'matched' }), insertionToken: token, transitionApplied: false } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  const weCreatedIt = gate.insertionToken === token;
  if (!weCreatedIt && gate.attemptId !== attempt.attemptId) {
    return { applied: false, duplicate: true, reason: 'capture_belongs_to_other_attempt' };
  }
  if (!weCreatedIt && gate.transitionApplied === true) {
    return { applied: false, duplicate: true, reason: 'already_applied' };
  }

  // Validate the real money before anything is fulfilled (PAY-12)
  const { ok, reasons } = validateCapture(capture, { attempt });
  if (!ok) {
    await CaptureLedger.updateOne({ _id: gate._id }, { $set: { reconciliationState: 'mismatch_hold', mismatchReasons: reasons, transitionApplied: true } });
    if (attempt.state !== 'EXCEPTION_HOLD') {
      transition(attempt, 'EXCEPTION_HOLD', source);
      attempt.exception = { reasons, at: now(), detail: 'capture did not match the quoted order; payment recorded, fulfilment withheld' };
      await attempt.save();
    }
    return { applied: false, held: true, reasons };
  }

  // A second genuine capture for an attempt that already fulfilled: record, hold, never double-fulfil (PAY-14)
  // A second genuine capture for an attempt that already has one (committed
  // or held) is recorded and held — never a second fulfilment (PAY-14).
  const sibling = await CaptureLedger.findOne({ attemptId: attempt.attemptId, captureId: { $ne: capture.id }, transitionApplied: true });
  if (sibling) {
    await CaptureLedger.updateOne({ _id: gate._id }, { $set: { reconciliationState: 'duplicate_capture_hold', transitionApplied: true } });
    return { applied: false, duplicate: true, duplicateCapture: true };
  }

  let outcome = null;
  try {
    await mongoose.connection.transaction(async (session) => {
      const current = await PaymentAttempt.findOne({ _id: attempt._id }).session(session);
      const allowed = gate.reconciliationState === 'matched'
        ? [...CAN_COMPLETE_FROM, 'EXCEPTION_HOLD']
        : CAN_COMPLETE_FROM;
      if (!current || !allowed.includes(current.state)) {
        throw new Error(`attempt ${attempt.attemptId} is in state ${current?.state}; completed capture not applicable`);
      }
      transition(current, 'COMPLETED', source);
      current.captureId = capture.id;
      current.paidAt = now();
      current.reconciliation = { ...current.reconciliation, lastCheckedAt: now() };
      outcome = await paidTransition(session, { attempt: current, capture });
      if (outcome?.orderId) current.orderRef = { ...current.orderRef, orderId: outcome.orderId };
      await current.save({ session });
      for (const effect of outcome?.effects || []) {
        await FulfilmentOutbox.updateOne(
          { taskKey: effect.key },
          { $setOnInsert: { attemptId: attempt.attemptId, orderKind: attempt.orderKind, orderId: outcome.orderId, effectType: effect.effectType, payload: effect.payload, state: 'pending', attempts: 0, nextAttemptAt: now() } },
          { upsert: true, session }
        );
      }
      await CaptureLedger.updateOne({ _id: gate._id }, { $set: { transitionApplied: true, orderId: outcome.orderId } }, { session });
    });
  } catch (error) {
    // Lost the race to a concurrent applier: that is a duplicate, not a failure
    const fresh = await PaymentAttempt.findById(attempt._id);
    if (fresh?.state === 'COMPLETED') return { applied: false, duplicate: true, reason: 'raced_with_concurrent_apply' };
    // Real money exists but the transition did not complete (stock, crash):
    // hold the attempt for operations and keep the ledger row unapplied so
    // recovery can retry the transition (REFUND-09 / HOOK-10).
    if (fresh && fresh.state !== 'COMPLETED' && fresh.state !== 'EXCEPTION_HOLD') {
      transition(fresh, 'EXCEPTION_HOLD', source);
      fresh.exception = { reasons: ['PAID_TRANSITION_FAILED'], at: now(), detail: String(error?.message || error).slice(0, 500) };
      await fresh.save();
    }
    error.held = true;
    throw error;
  }
  attempt.state = 'COMPLETED';
  return { applied: true, orderId: outcome?.orderId };
};

/**
 * Poll an attempt another request is capturing until it leaves the
 * in-flight states or a short timeout passes (then reconciliation owns it).
 */
export const waitForSettlement = async (attemptId, { timeoutMs = 5000, intervalMs = 100 } = {}) => {
  const deadline = now().getTime() + timeoutMs;
  for (;;) {
    const current = await PaymentAttempt.findById(attemptId);
    if (!current) return { state: null };
    if (!RECONCILABLE.includes(current.state)) return { state: current.state };
    if (now().getTime() >= deadline) return { state: current.state, pending: true };
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
};

/** Classify a provider error: a definitive decline vs anything unknown. */
const classifyProviderError = (error) => {
  const text = `${error?.message || ''} ${error?.details?.map?.((d) => d.issue || d.description).join(' ') || ''} ${error?.name || ''}`.toUpperCase();
  if (/ORDER_NOT_APPROVED|PAYER_ACTION_REQUIRED/.test(text)) return 'NOT_APPROVED';
  if (error?.declined === true || /INSTRUMENT_DECLINED|CARD_DECLINED|PAYER_CANNOT_PAY|INSUFFICIENT_FUNDS|DECLINED/.test(text)) return 'DECLINED';
  return 'UNKNOWN';
};

/**
 * First capture attempt for an APPROVED attempt. Reserves the operation,
 * captures, validates and applies. A lost response yields UNKNOWN — a
 * timeout is not a decline — and reconciliation resolves it (PAY-04).
 */
export const runCapture = async ({ attempt: attemptOrQuery, provider, paidTransition }) => {
  const attempt = await attemptOrQuery;
  if (!attempt) throw new Error('runCapture: attempt not found');
  if (attempt.state !== 'APPROVED') {
    throw new Error(`runCapture: attempt ${attempt.attemptId} is ${attempt.state}, not APPROVED`);
  }
  const requestKey = `capture:${attempt.attemptId}`;
  const operation = await reserveOperation({ attempt, intent: 'capture', requestKey, payload: { paypalOrderId: attempt.paypalOrderId, amountPence: attempt.quote.amountPence } });

  // Only one request may take the attempt from APPROVED into CAPTURING. A
  // second tab or a double click loses this conditional update and waits for
  // the first request's outcome instead of starting another monetary call.
  const taken = await PaymentAttempt.findOneAndUpdate(
    { _id: attempt._id, state: 'APPROVED' },
    { $set: { state: 'CAPTURING' }, $push: { history: { state: 'CAPTURING', at: now(), source: 'capture' } } },
    { new: true }
  );
  if (!taken) {
    const settled = await waitForSettlement(attempt._id);
    return { ...settled, capture: { applied: false, duplicate: true, reason: 'capture_already_in_progress' } };
  }
  await markOperationSent(operation);

  let order;
  try {
    order = await provider.captureOrder(attempt.paypalOrderId, { requestKey });
  } catch (error) {
    const outcome = classifyProviderError(error);
    await recordOperationResult({ operation, state: outcome === 'DECLINED' || outcome === 'NOT_APPROVED' ? 'failed' : 'unknown', error });
    const fresh = await PaymentAttempt.findById(attempt._id);
    // Not approved (yet): back to the customer, who may still complete it
    const targetState = outcome === 'NOT_APPROVED' ? 'AWAITING_CUSTOMER' : outcome;
    transition(fresh, targetState, 'capture_error');
    fresh.reconciliation = { ...fresh.reconciliation, nextRetryAt: now() };
    await fresh.save();
    return { state: targetState, outcome, capture: { applied: false }, error: String(error?.message || error) };
  }
  await recordOperationResult({ operation, state: 'succeeded', providerOperationId: attempt.paypalOrderId });
  const capture = extractCapture(order?.result || order);
  try {
    const applied = await applyCompletedCapture({ attempt: PaymentAttempt.findById(attempt._id), capture, source: 'capture_response', paidTransition });
    const fresh = await PaymentAttempt.findById(attempt._id);
    return { state: fresh.state, capture: applied };
  } catch (error) {
    if (!error.held) throw error;
    // Real money exists but the transition could not complete: held for ops
    const fresh = await PaymentAttempt.findById(attempt._id);
    return { state: fresh.state, capture: { applied: false, held: true, reasons: fresh.exception?.reasons || [] }, error: String(error?.message || error) };
  }
};

/**
 * Resolve an attempt left in CAPTURING/PENDING/UNKNOWN by looking the order
 * up — never by capturing again (PAY-04, PAY-08, PAY-09).
 */
export const reconcileAttempt = async ({ attemptId, provider, paidTransition, payee }) => {
  const attempt = await PaymentAttempt.findOne({ attemptId });
  if (!attempt) return { state: null, reason: 'not_found' };
  const checks = (attempt.reconciliation?.checks || 0) + 1;
  let order;
  try {
    order = await provider.getOrder(attempt.paypalOrderId);
  } catch (error) {
    attempt.reconciliation = { lastCheckedAt: now(), checks, nextRetryAt: new Date(now().getTime() + backoffMs(checks)) };
    await attempt.save();
    return { state: attempt.state, reason: 'lookup_failed', error: String(error?.message || error) };
  }
  const result = order?.result || order;
  const capture = extractCapture(result);
  attempt.reconciliation = { ...attempt.reconciliation, lastCheckedAt: now(), checks, nextRetryAt: new Date(now().getTime() + backoffMs(checks)) };
  if (capture?.status === 'COMPLETED') {
    const applied = await applyCompletedCapture({ attempt: PaymentAttempt.findById(attempt._id), capture, source: 'reconciliation', paidTransition, order: { id: result.id, environment: attempt.environment }, payee });
    const fresh = await PaymentAttempt.findById(attempt._id);
    return { state: fresh.state, capture: applied };
  }
  if (capture?.status === 'PENDING') {
    if (canTransition(attempt.state, 'PENDING')) { transition(attempt, 'PENDING', 'reconciliation'); await attempt.save(); }
    return { state: attempt.state, reason: 'capture_pending' };
  }
  if (capture?.status === 'DECLINED' || result?.status === 'VOIDED') {
    if (canTransition(attempt.state, 'DECLINED')) { transition(attempt, 'DECLINED', 'reconciliation'); await attempt.save(); }
    return { state: attempt.state, reason: 'declined' };
  }
  // Approved but not captured: safe for the customer to try again later
  await attempt.save();
  return { state: attempt.state, reason: `provider_status_${result?.status || 'unknown'}` };
};

/** Ledger rows whose paid transition never completed: retry them. */
export const findUnappliedCaptures = async ({ limit = 50 } = {}) =>
  CaptureLedger.find({ reconciliationState: 'matched', transitionApplied: { $ne: true } }).sort({ createdAt: 1 }).limit(limit);

/** Find attempts that reconciliation should revisit. */
export const findReconcilableAttempts = async ({ olderThanMs = 60_000, limit = 50 } = {}) => {
  const cutoff = new Date(now().getTime() - olderThanMs);
  return PaymentAttempt.find({ state: { $in: RECONCILABLE }, updatedAt: { $lt: cutoff } }).sort({ updatedAt: 1 }).limit(limit);
};

/**
 * Process pending/failed outbox tasks with bounded exponential backoff.
 * handlers: { [effectType]: async (task) => {} }. Returns the processed tasks.
 */
export const processOutbox = async ({ handlers = {}, limit = 100, now: at = now() } = {}) => {
  const tasks = await FulfilmentOutbox.find({ state: { $in: ['pending', 'failed'] }, nextAttemptAt: { $lte: at } }).sort({ nextAttemptAt: 1 }).limit(limit);
  for (const task of tasks) {
    task.attempts = (task.attempts || 0) + 1;
    const handler = handlers[task.effectType];
    try {
      if (!handler) throw new Error(`no handler for effect ${task.effectType}`);
      await handler(task);
      task.state = 'done';
      task.completedAt = now();
      task.lastError = undefined;
    } catch (error) {
      task.state = 'failed';
      task.lastError = String(error?.message || error).slice(0, 500);
      task.nextAttemptAt = new Date(now().getTime() + backoffMs(task.attempts));
    }
    await task.save();
  }
  return tasks;
};
