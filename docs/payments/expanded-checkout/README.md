# Expanded Checkout (PayPal) — implementation record

Source plan: `Graphene_Security_PayPal_Expanded_Checkout_TDD_Plan.md`
(16 Dec 2026). Work delivered on `main` in December 2026; **no method is
live** — every new surface is behind a backend flag that defaults off.

| Doc | What it holds |
|---|---|
| [01 Discovery](01-discovery-current-flow.md) | The three existing PayPal flows mapped with file references, SDK inventory, findings against the plan's invariants, external gates |
| [02 ADR + capability register](02-architecture-decisions-and-capability-register.md) | Decisions A1–A14 with evidence; per-method sandbox/live/approval status (what is BLOCKED and why) |
| [03 Acceptance test status](03-acceptance-test-status.md) | Every plan test ID with PASS / PARTIAL / BLOCKED / NOT RUN and where it is proven |
| [04 Runbook, release, rollback](04-runbook-and-release.md) | Flags, reconciliation, incident procedures, staged release, rollback |

Code map:

- Backend core: `apps/backend/src/services/payments/` — `stateMachine.js`,
  `paymentProcessor.js`, `webhookInbox.js`, `reconciliation.js`,
  `storeCheckout.js`; models `PaymentAttempt`, `PaymentOperation`,
  `CaptureLedger`, `WebhookInbox`, `FulfilmentOutbox`; config
  `config/paymentFeatures.js`; money `utils/money.js`.
- Backend routes: `POST /api/payments/paypal/create-order|capture|webhook`
  (hardened, existing contract kept); `/api/checkout/quote`,
  `/api/paypal/client-token|orders|attempts/:id/capture`,
  `/api/checkout/:id/status` (new, flag-gated).
- Frontend: `components/checkout/ExpandedCheckoutPayment.jsx`,
  `utils/paypalV6.js`, `services/expandedCheckoutService.js`,
  `scripts/validate-payment-config.mjs`; checkout-only CSP in
  `server/requestPolicy.js`.
