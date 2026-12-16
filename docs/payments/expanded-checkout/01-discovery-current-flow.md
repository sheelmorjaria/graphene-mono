# Expanded Checkout — discovery record (Package 0)

Source plan: `Graphene_Security_PayPal_Expanded_Checkout_TDD_Plan.md` (16 Dec 2026).
Everything below was established by reading the code on 16 December 2026.
Paths are relative to `apps/backend/src` unless stated. No merchant account,
sandbox credentials or live transactions were available; nothing here is
evidence of live capability.

## Stack (plan §2, discovery item 1)

| Concern | Finding |
|---|---|
| Framework | Express 5-style router, ES modules; Mongoose 9 (migrated 14 Dec 2026); MongoDB Atlas |
| Hosting | CapRover: `captain-definition-backend` (port 5000), frontend on `captain-definition-frontend`. API is a separate origin: `https://api.graphene-security.com/api` |
| Tests | vitest per kind — `vitest.config.unit.js` (mongoose mocked globally), `vitest.integration.config.js` (real MongoDB via `mongodb-memory-server` replica set), `vitest.model.config.js`, `vitest.config.security.js`, `vitest.config.e2e.js`. Frontend: vitest + React Testing Library (no Redux store exists; state is React Context) |
| Cart/session | `Cart` model keyed by `userId` or guest cookie `cartSessionId` (httpOnly, 30 days). `pre('save')` computes `item.subtotal` and `totalAmount` server-side |
| Catalogue / stock | `Product.variations[]` with `price`, `salePrice`, `stockStatus`, `stockQuantity`; nightly CeX sync (`syncFromCLI.js`) writes prices/stock |
| Shipping / tax | `ShippingMethod.calculateCost({items,totalValue}, address)` server-side; **no tax engine anywhere** (`tax: 0` in every flow) |
| Email | SES via `emailService`; order confirmations sent from inside the capture transaction (store) and from both capture and webhook (flash/Aegis) |
| Admin | `adminController` with status transition table; refunds per flow; no invoice generation exists |

## Three checkout flows (discovery item 4)

| | Store (handsets) | Flash service | Aegis licence |
|---|---|---|---|
| Create intent | `POST /api/payments/paypal/create-order` (`paymentController.js:111-345`) — **nothing persisted**; PayPal order `customId` carries `{c: cartId, s: shippingMethodId}` | `POST /api/flash-orders` → `FlashOrder` (`Awaiting_Payment`), then `POST /api/flash-orders/:id/paypal/create-order` | `POST /api/aegis-orders` → `AegisOrder`, then `/paypal/create-order` |
| Amount source | Server: `variation.salePrice \|\| price` × qty + `ShippingMethod.calculateCost`; GBP; no tax | Server constants `84.99 + return shipping` by region | Server constant `99.00` |
| PayPal order | `@paypal/paypal-server-sdk` v1.1.0 `OrdersController.createOrder`, `intent: CAPTURE`, `userAction: PAY_NOW`; **no `PayPal-Request-Id`** | Same, `customId: order._id` | Same, `NO_SHIPPING` |
| Capture | `POST /api/payments/paypal/capture` — **server-side** `captureOrder` | `/paypal/capture` per flow — server-side | same |
| Post-capture checks | `status === 'COMPLETED'` and a capture exists. **Amount read, never compared; no currency or payee check** | `status === 'COMPLETED'` only | same |
| Persisted on paid | `Order` created inside `withTransaction`: items, `totalAmount` = PayPal's figure, `paymentStatus: completed`, `status: processing`; stock `$inc` (filter lacks `stockQuantity: {$gte: qty}`); cart cleared; **email inside the transaction** | `paymentStatus: Completed`, `orderStatus: Paid`, PO Box stamped, email | `Completed`/`Paid`, `downloadToken` minted, email with download link |
| Duplicate protection | `Order.exists({'paymentDetails.paypalOrderId'})` check-then-act; **no unique index** | `paymentStatus === 'Completed'` guard + `(order, captureId)` replay guard in webhook | same |
| Webhook | `POST /api/payments/paypal/webhook` — verified, **handlers are no-ops** (`// TODO`) | `/api/flash-orders/paypal-webhook` — marks Paid, no amount check, dedupe by capture id only | `/api/aegis-orders/paypal-webhook` — same |
| Refund | Admin `POST /api/admin/orders/:orderId/refund`: **client-supplied amount**, `paypalRequestId` embeds `Date.now()`; customer cancel also refunds | Admin refund, two-phase claim (correct pattern) | same as flash |
| Ownership | `optionalAuth`; guests identified by `customerEmail` at capture | Public, unguessable ObjectId only | same |

