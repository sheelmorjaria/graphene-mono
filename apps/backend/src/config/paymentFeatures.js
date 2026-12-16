// Payment feature flags and environment validation (Expanded Checkout plan
// §3, §14). Flags live in trusted server configuration only; a browser may
// never override them. All expanded-checkout methods are OFF by default.

import { assertSupportedCurrency } from '../utils/money.js';

export const PAYMENT_FEATURE_FLAGS = Object.freeze({
  paypalExpandedCheckoutEnabled: 'PAYPAL_EXPANDED_CHECKOUT_ENABLED',
  paypalGuestCardsEnabled: 'PAYPAL_GUEST_CARDS_ENABLED',
  paypalApplePayEnabled: 'PAYPAL_APPLE_PAY_ENABLED',
  paypalGooglePayEnabled: 'PAYPAL_GOOGLE_PAY_ENABLED',
  paypalPayLaterEnabled: 'PAYPAL_PAY_LATER_ENABLED',
  // Default false until the credit-broker authorisation and PayPal credit
  // agreement are recorded (plan §1 "Critical UK Credit distinction").
  paypalCreditStandaloneEnabled: 'PAYPAL_CREDIT_STANDALONE_ENABLED'
});

const isTrue = (v) => typeof v === 'string' && (v === 'true' || v === '1' || v === 'TRUE');

/** Read the flags from an environment (defaults to process.env). */
export const readPaymentFeatures = (env = process.env) => {
  const features = {};
  for (const [key, varName] of Object.entries(PAYMENT_FEATURE_FLAGS)) features[key] = isTrue(env[varName]);
  return {
    features,
    // Evidence that standalone Credit may be shown (capability register row).
    creditApprovalRef: env.PAYPAL_CREDIT_APPROVAL_REF?.trim() || null,
    applePayDomains: (env.PAYPAL_APPLE_PAY_DOMAINS || '').split(',').map((d) => d.trim().toLowerCase()).filter(Boolean)
  };
};

const METHOD_DEFINITIONS = {
  paypal: { id: 'paypal', label: 'PayPal', kind: 'wallet' },
  card: { id: 'card', label: 'Debit or credit card', kind: 'card' },
  applepay: { id: 'applepay', label: 'Apple Pay', kind: 'wallet' },
  googlepay: { id: 'googlepay', label: 'Google Pay', kind: 'wallet' },
  paylater: { id: 'paylater', label: 'Pay Later', kind: 'financing' },
  credit: { id: 'credit', label: 'PayPal Credit', kind: 'financing' }
};

/**
 * Which methods may be OFFERED for an order context. Provider eligibility
 * (PayPal's findEligibleMethods) can only narrow this list, never widen it.
 *
 * context: { currency, country, products: ['hardware'|'service'|'digital'] }
 */
export const paymentMethodsForContext = ({ features, creditApprovalRef }, context) => {
  assertSupportedCurrency(context?.currency);
  const country = String(context?.country || '').toUpperCase();
  const products = Array.isArray(context?.products) && context.products.length ? context.products : ['hardware'];
  const hardwareOnly = products.every((p) => p === 'hardware');
  const ukFinancing = country === 'GB';

  if (creditApprovalRef === null && features.paypalCreditStandaloneEnabled) {
    throw new Error('Standalone PayPal Credit is enabled without recorded approval evidence (PAYPAL_CREDIT_APPROVAL_REF)');
  }

  const ids = ['paypal'];
  if (features.paypalExpandedCheckoutEnabled) {
    if (features.paypalGuestCardsEnabled) ids.push('card');
    if (features.paypalApplePayEnabled) ids.push('applepay');
    if (features.paypalGooglePayEnabled) ids.push('googlepay');
    // Financing: UK + GBP + hardware only. Approval for handsets is not
    // approval for services or digital products (FIN-10).
    if (features.paypalPayLaterEnabled && ukFinancing && hardwareOnly) ids.push('paylater');
    if (features.paypalCreditStandaloneEnabled && creditApprovalRef && ukFinancing && hardwareOnly) ids.push('credit');
  }
  return ids.map((id) => ({ ...METHOD_DEFINITIONS[id], expanded: features.paypalExpandedCheckoutEnabled }));
};

const EXAMPLE_ID = /^(test|your|sb-|example|xxx|placeholder|<)/i;
const PLACEHOLDER_SECRET = /(test|example|your|placeholder|secret$)/i;

/**
 * Validate the PayPal/payment environment. Returns { ok, errors, warnings }.
 * In production, an inconsistent configuration is an error so the process
 * refuses to boot (BASE-06). Elsewhere it is at most a warning, so tests and
 * local development can run without PayPal at all.
 */
export const validatePaymentEnvironment = (env = process.env) => {
  const errors = [];
  const warnings = [];
  const production = env.NODE_ENV === 'production';
  const environment = String(env.PAYPAL_ENVIRONMENT || '').toLowerCase();
  const clientId = env.PAYPAL_CLIENT_ID || '';
  const clientSecret = env.PAYPAL_CLIENT_SECRET || '';
  const { features, creditApprovalRef, applePayDomains } = readPaymentFeatures(env);

  if (production) {
    if (environment !== 'live') errors.push('NODE_ENV=production requires PAYPAL_ENVIRONMENT=live (refusing to boot against sandbox)');
    if (!clientId || EXAMPLE_ID.test(clientId) || clientId.length < 20) errors.push('PAYPAL_CLIENT_ID is missing or looks like a test/example identifier');
    if (!clientSecret || PLACEHOLDER_SECRET.test(clientSecret) || clientSecret.length < 20) errors.push('PAYPAL_CLIENT_SECRET is missing or looks like a test/example value');
    if (env.PAYPAL_BUYER_COUNTRY_OVERRIDE) errors.push('PAYPAL_BUYER_COUNTRY_OVERRIDE must not be set in production');
    for (const name of ['PAYPAL_WEBHOOK_ID', 'PAYPAL_FLASH_WEBHOOK_ID', 'PAYPAL_AEGIS_WEBHOOK_ID']) {
      if (!env[name]) warnings.push(`${name} is not set in production: that webhook endpoint rejects every event (fails closed)`);
    }
  } else if (environment === 'live') {
    warnings.push('Live credentials for PayPal are configured outside production (NODE_ENV is not "production")');
  }

  if (features.paypalCreditStandaloneEnabled && !creditApprovalRef) {
    errors.push('PAYPAL_CREDIT_STANDALONE_ENABLED=true requires PAYPAL_CREDIT_APPROVAL_REF (credit-broker authorisation and PayPal credit agreement)');
  }
  if (features.paypalApplePayEnabled && applePayDomains.length === 0) {
    errors.push('PAYPAL_APPLE_PAY_ENABLED=true requires PAYPAL_APPLE_PAY_DOMAINS (every host that presents Apple Pay must be registered)');
  }
  if (features.paypalCreditStandaloneEnabled && !features.paypalExpandedCheckoutEnabled) {
    warnings.push('PAYPAL_CREDIT_STANDALONE_ENABLED has no effect while PAYPAL_EXPANDED_CHECKOUT_ENABLED is off');
  }

  return { ok: errors.length === 0, errors, warnings, features };
};

/** Throw if the environment is invalid — called at server start. */
export const assertPaymentEnvironmentValid = (env = process.env) => {
  const result = validatePaymentEnvironment(env);
  if (!result.ok) {
    throw new Error(`Payment configuration is invalid:\n- ${result.errors.join('\n- ')}`);
  }
  return result;
};
