// PayPal JavaScript SDK v6 adapter (Expanded Checkout plan §3, ADR A3).
//
// Pure functions over injectable globals so every branch is testable with a
// controlled fake of window.paypal. Never mixed with the v5 paypal.Buttons
// integration (PayPalServerPayment) on the same page. Browser-safe client
// token only — the client secret never reaches this module.

export const PAYPAL_V6_SRC = Object.freeze({
  live: 'https://www.paypal.com/web-sdk/v6/core',
  sandbox: 'https://www.sandbox.paypal.com/web-sdk/v6/core'
});

export const SCRIPT_ID = 'paypal-web-sdk-v6';

// Which v6 component each store method needs (plan §4; PayPal docs §3).
export const COMPONENT_BY_METHOD = Object.freeze({
  paypal: 'paypal-payments',
  paylater: 'paypal-payments',
  credit: 'paypal-payments',
  card: 'card-fields',
  applepay: 'applepay-payments',
  googlepay: 'googlepay-payments'
});

// Which findEligibleMethods() key gates each store method.
export const ELIGIBILITY_KEY = Object.freeze({
  paypal: 'paypal',
  paylater: 'paylater',
  credit: 'credit',
  card: 'advanced_cards',
  applepay: 'applepay',
  googlepay: 'googlepay'
});

export const componentsFor = (methods = []) => [...new Set(methods.map((m) => COMPONENT_BY_METHOD[m]).filter(Boolean))];

const loading = new WeakMap(); // document → promise

/**
 * Load the v6 script once per document. `window.paypal` is set by the script.
 * Resolves window.paypal; rejects if the script fails (SAFE-05).
 */
export const loadPayPalV6 = ({ environment = 'sandbox', document: doc = globalThis.document, window: win = globalThis.window } = {}) => {
  if (win?.paypal?.createInstance) return Promise.resolve(win.paypal);
  if (doc && loading.has(doc)) return loading.get(doc);
  const promise = new Promise((resolve, reject) => {
    if (!doc) { reject(new Error('No document to load the PayPal SDK into')); return; }
    const existing = doc.getElementById?.(SCRIPT_ID) || doc.querySelector?.(`#${SCRIPT_ID}`);
    if (existing) {
      existing.addEventListener?.('load', () => resolve(win.paypal));
      existing.addEventListener?.('error', () => reject(new Error('PayPal SDK could not be loaded')));
      return;
    }
    const script = doc.createElement('script');
    script.id = SCRIPT_ID;
    script.src = PAYPAL_V6_SRC[environment] || PAYPAL_V6_SRC.sandbox;
    script.async = true;
    script.onload = () => resolve(win.paypal);
    script.onerror = () => reject(new Error('PayPal SDK could not be loaded'));
    (doc.head || doc.documentElement).appendChild(script);
  });
  if (doc) loading.set(doc, promise);
  return promise;
};

/**
 * Create the v6 instance. `window.isBrowserSupportedByPayPal()` is PayPal's
 * own gate; an unsupported browser yields { supported: false } so the caller
 * keeps the other payment methods usable (SAFE-05).
 */
export const createSdkInstance = async ({ paypal, clientToken, components, pageType = 'checkout', window: win = globalThis.window } = {}) => {
  if (typeof win?.isBrowserSupportedByPayPal === 'function' && !win.isBrowserSupportedByPayPal()) {
    return { supported: false, instance: null };
  }
  const instance = await paypal.createInstance({ clientToken, components, pageType });
  return { supported: true, instance };
};

/** Provider eligibility for the current amount/currency (presentation only). */
export const findEligibleMethods = async ({ instance, amount, currency = 'GBP', countryCode = 'GB' }) => {
  const result = await instance.findEligibleMethods({ amount, currencyCode: currency, countryCode });
  return {
    raw: result,
    isEligible: (method) => Boolean(result?.isEligible?.(ELIGIBILITY_KEY[method] || method))
  };
};

/** Wallet (PayPal / Pay Later / Credit) one-time session, started immediately. */
export const startWalletSession = ({ instance, orderId, onApprove, onCancel, onError, presentationMode = 'auto' }) => {
  const session = instance.createPayPalOneTimePaymentSession({
    orderId,
    onApprove: (data) => onApprove?.({ orderId: data?.orderId, payerId: data?.payerId }),
    onCancel: () => onCancel?.(),
    onError: (err) => onError?.(err instanceof Error ? err : new Error(err?.message || 'PayPal window failed'))
  });
  session.start({ presentationMode });
  return session;
};

/** Hosted card fields: submit the server order id (a plain string) + billing address. */
export const submitCardPayment = async ({ cardSession, orderId, billingAddress }) => {
  const { state, data } = await cardSession.submit(orderId, billingAddress ? { billingAddress } : undefined);
  return { state, orderId: data?.orderId, liabilityShift: data?.liabilityShift, message: data?.message };
};

/** Google Pay: confirm the chosen payment method against the server order. */
export const confirmGooglePay = async ({ googlePaySession, orderId, paymentMethodData }) => {
  const { status } = await googlePaySession.confirmOrder({ orderId, paymentMethodData });
  return { approved: status === 'APPROVED', payerActionRequired: status === 'PAYER_ACTION_REQUIRED', status };
};

/** Apple Pay: confirm the payment token against the server order. */
export const confirmApplePay = async ({ applePaySession, orderId, token, billingContact, shippingContact }) => {
  const { status } = await applePaySession.confirmOrder({ orderId, token, billingContact, shippingContact });
  return { approved: status === 'APPROVED', payerActionRequired: status === 'PAYER_ACTION_REQUIRED', status };
};

