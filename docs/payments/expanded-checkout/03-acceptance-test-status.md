# Expanded Checkout — acceptance test status

Status legend: **PASS** (automated, command recorded) · **BLOCKED** (waiting on an
external gate) · **NOT RUN** (not yet attempted) · **NOT APPLICABLE**.
"Where" names the file; run commands are in the header. Statuses are as of
16 December 2026 and must be re-evidenced before release (plan §17).

Run commands (from `apps/backend` unless stated):
- unit: `npx --no-install vitest run --config vitest.config.unit.js`
- model: `npx --no-install vitest run --config vitest.config.model.config.js`
- integration (real MongoDB replica set): `npx --no-install vitest run --config vitest.integration.config.js`
- security: `npx --no-install vitest run --config vitest.config.security.js`
- e2e: `npx --no-install vitest run --config vitest.config.e2e.js`
- frontend: `npx vitest run` (from `apps/frontend`)
- config: `node scripts/validate-payment-config.mjs --print` (frontend build gate)

Last recorded results (16 Dec 2026): backend unit 1324 · model 468 ·
integration 980 · security 51 · e2e 42 · frontend 1882 passed, 1 skipped.

## Existing behaviour and configuration

| ID | Status | Where / evidence |
|---|---|---|
| BASE-01 | PASS (regression) | `paymentController.paypal.integration.test.js` guest end-to-end: price, stock, cart clear preserved through the new core |
| BASE-02 | PASS (regression) | same file; order fields, email (now via outbox after commit), admin outcomes unchanged; `webhookController.*` untouched |
| BASE-03 | PASS (regression) | `flashOrderController.integration.test.js` (service info, consent, return shipping) |
| BASE-04 | PASS (regression) | `aegisOrderController.integration.test.js` (licence only after validated payment) |
| BASE-05 | PASS (regression) | guest + authenticated capture paths in `paymentController.unit.test.js` and the integration suite |
| BASE-06 | PASS | backend `config/__tests__/paymentFeatures.test.js` (boot refuses sandbox env / test credentials / buyer-country override in production); frontend `utils/__tests__/validatePaymentConfig.test.js` + `npm run build` gate |
| BASE-07 | PASS (adapter) / NOT RUN (browser) | `utils/__tests__/paypalV6.test.js` loads once per document; duplicate-button behaviour under remount needs a Playwright run (`src/__tests__/e2e/checkout.spec.js`) |
| BASE-08 | PASS | backend `paymentMethodsForContext` tests; `/api/payments/methods` lists only PayPal while the flag is off (`expandedCheckout.integration.test.js`); frontend `PaymentMethodSection` expanded test |

## Quote, money and address integrity

| ID | Status | Where |
|---|---|---|
| MONEY-01 | PASS | `expandedCheckout.integration.test.js` "ignores any client-supplied prices"; `paymentFeatures` quote from server data only |
| MONEY-02 | PASS | `paymentFeatures`/create-order reject unknown products, bad variations, insufficient stock before any PayPal call |
| MONEY-03 | PASS | `utils/__tests__/money.test.js` (8,499p + 2,045p = 10,544p → "105.44") |
| MONEY-04 | PASS | `expandedCheckout.integration.test.js` stale quote → 409; frontend shows "total has changed" |
| MONEY-05 | NOT RUN | needs a sandbox wallet with a changed address (MONEY-05 in the plan); the v6 shipping callbacks are not wired yet — recorded as open work |
| MONEY-06 | PARTIAL | store and flash flows covered by their regression suites; mixed hardware + digital baskets do not exist in one checkout today (service and licence have their own flows) |
| MONEY-07 | PASS | the PayPal order always carries the full amount (`createAttempt`/`assertQuoteIntegrity`); no thirds are ever sent |
| MONEY-08 | PASS | `PaymentAttempt.quote` is an immutable snapshot; `storePaidTransition` builds the order from it, never today's price |

## Payment completion, concurrency and recovery

