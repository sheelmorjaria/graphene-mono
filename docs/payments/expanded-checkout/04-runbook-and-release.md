# Expanded Checkout — operations runbook, release and rollback

Status 16 December 2026. Everything below is in place in code except where
marked **not yet**. Owner for operational decisions: Sheel Morjaria.

## Feature flags (backend env, CapRover backend app)

| Variable | Default | Turns on |
|---|---|---|
| `PAYPAL_EXPANDED_CHECKOUT_ENABLED` | off | `/api/checkout/*`, `/api/paypal/*`, the v6 methods in `/api/payments/methods` |
| `PAYPAL_GUEST_CARDS_ENABLED` | off | debit/credit card (Card Fields) |
| `PAYPAL_APPLE_PAY_ENABLED` | off | Apple Pay — refuses to configure without `PAYPAL_APPLE_PAY_DOMAINS` |
| `PAYPAL_GOOGLE_PAY_ENABLED` | off | Google Pay |
| `PAYPAL_PAY_LATER_ENABLED` | off | Pay Later (UK + GBP + hardware baskets only) |
| `PAYPAL_CREDIT_STANDALONE_ENABLED` | off | standalone PayPal Credit — **refuses** without `PAYPAL_CREDIT_APPROVAL_REF` |

Frontend: `VITE_PAYPAL_SDK_ENV` (unset = live host; `sandbox` fails a
production build). Build gate: `node scripts/validate-payment-config.mjs`.

Turning a method off (SAFE-09): set its flag to anything but `true`/`1`,
restart the backend. New selection stops immediately; in-flight attempts,
webhooks, reconciliation and refunds keep running — do not remove the
models or the routes.

## Reconciliation

Runs every 5 minutes (`startPaymentReconciliation`, unref'd, inert under
vitest). Each tick:

1. attempts in `CAPTURING`/`PENDING`/`UNKNOWN` older than 60 s → provider
   `getOrder` lookup → completed capture applied, declined/expired marked,
   otherwise left with backoff;
2. `CaptureLedger` rows with `transitionApplied: false` and
   `reconciliationState: matched` → paid transition retried once (stock back,
   crash window);
3. `WebhookInbox` events in `failed` with fewer than 5 attempts → reprocessed;
4. `FulfilmentOutbox` tasks (`order_confirmation_email`) → drained with
   exponential backoff (10 s × 2ⁿ, capped at 1 h).

Log line per tick when anything happened:
`[reconciliation] completed= recovered= failed= eventsRetried= outboxDone=`.

## Runbook entries

| Symptom | Look at | Action |
|---|---|---|
| Customer saw "being confirmed" and no email | `PaymentAttempt` by `attemptId` (state `UNKNOWN`/`PENDING`), `[reconciliation]` lines | Wait one tick; if the provider lookup keeps failing, check PayPal API status; never re-run capture by hand |
| Payment taken, no order | `PaymentAttempt.state = EXCEPTION_HOLD` with `exception.reasons`; `CaptureLedger` row `mismatch_hold` or matched/unapplied | Mismatch → verify in PayPal dashboard, contact customer, refund via admin if appropriate (PAY-12/17). Transition failure (stock) → restock and let reconciliation retry, or refund |
| Duplicate capture suspected | `CaptureLedger` rows with `reconciliationState: duplicate_capture_hold` for the attempt | Both are real money; refund the excess through the normal admin refund; never delete a ledger row |
| Webhook rejected 401 | `paypal_webhook_signature_rejected` log | Check the three `PAYPAL_*_WEBHOOK_ID` values against the PayPal dashboard for that environment |
| Webhook quarantined | `WebhookInbox.processingState = quarantined` | A capture we have no attempt for (e.g. an order created outside the app). Reconcile manually; never attach it to an order by hand |
| Email not sent after a paid order | `FulfilmentOutbox` state `failed`, `lastError` | Fix SES, wait for the next tick; `attempts` shows how many tries; mark `pending` to force a retry |
| Provider outage | `[reconciliation] failed=` rising | Nothing to do: bounded backoff, no re-capture; customers see "being confirmed" |
| Apple Pay "not available" on every device | `PAYPAL_APPLE_PAY_DOMAINS`, the `/.well-known/apple-developer-merchantid-domain-association.txt` file | Serve the file PayPal issued at that path on every host (direct 200, no redirect/challenge) |
| Emergency: disable a method | flag table above | Set the flag off, restart; in-flight payments are unaffected |

Alert immediately on (plan §15): `capture_held`, `paypal_webhook_quarantined`,
`flow_capture_mismatch` log events, and `CaptureLedger` rows in a hold state
older than 24 h. Thresholds should be set from the first two weeks of
production data, not invented now.

## Release procedure (plan §14)

1. **Backend first, methods off.** Deploy with no expanded flags set. Verify
   `GET /api/payments/methods` still lists PayPal only and a test PayPal
   order completes (`BASE-02`). The reconciliation job starts on boot.
2. **Verify existing flows**: a store order, a flash-service order, an
   Aegis order; a webhook each; an admin refund.
3. **Frontend**: deploy the build (no env change needed). The classic
   button keeps working; the v6 component is unreachable until the backend
   flag is on.
4. **Enable sandbox-first** on a non-production stack: set
   `PAYPAL_EXPANDED_CHECKOUT_ENABLED=true` and one method flag, with
   sandbox credentials and `VITE_PAYPAL_SDK_ENV=sandbox`. Run the sandbox
   contract cases (CARD-04/05, FIN-01, WALLET-02/03) and record evidence.
5. **Live, one method at a time**, each behind its own flag, with a
   controlled smoke purchase under the authorised test procedure. Pay Later
   only with approved messaging; standalone Credit only after its gate.
6. Update `/faq` payment information only for methods actually live.

## Rollback

1. Set the method flags off (or `PAYPAL_EXPANDED_CHECKOUT_ENABLED` off) and
   restart the backend. The frontend falls back to the classic button on the
   next page load; the v6 script is only loaded when an expanded method is
   selected.
2. **Keep deployed**: the models, the `/api/checkout/*` status route's
   handler code, the webhook handlers, the reconciliation job. Payments
   started before rollback must still be captured, reconciled, refunded and
   emailed. (With the expanded flag off the status route 404s; customers mid-
   flow will be told to return to checkout — acceptable only if no in-flight
   payments exist. Otherwise roll back methods individually, not the master
   flag.)
3. Never restore a database snapshot to undo a checkout release. All new
   collections are additive.
4. Rehearse (plan §14): start a sandbox payment, flip the method flag off,
   complete the wallet, confirm the attempt completes through reconciliation
   and the email is sent. **Not yet rehearsed.**

## Monitoring to add before live enablement (plan §15)

Per-method impressions/selections, server-confirmed success rate, unresolved
outcome counts by state, time-to-resolve, paid-but-unlinked captures,
duplicate holds, refund failures. Measure only what the privacy policy and
consent configuration allow; no payment form contents in analytics.