/** Generic idempotent script loader for the wallet SDKs (pay.google.com, Apple). */
export const loadScriptOnce = ({ src, id, document: doc = globalThis.document } = {}) => new Promise((resolve, reject) => {
  if (!doc) { reject(new Error('No document')); return; }
  const existing = doc.getElementById?.(id);
  if (existing) { existing.addEventListener?.('load', () => resolve()); existing.addEventListener?.('error', () => reject(new Error(`Script ${id} could not be loaded`))); if (existing.dataset?.loaded) resolve(); return; }
  const script = doc.createElement('script');
  script.id = id;
  script.src = src;
  script.async = true;
  script.onload = () => { script.dataset.loaded = '1'; resolve(); };
  script.onerror = () => reject(new Error(`Script ${id} could not be loaded`));
  (doc.head || doc.documentElement).appendChild(script);
});

/**
 * Google Pay readiness + button. Resolves { ready, button, onClick } where
 * onClick(paymentDataRequest overrides) is wired by the caller to create
 * the order and confirm it. `environment` is TEST|PRODUCTION from the token.
 */
export const prepareGooglePay = async ({ instance, amount, currency = 'GBP', environment = 'sandbox', document: doc = globalThis.document } = {}) => {
  await loadScriptOnce({ src: 'https://pay.google.com/gp/p.js', id: 'google-pay-sdk', document: doc });
  const google = globalThis.google?.payments?.api;
  if (!google?.PaymentsClient) return { ready: false, reason: 'google_pay_sdk_unavailable' };
  const googlePaySession = instance.createGooglePayOneTimePaymentSession();
  const config = await googlePaySession.getGooglePayConfig();
  const paymentsClient = new google.PaymentsClient({ environment: environment === 'live' ? 'PRODUCTION' : 'TEST' });
  const ready = await paymentsClient.isReadyToPay({ apiVersion: config.apiVersion, apiVersionMinorVersion: config.apiVersionMinorVersion, allowedPaymentMethods: config.allowedPaymentMethods });
  if (!ready.result) return { ready: false, reason: 'not_ready', googlePaySession };
  const button = paymentsClient.createButton({ onClick: () => button.onClick?.() });
  return {
    ready: true,
    googlePaySession,
    button,
    /** Run the sheet; onAuthorized(paymentData) must return a Promise<boolean>. */
    pay: ({ onAuthorized }) => new Promise((resolve, reject) => {
      const paymentsClient2 = new google.PaymentsClient({
        environment: environment === 'live' ? 'PRODUCTION' : 'TEST',
        paymentDataCallbacks: {
          onPaymentAuthorized: async (paymentData) => {
            try {
              const ok = await onAuthorized(paymentData);
              return ok ? { transactionState: 'SUCCESS' } : { transactionState: 'ERROR', error: { intent: 'PAYMENT_AUTHORIZATION', message: 'Payment could not be confirmed', reason: 'PAYMENT_DATA_INVALID' } };
            } catch {
              return { transactionState: 'ERROR', error: { intent: 'PAYMENT_AUTHORIZATION', message: 'Payment could not be confirmed', reason: 'PAYMENT_DATA_INVALID' } };
            }
          }
        }
      });
      paymentsClient2.loadPaymentData({
        apiVersion: config.apiVersion,
        apiVersionMinorVersion: config.apiVersionMinorVersion,
        allowedPaymentMethods: config.allowedPaymentMethods,
        merchantInfo: config.merchantInfo,
        transactionInfo: { totalPriceStatus: 'FINAL', totalPrice: String(amount), currencyCode: currency }
      }).then(resolve, (error) => (error?.statusCode === 'CANCELED' ? resolve({ canceled: true }) : reject(error)));
    })
  };
};

/**
 * Apple Pay readiness + session. Uses the native ApplePaySession (Safari on
 * Apple devices) and PayPal's merchant validation. No "Safari only" rule is
 * hard-coded beyond Apple's own canMakePayments check.
 */
export const prepareApplePay = async ({ instance, amount, currency = 'GBP', countryCode = 'GB', document: doc = globalThis.document } = {}) => {
  await loadScriptOnce({ src: 'https://applepay.cdn-apple.com/jsapi/v1/apple-pay-sdk.js', id: 'apple-pay-sdk', document: doc });
  const ApplePaySession = globalThis.ApplePaySession;
  if (!ApplePaySession || !ApplePaySession.canMakePayments?.() || !ApplePaySession.supportsVersion?.(4)) return { ready: false, reason: 'not_ready' };
  const applePaySession = await instance.createApplePayOneTimePaymentSession();
  const config = await applePaySession.config();
  const request = {
    countryCode,
    currencyCode: currency,
    merchantCapabilities: config.merchantCapabilities,
    supportedNetworks: config.supportedNetworks,
    requiredBillingContactFields: ['postalAddress'],
    requiredShippingContactFields: [],
    total: { label: 'Graphene Security', amount: String(amount), type: 'final' }
  };
  const session = new ApplePaySession(4, request);
  session.onvalidatemerchant = async (event) => {
    try {
      const { merchantSession } = await applePaySession.validateMerchant({ validationUrl: event.validationURL });
      session.completeMerchantValidation(merchantSession);
    } catch {
      session.abort();
    }
  };
  return {
    ready: true,
    session,
    /** Wire onpaymentauthorized/oncancel, then session.begin(). */
    pay: ({ onAuthorized, onCancel }) => {
      session.onpaymentauthorized = async (event) => {
        try {
          const ok = await onAuthorized(event);
          session.completePayment(ok ? ApplePaySession.STATUS_SUCCESS : ApplePaySession.STATUS_FAILURE);
        } catch {
          session.completePayment(ApplePaySession.STATUS_FAILURE);
        }
      };
      session.oncancel = () => onCancel?.();
      session.begin();
    }
  };
};
