// Scheduled reconciliation (Expanded Checkout plan §9, §14 "Scheduled
// reconciliation job"). Revisits:
//   - attempts left in CAPTURING / PENDING / UNKNOWN (lost responses, closed
//     browsers, missing events) — looked up at the provider, never re-captured;
//   - ledger rows whose paid transition never committed (stock, crash) — the
//     transition is retried exactly once more;
//   - inbox events that failed to process — retried with bounded attempts;
//   - outbox tasks — drained through their idempotent handlers.
// Bounded and non-throwing so a provider outage cannot create a retry storm.

import PaymentAttempt from '../../models/PaymentAttempt.js';
import WebhookInbox from '../../models/WebhookInbox.js';
import { logError } from '../../utils/logger.js';
import {
  findReconcilableAttempts,
  findUnappliedCaptures,
  reconcileAttempt,
  applyCompletedCapture,
  processOutbox,
  extractCapture
} from './paymentProcessor.js';
import { processInboxEvent } from './webhookInbox.js';
import { storePaidTransition, createStoreOutboxHandlers } from './storeCheckout.js';

const MAX_EVENT_ATTEMPTS = 5;

export const runReconciliation = async ({ ordersController, emailService, olderThanMs = 60_000, limit = 50, paidTransition } = {}) => {
  const summary = { completed: 0, failed: 0, recovered: 0, eventsRetried: 0, outboxProcessed: 0, skipped: false };
  if (!ordersController || typeof ordersController.getOrder !== 'function') {
    summary.skipped = true;
    // Outbox can still drain without the provider
    try {
      const tasks = await processOutbox({ handlers: createStoreOutboxHandlers({ emailService }), limit });
      summary.outboxProcessed = tasks.length;
    } catch (error) { logError(error, { context: 'reconciliation_outbox' }); }
    return summary;
  }
  const provider = {
    getOrder: (id) => ordersController.getOrder({ id }),
    captureOrder: async () => { throw new Error('reconciliation must never capture'); }
  };
  const transition = paidTransition || storePaidTransition({});
  const handlers = createStoreOutboxHandlers({ emailService });

  for (const attempt of await findReconcilableAttempts({ olderThanMs, limit })) {
    try {
      const r = await reconcileAttempt({ attemptId: attempt.attemptId, provider, paidTransition: transition });
      if (r.state === 'COMPLETED') summary.completed += 1;
      else if (r.reason === 'lookup_failed') summary.failed += 1;
    } catch (error) {
      summary.failed += 1;
      logError(error, { context: 'reconciliation_attempt', attemptId: attempt.attemptId });
    }
  }

  for (const row of await findUnappliedCaptures({ limit })) {
    try {
      const attempt = await PaymentAttempt.findOne({ attemptId: row.attemptId });
      if (!attempt) continue;
      const order = await provider.getOrder(attempt.paypalOrderId);
      const result = order?.result || order;
      const capture = extractCapture(result);
      if (!capture || capture.id !== row.captureId) continue;
      const applied = await applyCompletedCapture({
        attempt: PaymentAttempt.findById(attempt._id),
        capture,
        source: 'reconciliation',
        paidTransition: transition,
        order: { id: result.id, environment: attempt.environment }
      });
      if (applied.applied) summary.recovered += 1;
    } catch (error) {
      logError(error, { context: 'reconciliation_unapplied', attemptId: row.attemptId, captureId: row.captureId });
    }
  }

  const failedEvents = await WebhookInbox.find({ processingState: 'failed', attempts: { $lt: MAX_EVENT_ATTEMPTS } }).sort({ receivedAt: 1 }).limit(limit);
  for (const doc of failedEvents) {
    try {
      const r = await processInboxEvent(doc, { getOrder: provider.getOrder, paidTransition: transition });
      if (r.state !== 'failed') summary.eventsRetried += 1;
    } catch (error) {
      logError(error, { context: 'reconciliation_inbox_retry', eventId: doc.eventId });
    }
  }

  try {
    const tasks = await processOutbox({ handlers, limit });
    summary.outboxProcessed = tasks.filter((t) => t.state === 'done').length;
  } catch (error) {
    logError(error, { context: 'reconciliation_outbox' });
  }
  return summary;
};

/**
 * Start the periodic job. Inert under vitest (like the Royal Mail poller);
 * the timer is unref'd so it never keeps the process alive on its own.
 */
export const startPaymentReconciliation = ({ intervalMs = 5 * 60 * 1000, getPayPalClient, emailService } = {}) => {
  if (process.env.NODE_ENV === 'test') return null;
  const tick = async () => {
    try {
      const client = getPayPalClient?.();
      const summary = await runReconciliation({ ordersController: client?.ordersController || null, emailService });
      if (summary.completed || summary.recovered || summary.failed || summary.eventsRetried) {
        console.log(`[reconciliation] completed=${summary.completed} recovered=${summary.recovered} failed=${summary.failed} eventsRetried=${summary.eventsRetried} outboxDone=${summary.outboxProcessed}`);
      }
    } catch (error) {
      logError(error, { context: 'reconciliation_tick' });
    }
  };
  const timer = setInterval(tick, intervalMs);
  timer.unref?.();
  return timer;
};
