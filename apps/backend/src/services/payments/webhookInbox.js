// Verified webhook inbox (Expanded Checkout plan §9).
//
// Verification happens before anything here (paypalWebhookVerificationService,
// fail-closed). An accepted event is then stored durably — deduplicated by
// (provider, environment, event id) — BEFORE the provider is acknowledged,
// and processed through the same reducer as the synchronous capture so a
// race between the two yields exactly one ledger row and one fulfilment.

import WebhookInbox from '../../models/WebhookInbox.js';
import PaymentAttempt from '../../models/PaymentAttempt.js';
import CaptureLedger from '../../models/CaptureLedger.js';
import { toPence } from '../../utils/money.js';
import { logPaymentEvent } from '../../utils/logger.js';
import { applyCompletedCapture, extractCapture } from './paymentProcessor.js';
import { canTransition, transition } from './stateMachine.js';

const ACCEPTED_EVENT_TYPES = new Set([
  'PAYMENT.CAPTURE.COMPLETED',
  'PAYMENT.CAPTURE.PENDING',
  'PAYMENT.CAPTURE.DECLINED', // Payments v2
  'PAYMENT.CAPTURE.DENIED',   // legacy Payments v1 name — still subscribed for old orders
  'PAYMENT.CAPTURE.REFUNDED',
  'CHECKOUT.ORDER.APPROVED'
]);

const parsePence = (value) => {
  if (value === undefined || value === null) return undefined;
  try { return toPence(String(value)); } catch { return undefined; }
};

const relatedIds = (resource) => ({
  orderId: resource?.supplementary_data?.related_ids?.order_id || resource?.custom_id || null,
  captureId: resource?.supplementary_data?.related_ids?.capture_id || (resource?.resource_type === 'capture' ? resource?.id : null)
});

/** Persist an accepted event; returns { doc, duplicate }. */
export const recordVerifiedEvent = async ({ environment, webhookId, event }) => {
  if (!event?.id) throw new Error('Webhook event has no event id');
  const resource = event.resource || {};
  const ids = relatedIds(resource);
  const base = {
    provider: 'paypal',
    environment,
    eventId: event.id,
    webhookId,
    eventType: event.event_type,
    resourceType: resource.resource_type || event.resource_type || null,
    resourceId: resource.id || null,
    relatedOrderId: ids.orderId,
    relatedCaptureId: ids.captureId,
    amountPence: parsePence(resource.amount?.value),
    currency: resource.amount?.currency_code,
    verification: { verified: true, at: new Date() },
    receivedAt: new Date(),
    processingState: 'accepted'
  };
  // Pre-check first (fast path; also correct before the unique index has
  // been built on a fresh database), then rely on the unique index for the
  // concurrent case.
  const key = { provider: 'paypal', environment, eventId: event.id };
  const existing = await WebhookInbox.findOne(key);
  if (existing) return { doc: existing, duplicate: true };
  try {
    const doc = await WebhookInbox.create(base);
    return { doc, duplicate: false };
  } catch (error) {
    if (error?.code === 11000) return { doc: await WebhookInbox.findOne(key), duplicate: true };
    throw error;
  }
};

const findAttempt = async (doc) => {
  const byOrder = doc.relatedOrderId ? await PaymentAttempt.findOne({ paypalOrderId: doc.relatedOrderId }) : null;
  if (byOrder) return byOrder;
  if (doc.resourceId) {
    const byCapture = await PaymentAttempt.findOne({ captureId: doc.resourceId });
    if (byCapture) return byCapture;
    const ledger = await CaptureLedger.findOne({ captureId: doc.resourceId, environment: doc.environment });
    if (ledger) return PaymentAttempt.findOne({ attemptId: ledger.attemptId });
  }
  return null;
};

const settle = async (doc, state, extra = {}) => {
  doc.processingState = state;
  doc.processedAt = new Date();
  Object.assign(doc, extra);
  await doc.save();
};

/**
 * Process one stored event. `getOrder(paypalOrderId)` returns the
 * authoritative Orders v2 resource (fetched with our credentials, which is
 * itself the payee/environment check); `paidTransition` is the flow's.
 */
