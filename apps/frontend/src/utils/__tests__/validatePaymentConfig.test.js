import { describe, it, expect } from 'vitest';
import { validatePaymentConfig } from '../../../scripts/validate-payment-config.mjs';

// BASE-06 for the frontend build: a production build must fail on sandbox
// endpoints, test/example identifiers or buyer-country overrides.
describe('validatePaymentConfig (build-time, BASE-06)', () => {
  const PROD_API = { VITE_API_BASE_URL: 'https://api.graphene-security.com/api' };

  it('accepts a production build with a real client id and the live SDK host', () => {
    const r = validatePaymentConfig({ ...PROD_API, VITE_PAYPAL_CLIENT_ID: 'A'.repeat(60) });
    expect(r).toMatchObject({ ok: true, errors: [], productionApi: true });
  });

  it('rejects test, example or missing client ids in a production build', () => {
    for (const bad of ['', 'test', 'YOUR_CLIENT_ID', 'your-sandbox-paypal-client-id']) {
      const r = validatePaymentConfig({ ...PROD_API, VITE_PAYPAL_CLIENT_ID: bad });
      expect(r.ok, `client id "${bad}"`).toBe(false);
      expect(r.errors.join('\n')).toMatch(/VITE_PAYPAL_CLIENT_ID/);
    }
  });

  it('rejects a sandbox SDK host and a buyer-country override in a production build', () => {
    expect(validatePaymentConfig({ ...PROD_API, VITE_PAYPAL_CLIENT_ID: 'A'.repeat(60), VITE_PAYPAL_SDK_ENV: 'sandbox' }).ok).toBe(false);
    expect(validatePaymentConfig({ ...PROD_API, VITE_PAYPAL_CLIENT_ID: 'A'.repeat(60), VITE_PAYPAL_BUYER_COUNTRY_OVERRIDE: 'GB' }).errors.join()).toMatch(/BUYER_COUNTRY_OVERRIDE/);
  });

  it('allows a sandbox SDK against a non-production API, and warns on the reverse', () => {
    expect(validatePaymentConfig({ VITE_API_BASE_URL: 'http://localhost:5000/api', VITE_PAYPAL_CLIENT_ID: 'test', VITE_PAYPAL_SDK_ENV: 'sandbox' }).ok).toBe(true);
    const r = validatePaymentConfig({ VITE_API_BASE_URL: 'http://localhost:5000/api', VITE_PAYPAL_SDK_ENV: 'live' });
    expect(r.ok).toBe(true);
    expect(r.warnings.join()).toMatch(/non-production/i);
  });

  it('rejects an unknown SDK environment value', () => {
    expect(validatePaymentConfig({ VITE_PAYPAL_SDK_ENV: 'prod' }).ok).toBe(false);
  });
});
