import { describe, it, expect, vi } from 'vitest';
import {
  PAYPAL_V6_SRC,
  COMPONENT_BY_METHOD,
  ELIGIBILITY_KEY,
  componentsFor,
  loadPayPalV6,
  createSdkInstance,
  findEligibleMethods as findEligibleMethods0,
  startWalletSession,
  submitCardPayment,
  confirmGooglePay,
  confirmApplePay
} from '../paypalV6.js';

// PayPal JS SDK v6 adapter (Expanded Checkout plan §3, A3). Everything takes
// its globals/instances as parameters so behaviour is testable with a
// controlled fake of window.paypal — these tests are NOT proof of live
// provider behaviour (plan §11 "What it cannot prove").

const fakeDocument = () => {
  const scripts = [];
  return {
    scripts,
    createElement: () => ({ src: '', async: false, onload: null, onerror: null }),
    head: { appendChild: (el) => scripts.push(el) },
    querySelector: () => scripts[0] || null
  };
};

describe('paypalV6 adapter', () => {
  it('uses the documented v6 script per environment and never mixes generations', () => {
    expect(PAYPAL_V6_SRC.live).toBe('https://www.paypal.com/web-sdk/v6/core');
    expect(PAYPAL_V6_SRC.sandbox).toBe('https://www.sandbox.paypal.com/web-sdk/v6/core');
    expect(PAYPAL_V6_SRC.live).not.toMatch(/sdk\/js/);
  });

  it('maps methods to v6 components and de-duplicates them (one instance per page)', () => {
    expect(COMPONENT_BY_METHOD.paypal).toBe('paypal-payments');
    expect(COMPONENT_BY_METHOD.paylater).toBe('paypal-payments');
    expect(COMPONENT_BY_METHOD.card).toBe('card-fields');
    expect(COMPONENT_BY_METHOD.applepay).toBe('applepay-payments');
    expect(COMPONENT_BY_METHOD.googlepay).toBe('googlepay-payments');
    expect(componentsFor(['paypal', 'paylater', 'card'])).toEqual(['paypal-payments', 'card-fields']);
    expect(componentsFor(['paypal'])).toEqual(['paypal-payments']);
  });

  it('loads the script once per document and resolves window.paypal', async () => {
    const document = fakeDocument();
    const window = { isBrowserSupportedByPayPal: () => true };
    const p1 = loadPayPalV6({ environment: 'sandbox', document, window });
    const p2 = loadPayPalV6({ environment: 'sandbox', document, window });
    expect(document.scripts).toHaveLength(1);
    expect(document.scripts[0].src).toBe(PAYPAL_V6_SRC.sandbox);
    window.paypal = { createInstance: vi.fn() };
    document.scripts[0].onload();
    const [a, b] = await Promise.all([p1, p2]);
    expect(a).toBe(window.paypal);
    expect(b).toBe(window.paypal);
  });

  it('rejects when the script fails to load (SAFE-05: honest failure, no fabricated success)', async () => {
    const document = fakeDocument();
    const window = {};
    const p = loadPayPalV6({ environment: 'live', document, window });
    document.scripts[0].onerror(new Error('blocked by CSP'));
    await expect(p).rejects.toThrow(/could not be loaded/i);
  });

  it('createSdkInstance refuses an unsupported browser instead of throwing', async () => {
    const instance = await createSdkInstance({ paypal: { createInstance: vi.fn() }, clientToken: 'ct', components: ['paypal-payments'], window: { isBrowserSupportedByPayPal: () => false } });
    expect(instance).toMatchObject({ supported: false, instance: null });
  });

  it('createSdkInstance passes the browser-safe client token, components and page type', async () => {
    const createInstance = vi.fn().mockResolvedValue({ ok: true });
    const r = await createSdkInstance({ paypal: { createInstance }, clientToken: 'ct-1', components: ['card-fields'], window: { isBrowserSupportedByPayPal: () => true } });
    expect(createInstance).toHaveBeenCalledWith({ clientToken: 'ct-1', components: ['card-fields'], pageType: 'checkout' });
    expect(JSON.stringify(createInstance.mock.calls[0])).not.toMatch(/client.?secret/i);
    expect(r.supported).toBe(true);
  });

  it('findEligibleMethods asks for the current amount/currency and maps v6 eligibility keys (FIN-02)', async () => {
    const findEligibleMethods = vi.fn().mockResolvedValue({ isEligible: (k) => k === 'advanced_cards' || k === 'paypal' });
    const r = await findEligibleMethods0({ instance: { findEligibleMethods }, amount: '105.44' });
    expect(findEligibleMethods).toHaveBeenCalledWith({ amount: '105.44', currencyCode: 'GBP', countryCode: 'GB' });
    expect(r.isEligible('card')).toBe(true);
    expect(r.isEligible('paypal')).toBe(true);
    expect(r.isEligible('paylater')).toBe(false);
    expect(r.isEligible('credit')).toBe(false);
  });

  it('the wallet session is created with the server order id and forwards approve/cancel/error', async () => {
    const session = { start: vi.fn() };
    const createPayPalOneTimePaymentSession = vi.fn().mockReturnValue(session);
    const onApprove = vi.fn(); const onCancel = vi.fn(); const onError = vi.fn();
    await startWalletSession({ instance: { createPayPalOneTimePaymentSession }, orderId: 'PP-1', onApprove, onCancel, onError });
    const opts = createPayPalOneTimePaymentSession.mock.calls[0][0];
    expect(opts.orderId).toBe('PP-1');
    opts.onApprove({ orderId: 'PP-1', payerId: 'PAYER' });
    opts.onCancel();
    opts.onError(new Error('popup blocked'));
    expect(onApprove).toHaveBeenCalledWith({ orderId: 'PP-1', payerId: 'PAYER' });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'popup blocked' }));
    expect(session.start).toHaveBeenCalledTimes(1);
  });

  it('card submit passes the order id string plus the billing address and returns the v6 outcome', async () => {
    const submit = vi.fn().mockResolvedValue({ state: 'succeeded', data: { orderId: 'PP-1', liabilityShift: 'POSSIBLE' } });
    const r = await submitCardPayment({ cardSession: { submit }, orderId: 'PP-1', billingAddress: { postalCode: 'W1 1AA', streetAddress: '1 Main St', city: 'London', countryCode: 'GB' } });
    expect(submit).toHaveBeenCalledWith('PP-1', { billingAddress: { postalCode: 'W1 1AA', streetAddress: '1 Main St', city: 'London', countryCode: 'GB' } });
    expect(r).toEqual({ state: 'succeeded', orderId: 'PP-1', liabilityShift: 'POSSIBLE' });
  });

  it('Google Pay confirmation maps APPROVED vs PAYER_ACTION_REQUIRED', async () => {
    const ok = await confirmGooglePay({ googlePaySession: { confirmOrder: vi.fn().mockResolvedValue({ status: 'APPROVED' }) }, orderId: 'PP-1', paymentMethodData: { x: 1 } });
    expect(ok).toMatchObject({ approved: true, payerActionRequired: false });
    const action = await confirmGooglePay({ googlePaySession: { confirmOrder: vi.fn().mockResolvedValue({ status: 'PAYER_ACTION_REQUIRED' }) }, orderId: 'PP-1', paymentMethodData: {} });
    expect(action).toMatchObject({ approved: false, payerActionRequired: true });
  });

  it('Apple Pay confirmation passes the payment token and contacts', async () => {
    const confirmOrder = vi.fn().mockResolvedValue({ status: 'APPROVED' });
    const r = await confirmApplePay({ applePaySession: { confirmOrder }, orderId: 'PP-1', token: { paymentToken: 't' }, billingContact: { a: 1 }, shippingContact: { b: 2 } });
    expect(confirmOrder).toHaveBeenCalledWith({ orderId: 'PP-1', token: { paymentToken: 't' }, billingContact: { a: 1 }, shippingContact: { b: 2 } });
    expect(r.approved).toBe(true);
  });
});

