# Expanded Checkout — architecture decisions and capability register

Status 16 December 2026. Decisions are recorded with the evidence that
supports them; anything marked *gate* cannot be closed by code.

## Architecture decision record

| # | Decision | Choice | Evidence / rationale |
|---|---|---|---|
| A1 | Provider | PayPal only, through the existing merchant account | Plan §1; no second processor exists in the codebase |
| A2 | Server API | Orders v2 + Payments v2 via `@paypal/paypal-server-sdk` v1.1.0 (already in use) | `paymentController.js:13-43`; orders-create/get/capture and captures-refund are what the SDK exposes |
| A3 | Browser SDK | **JS SDK v6** (`https://www.paypal.com/web-sdk/v6/core`, `paypal.createInstance`) for the expanded checkout; the existing v5 `paypal.Buttons` button stays as-is behind the `paypalExpandedCheckoutEnabled` flag until switch-over. Never both mounted on one page. | v6 is the only generation that exposes Card Fields, Apple Pay, Google Pay and the wallet with Pay Later from one instance (`findEligibleMethods`, `createCardFieldsOneTimePaymentSession`, `createApplePayOneTimePaymentSession`, `createGooglePayOneTimePaymentSession`, `createPayPalOneTimePaymentSession`). Mixing with v5 `paypal.Buttons()` is prohibited by the plan and by the docs. |
| A4 | Browser credential | v6 client token issued by the server (`POST /v1/oauth2/token`, `grant_type=client_credentials&response_type=client_token&intent=sdk_init`), per session, `Cache-Control: no-store`. Client secret never reaches the browser. | Card Fields guide, "Generate client tokens server-side per session" |
| A5 | Initial capture | Immediate `CAPTURE` for all one-time sales (existing behaviour) | Discovery item 3: no authorise-then-capture flow exists |
| A6 | Money | Integer pence internally (`utils/money.js`); exact decimal strings at the PayPal boundary; new records store `currency` | Plan §6; finding F9 (floats today). Existing `Order` number fields are written once from pence, not migrated |
| A7 | Ownership | Store: `optionalAuth` user id or `cartSessionId` cookie (existing). Attempt and quote records carry `ownerKey` derived from both; capture/status routes require a match | Plan §7; SAFE-01/02 |
| A8 | Financial effects | `PaymentAttempt` → `PaymentOperation` (persisted before the provider call, unique `requestKey` = `PayPal-Request-Id`) → `CaptureLedger` (unique provider capture id per environment) → `FulfilmentOutbox` (stable operation key) | Plan §6; tests PAY-01/04/05/07/09 |
| A9 | Webhooks | Verified event persisted in `WebhookInbox` (unique event id per environment) before `200`; processed by the **same** reducer as the synchronous capture; capture id dedupe independent of event id | Plan §9; HOOK-02/03/05 |
| A10 | Credit promotion | `paypalCreditStandaloneEnabled` default **false**; evidence field + owner required in the register before it can be turned on; provider eligibility cannot override it | Plan §1, UK Credit distinction; FIN-04 |
| A11 | Flags | Env-driven, trusted configuration only: `PAYPAL_EXPANDED_CHECKOUT_ENABLED`, `PAYPAL_GUEST_CARDS_ENABLED`, `PAYPAL_APPLE_PAY_ENABLED`, `PAYPAL_GOOGLE_PAY_ENABLED`, `PAYPAL_PAY_LATER_ENABLED`, `PAYPAL_CREDIT_STANDALONE_ENABLED` (all default off). Production startup fails if PayPal configuration is inconsistent (sandbox host in `NODE_ENV=production`, missing webhook id for an enabled flow) | Plan §14 flags; BASE-06/08 |
| A12 | Legacy `placeOrder` | Finding F7: the route marks orders paid from a client-supplied `paypalOrderId` with a mock check. **Decision: it now verifies the PayPal order server-side through the shared validation before any paid state** (it was unreachable from the UI, so no customer journey changes) | Plan §5 invariant 3; PAY-02 |
| A13 | CSP | Expanded checkout adds only the documented hosts, and only on checkout responses: `www.paypalobjects.com` (SDK assets), `pay.google.com` + `accounts.google.com` (Google Pay), `applepay.cdn-apple.com` (Apple Pay SDK) | Plan §10.F; discovery §7 of the frontend map |
| A14 | Rollback | Disable flags → new methods unmount; attempt/operation/ledger/inbox/outbox handlers stay deployed and keep processing in-flight payments; no schema rollback | Plan §14 |

## Capability register

No secrets. "Owner" is the person who can confirm the row with PayPal.
"Check date" is when the status was last verified.

| Method / capability | Sandbox status | Live status | Account / app identifiers | Currencies / products | Approval evidence | Owner | Check date |
|---|---|---|---|---|---|---|---|
| Existing PayPal wallet (v5 button) | Configured (CapRover env `PAYPAL_CLIENT_ID`, sandbox or live unknown locally) | **Serving production** | `PAYPAL_CLIENT_ID`, `PAYPAL_WEBHOOK_ID`, `PAYPAL_FLASH_WEBHOOK_ID`, `PAYPAL_AEGIS_WEBHOOK_ID` | GBP; hardware, flash service, Aegis licence | Existing production orders | Sheel Morjaria | 2026-12-16 (code) |
| Expanded Checkout (v6 SDK) | **Not started** — no sandbox credentials on dev machines | Not started | none yet | GBP; one-time | — | Sheel Morjaria | — |
| Guest debit/credit card (Card Fields) | Blocked on sandbox credentials | Blocked on live card capability | — | GBP | — | Sheel Morjaria | — |
| Pay Later / Pay in 3 | Blocked on sandbox credentials + UK merchant enablement | Blocked | — | GBP, UK buyer, one-time | PayPal dashboard enablement required | Sheel Morjaria | — |
| Standalone PayPal Credit | **Blocked** — credit-broker authorisation and credit agreement required | Blocked | — | — | — | Sheel Morjaria | — |
| Apple Pay | Blocked on sandbox + Apple Developer Program membership | Blocked on domain association for `graphene-security.com` (and `www` if used) | — | GBP | — | Sheel Morjaria | — |
| Google Pay | Blocked on sandbox + PayPal account enablement | Blocked | — | GBP | — | Sheel Morjaria | — |

### Unresolved external gates (plan §2 item 8)

1. Sandbox API credentials available to the development environment (to run the contract-test layer at all).
2. Merchant-account enablement for Pay Later, Google Pay and card processing; confirmation of which product types (hardware, service, licence) each covers — FIN-10.
3. Apple Developer Program membership and the domain association file for each hostname that presents Apple Pay — WALLET-07/08.
4. Credit-broker authorisation and PayPal credit agreement before standalone Credit — FIN-04.
5. Privacy notice update for the new payment methods and provider scripts (plan §10.F) — legal review.