| ID | Status | Where |
|---|---|---|
| PAY-01 | PASS | `paymentProcessor.integration.test.js` PAY-01 (real persistence) |
| PAY-02 | PASS | `webhookInbox.integration.test.js` CHECKOUT.ORDER.APPROVED never fulfils; `capture` requires a completed capture |
| PAY-03 | PASS | processor PAY-04 path + controller mapping → 202 pending, no fulfilment |
| PAY-04 | PASS | processor PAY-04; `expandedCheckout.integration.test.js` lost response → pending → reconciliation completes |
| PAY-05 | PASS | processor PAY-05 (two concurrent captures, one ledger row) |
| PAY-06 | PASS | processor "rejects a second monetary operation while one is unresolved" |
| PAY-07 | PASS | processor PAY-11 + inbox HOOK-02/03 (capture + webhook race, one fulfilment) |
| PAY-08 | PASS | processor PAY-08 |
| PAY-09 | PASS | `reconciliation.integration.test.js` HOOK-10 (ledger row committed, transition not → recovered once) |
| PAY-10 | PASS | inbox tests complete the order without any browser (webhook path) |
| PAY-11 | PASS | processor PAY-11; inbox "DENIED after completion leaves state intact" |
| PAY-12 | PASS | processor PAY-12 (amount); `validateCapture` unit cases for currency/payee/environment/order |
| PAY-13 | PASS | `reconciliation.integration.test.js` PAY-13 |
| PAY-14 | PASS | processor PAY-14 |
| PAY-15 | PARTIAL | provider failures are bounded (one attempt + reconciliation backoff); no retry storm possible because reconciliation never re-captures |
| PAY-16 | PASS | DECLINED → 402 with basket kept (controller unit + component test) |
| PAY-17 | NOT RUN | needs a refund before a delayed capture event; the inbox ignores post-completion signals but the "late capture after refund" scenario is not yet scripted |

## Webhooks and reconciliation

| ID | Status | Where |
|---|---|---|
| HOOK-01 | PASS (existing) | `services/__tests__/paypalWebhookVerificationService.test.js` (fail-closed); malformed → 400 (new) |
| HOOK-02 | PASS | inbox HOOK-02; flash webhook dedupe test |
| HOOK-03 | PASS | inbox HOOK-03; flash "second event id, same capture" test |
| HOOK-04 | PASS | inbox HOOK-04 |
| HOOK-05 | PASS | controller returns 500 only when inbox storage fails (`paypal_webhook_inbox_store`) |
| HOOK-06 | PASS | inbox HOOK-06 (quarantine) |
| HOOK-07 | PASS | inbox HOOK-07; flash amount-mismatch test |
| HOOK-08 | PASS | reconciliation HOOK-08 |
| HOOK-09 | PARTIAL | legacy `PAYMENT.CAPTURE.DENIED` and v2 `.DECLINED` both accepted; v1/v2 coexistence on live data is NOT RUN |
| HOOK-10 | PASS | reconciliation HOOK-10 |

## Guest cards and authentication

| ID | Status | Where |
|---|---|---|
| CARD-01 | PASS (UI) / BLOCKED (live) | component guest test; live account-free card purchase needs live card capability |
| CARD-02 | PASS (design) | dedicated Card Fields component independent of the wallet popup; BLOCKED in sandbox until credentials exist |
| CARD-03 | PASS (UI) | component CARD-03; live decline mapping BLOCKED |
| CARD-04 | NOT RUN | 3DS outcome policy needs sandbox `liabilityShift` cases |
| CARD-05 | NOT RUN | sandbox |
| CARD-06 | PASS (UI) | component CARD-06 (cancelled → retry, no capture) |
| CARD-07 | PASS (design) | the client never asserts authentication; the server validates the capture via Orders v2 |
| CARD-08 | PASS (design) | component CARD-08 (hosted iframes only; no PAN/CVV handling); server never receives card data |

## Financing eligibility and promotion

| ID | Status | Where |
|---|---|---|
| FIN-01 | BLOCKED | needs sandbox + UK Pay Later enablement |
| FIN-02 | PASS (policy) | `paymentMethodsForContext` tests (US / digital baskets never offered financing); component ineligible test |
| FIN-03 | PASS (UI) | eligibility is re-fetched per mount with the current amount; refresh on amount change NOT RUN |
| FIN-04 | PASS | flag + approval evidence enforced in config, methods, orders route and component |
| FIN-05 | BLOCKED | sandbox |
| FIN-06 | BLOCKED | sandbox |
| FIN-07 | NOT RUN | content review is a manual release step |
| FIN-08 | PASS (design) | Credit inside the ordinary wallet is just PayPal; the order records the full validated amount |
| FIN-09 | NOT RUN | SAFE-09 covers the flag mechanism; cache purge is operational |
| FIN-10 | PASS | `paymentMethodsForContext` refuses financing for non-hardware baskets |

