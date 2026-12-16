import { describe, it, expect } from 'vitest';
import {
  PAYMENT_FEATURE_FLAGS,
  readPaymentFeatures,
  validatePaymentEnvironment,
  assertPaymentEnvironmentValid,
  paymentMethodsForContext
} from '../paymentFeatures.js';

// Plan §14 "Suggested feature flags" + §3 "Add automated configuration checks
// that reject sandbox endpoints, test buyer-country overrides and unresolved
// example identifiers in production" (BASE-06) + "UI and deployment respect
// the appropriate environment's status" (BASE-08) + Credit gate (FIN-04).

const LIVE_PROD = {
  NODE_ENV: 'production',
  PAYPAL_ENVIRONMENT: 'live',
  PAYPAL_CLIENT_ID: 'A'.repeat(60),
  PAYPAL_CLIENT_SECRET: 's'.repeat(60),
  PAYPAL_WEBHOOK_ID: 'WH-1',
  PAYPAL_FLASH_WEBHOOK_ID: 'WH-2',
  PAYPAL_AEGIS_WEBHOOK_ID: 'WH-3'
};

describe('payment feature flags', () => {
  it('are all off by default, including standalone Credit', () => {
    const f = readPaymentFeatures({});
    for (const key of Object.keys(PAYMENT_FEATURE_FLAGS)) expect(f.features[key], key).toBe(false);
    expect(f.features.paypalCreditStandaloneEnabled).toBe(false);
    expect(f.creditApprovalRef).toBeNull();
  });

  it('enable only on an explicit "true"/"1"; anything else is off', () => {
    expect(readPaymentFeatures({ PAYPAL_GUEST_CARDS_ENABLED: 'true' }).features.paypalGuestCardsEnabled).toBe(true);
    expect(readPaymentFeatures({ PAYPAL_GUEST_CARDS_ENABLED: '1' }).features.paypalGuestCardsEnabled).toBe(true);
    expect(readPaymentFeatures({ PAYPAL_GUEST_CARDS_ENABLED: 'TRUE' }).features.paypalGuestCardsEnabled).toBe(true);
    for (const v of ['false', 'yes', '0', '', 'on']) {
      expect(readPaymentFeatures({ PAYPAL_GUEST_CARDS_ENABLED: v }).features.paypalGuestCardsEnabled, JSON.stringify(v)).toBe(false);
    }
  });

  it('derive the customer-visible method list from flags + order context (BASE-08, FIN-02, FIN-10)', () => {
    const off = paymentMethodsForContext(readPaymentFeatures({}), { currency: 'GBP', country: 'GB', products: ['hardware'] });
    expect(off.map((m) => m.id)).toEqual(['paypal']);

    const all = readPaymentFeatures({
      PAYPAL_EXPANDED_CHECKOUT_ENABLED: 'true',
      PAYPAL_GUEST_CARDS_ENABLED: 'true',
      PAYPAL_APPLE_PAY_ENABLED: 'true',
      PAYPAL_GOOGLE_PAY_ENABLED: 'true',
      PAYPAL_PAY_LATER_ENABLED: 'true',
      PAYPAL_APPLE_PAY_DOMAINS: 'graphene-security.com'
    });
    const gb = paymentMethodsForContext(all, { currency: 'GBP', country: 'GB', products: ['hardware'] });
    expect(gb.map((m) => m.id)).toEqual(['paypal', 'card', 'applepay', 'googlepay', 'paylater']);

    // Financing is UK + GBP only; other customers keep the non-financing methods
    const us = paymentMethodsForContext(all, { currency: 'GBP', country: 'US', products: ['hardware'] });
    expect(us.map((m) => m.id)).toEqual(['paypal', 'card', 'applepay', 'googlepay']);

    // Digital-only baskets never advertise financing (FIN-10: no approval recorded)
    const digital = paymentMethodsForContext(all, { currency: 'GBP', country: 'GB', products: ['digital'] });
    expect(digital.map((m) => m.id)).toEqual(['paypal', 'card', 'applepay', 'googlepay']);

    // Non-GBP is rejected outright (the store sells in GBP only)
    expect(() => paymentMethodsForContext(all, { currency: 'USD', country: 'GB', products: ['hardware'] })).toThrow(/GBP/);
  });

  it('never lists standalone Credit unless the flag AND the recorded approval are present (FIN-04)', () => {
    const gated = readPaymentFeatures({ PAYPAL_EXPANDED_CHECKOUT_ENABLED: 'true', PAYPAL_CREDIT_STANDALONE_ENABLED: 'true' });
    expect(() => paymentMethodsForContext(gated, { currency: 'GBP', country: 'GB', products: ['hardware'] })).toThrow(/approval/i);
    const approved = readPaymentFeatures({
      PAYPAL_EXPANDED_CHECKOUT_ENABLED: 'true',
      PAYPAL_CREDIT_STANDALONE_ENABLED: 'true',
      PAYPAL_CREDIT_APPROVAL_REF: 'PAYPAL-CREDIT-2026-012'
    });
    expect(paymentMethodsForContext(approved, { currency: 'GBP', country: 'GB', products: ['hardware'] }).map((m) => m.id)).toContain('credit');
  });
});