## Existing PayPal inventory (discovery item 2)

- Library: `@paypal/paypal-server-sdk` **v1.1.0** (`package.json`), Orders API v2 (`/v2/checkout/orders`) and Payments v2 (`/v2/payments/captures/{id}/refund`). Client built per call in `getPayPalClient` (`paymentController.js:13-43`).
- Environment: `PAYPAL_ENVIRONMENT === 'live'` → production, **anything else → sandbox**. No startup validation that production runs live credentials (BASE-06 gap).
- Webhook verification: `paypalWebhookVerificationService.js` → `POST /v1/notifications/verify-webhook-signature` with raw `req.body` re-serialised (no `express.raw`); fails closed on missing headers or webhook id. Three webhook ids: `PAYPAL_WEBHOOK_ID`, `PAYPAL_FLASH_WEBHOOK_ID`, `PAYPAL_AEGIS_WEBHOOK_ID`.
- Frontend: `@paypal/react-paypal-js` 8.9.2 (v5 JS SDK, `components=buttons`, `disable-funding=credit,card`), script always from `https://www.paypal.com` (never sandbox), `paypal.Buttons` `createOrder` → backend create, `onApprove` → backend capture. `PayPalPayment.jsx` (client-side capture) is dead code.
- Delayed capture: none anywhere; the baseline is immediate `CAPTURE` (discovery item 3).
- Legacy `POST /api/user/orders/place-order` (`userOrderController.js:174-519`): authenticated, **mock PayPal check** (`paypalOrderId !== 'INVALID-PAYPAL-123'`), marks `paymentStatus: completed` and decrements stock from a client-supplied id. Not called by the frontend. Recorded as a finding; see ADR.

## Findings that bear on the plan's invariants

| # | Finding | Invariant affected |
|---|---|---|
| F1 | Captured amount/currency/payee never verified against the server-computed expectation in any flow | §5 #4 |
| F2 | Fraud-block (403) and cart-mismatch (409) returned **after** capture; no order, no refund, log line only | §5 #6, PAY-12 |
| F3 | No `PayPal-Request-Id` on create/capture; no unique index on PayPal order id; `Order.exists` race | §6 idempotency, PAY-05 |
| F4 | Confirmation email sent inside the capture transaction; stock filter allows negative stock | §5 #5, PAY-01 |
| F5 | Store webhook verified but inert; flash/Aegis webhooks apply paid without amount check; dedupe by capture id only | §9, HOOK-03/07 |
| F6 | Refund `paypalRequestId` embeds `Date.now()`; no refund-event handling (PENDING refunds never advance) | §9 refunds |
| F7 | `placeOrder` mock verification marks orders paid from a client-supplied id | §5 #3, PAY-02 |
| F8 | No reconciliation job for PayPal; no config validation in production | §9, BASE-06 |
| F9 | Amounts stored as `Number`; no currency field (GBP implied) | §6 money rules |
| F10 | Order number generation uses `countDocuments` (non-atomic) | — |
| F11 | Unused by live code: `models/Payment.js`, `validators/orderValidators.js`, `services/paypalService.js` (imports undeclared `axios`) | — |

## External gates established by discovery

| Gate | Status 16 Dec 2026 |
|---|---|
| Sandbox credentials on a developer machine | **Absent** — `PAYPAL_*` only in CapRover env. Sandbox contract tests cannot run locally |
| Pay Later live enablement on the merchant account | Unknown — owner to confirm in PayPal dashboard |
| Standalone PayPal Credit | **Blocked** — requires credit-broker authorisation and a credit agreement with PayPal (plan §1); flag default off |
| Apple Pay | **Blocked for live** — Apple Developer Program membership + domain association file for every host |
| Google Pay | Unknown — enablement in PayPal account required |
| Guest card processing | Unknown — live card capability on the merchant account |

## What changed after discovery (same day)

Findings F1–F11 were addressed where the plan's packages 1–2 cover them:
F1 amount/currency/order validation (`validateCapture`); F2 fraud, cart and
stock checks moved before money; F3 request keys + unique ledger gate; F4
email via outbox after commit and a stock floor; F5 verified inbox with
event/capture dedupe and amount checks on all three webhook endpoints; F6
partly (refund keys and refund webhooks remain open); F7 legacy place-order
route left as found — unreachable from the UI, recorded for removal; F8
boot-time configuration validation + reconciliation job; F9 new records in
pence (existing `Order` fields unchanged); F10/F11 untouched.