export const processInboxEvent = async (doc, { getOrder, paidTransition }) => {
  doc.attempts = (doc.attempts || 0) + 1;
  const eventType = doc.eventType;

  if (!ACCEPTED_EVENT_TYPES.has(eventType)) {
    await settle(doc, 'ignored', { lastError: `event type ${eventType} is not configured` });
    return { state: 'ignored' };
  }

  if (eventType === 'CHECKOUT.ORDER.APPROVED') {
    const attempt = await findAttempt(doc);
    // Approval is tracked, never fulfilled on (PAY-02)
    if (attempt && canTransition(attempt.state, 'APPROVED')) { transition(attempt, 'APPROVED', 'webhook'); await attempt.save(); }
    await settle(doc, 'processed');
    return { state: 'processed' };
  }

  if (eventType === 'PAYMENT.CAPTURE.REFUNDED') {
    // Refund resource: id = refund id; related_ids.capture_id = the capture.
    // Cumulative refunded balance lives on the capture ledger; a refund for a
    // capture we never recorded is kept here for reconciliation, not invented.
    const ledger = doc.relatedCaptureId ? await CaptureLedger.findOne({ captureId: doc.relatedCaptureId, environment: doc.environment }) : null;
    if (ledger) {
      ledger.refundedPence = (ledger.refundedPence || 0) + (doc.amountPence || 0);
      ledger.status = ledger.refundedPence >= ledger.amountPence ? 'refunded' : 'partially_refunded';
      await ledger.save();
      await settle(doc, 'processed');
      return { state: 'processed', ledgerStatus: ledger.status };
    }
    await settle(doc, 'processed', { lastError: 'refund for a capture with no local ledger row; recorded for reconciliation' });
    return { state: 'processed', unknownCapture: true };
  }

  if (eventType === 'PAYMENT.CAPTURE.DECLINED' || eventType === 'PAYMENT.CAPTURE.DENIED') {
    const attempt = await findAttempt(doc);
    if (!attempt) { await settle(doc, 'quarantined', { lastError: 'declined capture with no local attempt' }); return { state: 'quarantined' }; }
    if (canTransition(attempt.state, 'DECLINED')) { transition(attempt, 'DECLINED', 'webhook'); await attempt.save(); }
    // COMPLETED never regresses (canTransition is false) — PAY-11
    await settle(doc, 'processed');
    return { state: 'processed', attemptState: attempt.state };
  }

  // PAYMENT.CAPTURE.COMPLETED / PENDING
  const attempt = await findAttempt(doc);
  if (!attempt) {
    await settle(doc, 'quarantined', { lastError: 'completed capture with no local attempt; alert operations' });
    return { state: 'quarantined' };
  }
  let result;
  try {
    const order = await getOrder(attempt.paypalOrderId);
    result = order?.result || order;
  } catch (error) {
    doc.lastError = `authoritative lookup failed: ${String(error?.message || error)}`.slice(0, 500);
    await settle(doc, 'failed');
    return { state: 'failed', error: doc.lastError };
  }
  const capture = extractCapture(result);
  if (eventType === 'PAYMENT.CAPTURE.PENDING' || capture?.status === 'PENDING') {
    if (canTransition(attempt.state, 'PENDING')) { transition(attempt, 'PENDING', 'webhook'); await attempt.save(); }
    await settle(doc, 'processed');
    return { state: 'processed', attemptState: attempt.state };
  }
  const applied = await applyCompletedCapture({
    attempt: PaymentAttempt.findById(attempt._id),
    capture,
    source: 'webhook',
    paidTransition,
    order: { id: result.id, environment: attempt.environment }
  });
  await settle(doc, 'processed');
  return { state: 'processed', applied };
};

/**
 * Ledger + amount check for the flash-service and Aegis flows, whose paid
 * transitions live on their own order documents. Records the real capture
 * once per capture id (so a second event id for the same capture is a no-op)
 * and reports whether the amount matches the order's expected total.
 */
export const recordFlowCapture = async ({ environment, orderKind, orderId, paypalOrderId, capture, expectedPence }) => {
  const reasons = [];
  let amountPence = 0;
  try { amountPence = toPence(capture.amount?.value ?? '0'); } catch { reasons.push('AMOUNT_UNREADABLE'); }
  if (capture.status && capture.status !== 'COMPLETED') reasons.push('NOT_COMPLETED');
  if (expectedPence !== undefined && amountPence !== expectedPence) reasons.push('AMOUNT_MISMATCH');
  const token = randomToken();
  const row = await CaptureLedger.findOneAndUpdate(
    { environment, captureId: capture.id },
    { $setOnInsert: {
      attemptId: `legacy:${orderKind}:${orderId}`,
      orderKind,
      orderId,
      paypalOrderId,
      amountPence: amountPence || 1,
      currency: capture.amount?.currency_code || 'GBP',
      source: 'webhook',
      reconciliationState: reasons.length ? 'mismatch_hold' : 'matched',
      mismatchReasons: reasons,
      transitionApplied: !reasons.length,
      capturedAt: capture.create_time ? new Date(capture.create_time) : new Date(),
      insertionToken: token
    } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  const first = row.insertionToken === token;
  if (reasons.length) logPaymentEvent('flow_capture_mismatch', { orderKind, orderId, captureId: capture.id, reasons, amountPence, expectedPence });
  return { ok: reasons.length === 0, reasons, first, amountPence, alreadyRecorded: !first && row.reconciliationState === 'matched' };
};

const randomToken = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