## Apple Pay and Google Pay

| ID | Status | Where |
|---|---|---|
| WALLET-01 | PASS (UI) | component WALLET-01 (unavailable wallet does not render as usable) |
| WALLET-02 | BLOCKED | device + Apple Developer Program membership + domain file |
| WALLET-03 | BLOCKED | sandbox + account enablement |
| WALLET-04 | PASS (UI) | component WALLET-04 (wallet/window cancel keeps basket) |
| WALLET-05 | PARTIAL | `confirmOrder` status mapping unit-tested; payer-action continuation in a real sheet BLOCKED |
| WALLET-06 | NOT RUN | needs wallet sheets with address changes |
| WALLET-07 | BLOCKED | domain association file not yet served; add `/.well-known/apple-developer-merchantid-domain-association.txt` when PayPal issues it |
| WALLET-08 | PASS | `PAYPAL_APPLE_PAY_ENABLED` requires `PAYPAL_APPLE_PAY_DOMAINS` (config test) |
| WALLET-09 | NOT RUN | manual device matrix |
| WALLET-10 | OPEN | manual device evidence must be recorded before any wallet is enabled live |

## Refunds, disputes and downstream effects

| ID | Status | Where |
|---|---|---|
| REFUND-01 | PASS (existing) | `adminController.refund.integration.test.js` (unchanged flow) |
| REFUND-02 | PARTIAL | flash/Aegis two-phase claims (existing); store refund still builds `paypalRequestId` with a timestamp — open work |
| REFUND-03 | PASS (flash/Aegis) | `adminFlashOrderRefund.unit.test.js` claim; store refund has no reservation yet — open work |
| REFUND-04 | PARTIAL | PENDING refunds accepted; advance-to-completed on webhook not wired for refunds — open work |
| REFUND-05 | PARTIAL | `PAYMENT.CAPTURE.REFUNDED` updates the capture ledger (inbox HOOK-04 path); order `refundHistory` sync — open work |
| REFUND-06 | PASS (design) | the original capture is refunded in full; no instalment logic exists |
| REFUND-07 | NOT RUN | dispute events are not in the accepted list yet |
| REFUND-08 | PASS | processor outbox retry test; reconciliation drains the outbox |
| REFUND-09 | PARTIAL | eligibility is rechecked in the transition (stock floor, state gate); refund-vs-dispatch serialisation not yet modelled |

## Access, usability, preservation and rollout

| ID | Status | Where |
|---|---|---|
| SAFE-01 | PASS | controller unit (ownership), `expandedCheckout.integration.test.js` SAFE-01 |
| SAFE-02 | PASS (UI) | component SAFE-02 poll; `CheckoutSuccessPage` recovery tests incl. `?attempt=` refresh |
| SAFE-03 | PASS (existing) | admin refund routes require admin role (`adminController.refund.integration.test.js`) |
| SAFE-04 | PASS (existing) | `express-validator`/sanitisation middleware; new routes validate body shape and method against the allow-list |
| SAFE-05 | PASS | component SAFE-05 (SDK failure is an honest error) |
| SAFE-06 | PARTIAL | labels, `role="alert"`, `aria-live`, `aria-busy` are in the component; a keyboard/screen-reader pass is manual — NOT RUN |
| SAFE-07 | PASS | no product/URL/schema change; prerender still 56 pages, sitemap unchanged |
| SAFE-08 | NOT RUN | the payment script loads only on the checkout step; no baseline comparison yet |
| SAFE-09 | PASS | `requireExpandedCheckout` 404s every route when off; in-flight attempts keep reconciling |
| SAFE-10 | PASS (design) | attempt/operation/ledger/inbox/outbox collections are additive; rollback keeps handlers deployed |

## Open work carried into the next package

1. MONEY-05 / WALLET-06: v6 shipping callbacks (`onShippingAddressChange`, `onShippingOptionsChange`) → requote and re-approval.
2. REFUND-02/03/04/05/07: store refund reservations, stable refund request keys, refund webhook → order history, dispute events.
3. WALLET-07: serve the Apple Pay domain association file once PayPal issues it.
4. CARD-04/05, FIN-01/05/06, WALLET-02/03/05/09/10: sandbox and device evidence — BLOCKED on credentials and approvals.