describe('validatePaymentEnvironment (BASE-06)', () => {
  it('accepts a consistent live production configuration', () => {
    const r = validatePaymentEnvironment(LIVE_PROD);
    expect(r.errors).toEqual([]);
    expect(r.ok).toBe(true);
  });

  it('rejects sandbox environment in production', () => {
    const r = validatePaymentEnvironment({ ...LIVE_PROD, PAYPAL_ENVIRONMENT: 'sandbox' });
    expect(r.ok).toBe(false);
    expect(r.errors.join('\n')).toMatch(/PAYPAL_ENVIRONMENT=live/);
    expect(validatePaymentEnvironment({ ...LIVE_PROD, PAYPAL_ENVIRONMENT: undefined }).ok).toBe(false);
  });

  it('rejects test, example or placeholder client credentials in production', () => {
    for (const bad of ['test', 'YOUR_CLIENT_ID', 'sb-example', 'your-sandbox-paypal-client-id', '']) {
      const r = validatePaymentEnvironment({ ...LIVE_PROD, PAYPAL_CLIENT_ID: bad });
      expect(r.ok, `client id "${bad}"`).toBe(false);
      expect(r.errors.join('\n')).toMatch(/PAYPAL_CLIENT_ID/);
    }
    const secret = validatePaymentEnvironment({ ...LIVE_PROD, PAYPAL_CLIENT_SECRET: 'test-paypal-client-secret' });
    expect(secret.ok).toBe(false);
  });

  it('rejects a test buyer-country override in production', () => {
    const r = validatePaymentEnvironment({ ...LIVE_PROD, PAYPAL_BUYER_COUNTRY_OVERRIDE: 'GB' });
    expect(r.ok).toBe(false);
    expect(r.errors.join('\n')).toMatch(/BUYER_COUNTRY_OVERRIDE/);
  });

  it('warns (but still boots) when a webhook id is missing in production', () => {
    const r = validatePaymentEnvironment({ ...LIVE_PROD, PAYPAL_FLASH_WEBHOOK_ID: '' });
    expect(r.ok).toBe(true);
    expect(r.warnings.join('\n')).toMatch(/PAYPAL_FLASH_WEBHOOK_ID/);
  });

  it('refuses standalone Credit without recorded approval evidence, wherever it runs', () => {
    const r = validatePaymentEnvironment({ ...LIVE_PROD, PAYPAL_CREDIT_STANDALONE_ENABLED: 'true' });
    expect(r.ok).toBe(false);
    expect(r.errors.join('\n')).toMatch(/PAYPAL_CREDIT_APPROVAL_REF/);
    expect(validatePaymentEnvironment({ ...LIVE_PROD, PAYPAL_CREDIT_STANDALONE_ENABLED: 'true', PAYPAL_CREDIT_APPROVAL_REF: 'X' }).ok).toBe(true);
  });

  it('requires Apple Pay domain registration when Apple Pay is enabled', () => {
    const r = validatePaymentEnvironment({ ...LIVE_PROD, PAYPAL_APPLE_PAY_ENABLED: 'true' });
    expect(r.ok).toBe(false);
    expect(r.errors.join('\n')).toMatch(/PAYPAL_APPLE_PAY_DOMAINS/);
  });

  it('flags live credentials outside production as a warning, not an error', () => {
    const r = validatePaymentEnvironment({ NODE_ENV: 'development', PAYPAL_ENVIRONMENT: 'live', PAYPAL_CLIENT_ID: 'A'.repeat(60), PAYPAL_CLIENT_SECRET: 's'.repeat(60) });
    expect(r.ok).toBe(true);
    expect(r.warnings.join('\n')).toMatch(/live credentials/i);
  });

  it('non-production with no PayPal configuration at all is valid (payments simply unavailable)', () => {
    const r = validatePaymentEnvironment({ NODE_ENV: 'test' });
    expect(r.ok).toBe(true);
    expect(r.errors).toEqual([]);
  });

  it('assertPaymentEnvironmentValid throws with every error listed', () => {
    expect(() => assertPaymentEnvironmentValid({ NODE_ENV: 'production' })).toThrow(/PAYPAL_ENVIRONMENT=live[\s\S]*PAYPAL_CLIENT_ID/);
    expect(() => assertPaymentEnvironmentValid(LIVE_PROD)).not.toThrow();
  });
});
