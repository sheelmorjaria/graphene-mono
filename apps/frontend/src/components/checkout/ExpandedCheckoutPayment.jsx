import React, { useEffect, useRef, useState } from 'react';
import { useCheckout } from '../../contexts/CheckoutContext';
import { formatCurrency } from '../../services/paymentService';
import {
  getPayPalClientToken,
  createExpandedOrder,
  captureAttempt,
  getCheckoutStatus
} from '../../services/expandedCheckoutService';
import {
  componentsFor,
  loadPayPalV6,
  createSdkInstance,
  findEligibleMethods,
  startWalletSession,
  submitCardPayment,
  confirmGooglePay,
  confirmApplePay,
  prepareGooglePay,
  prepareApplePay
} from '../../utils/paypalV6';

// Expanded Checkout payment component (plan §4, §10). One v6 SDK instance
// per mount; the server creates the PayPal order and captures it. Client
// eligibility only narrows what is offered — the server enforces the rest.
//
// Outcomes shown to the customer (plan §4 table):
//   completed  → onSuccess(order)
//   pending    → "being checked", no second attempt, status polled
//   declined   → basket kept, try another way
//   unavailable→ other methods stay usable

const splitFullName = (fullName = '') => {
  const parts = fullName.trim().split(/\s+/);
  return { firstName: parts.shift() || '', lastName: parts.join(' ') || '' };
};

const mapAddressForApi = (address = {}) => ({
  ...splitFullName(address.fullName),
  addressLine1: address.addressLine1,
  addressLine2: address.addressLine2 || '',
  city: address.city,
  stateProvince: address.stateProvince,
  postalCode: address.postalCode,
  country: address.country,
  phoneNumber: address.phoneNumber || ''
});

const WALLET_METHODS = new Set(['paypal', 'paylater', 'credit']);
const POLL_INTERVAL_MS = 5000;
const POLL_ATTEMPTS = 24; // ~2 minutes, then leave the pending message

const METHOD_LABEL = {
  paypal: 'PayPal',
  paylater: 'Pay Later',
  credit: 'PayPal Credit',
  card: 'Debit or credit card',
  applepay: 'Apple Pay',
  googlepay: 'Google Pay'
};

const CardFields = ({ cardSession }) => {
  const numberRef = useRef(null);
  const expiryRef = useRef(null);
  const cvvRef = useRef(null);
  const [fieldError, setFieldError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const fields = [
          ['number', numberRef, 'Card number'],
          ['expiry', expiryRef, 'MM/YY'],
          ['cvv', cvvRef, 'CVV']
        ];
        for (const [type, ref, placeholder] of fields) {
          const el = await cardSession.createCardFieldsComponent({ type, placeholder });
          if (cancelled) return;
          ref.current?.replaceChildren(el);
        }
      } catch (error) {
        if (!cancelled) setFieldError(error?.message || 'Card fields could not be shown');
      }
    })();
    return () => { cancelled = true; };
  }, [cardSession]);

  return (
    <div className="space-y-3" data-testid="card-fields">
      <label className="block text-sm text-text-secondary">
        Card number
        <div ref={numberRef} className="mt-1 min-h-[44px] rounded-md border border-border-subtle bg-bg-elevated" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm text-text-secondary">
          Expiry
          <div ref={expiryRef} className="mt-1 min-h-[44px] rounded-md border border-border-subtle bg-bg-elevated" />
        </label>
        <label className="block text-sm text-text-secondary">
          Security code
          <div ref={cvvRef} className="mt-1 min-h-[44px] rounded-md border border-border-subtle bg-bg-elevated" />
        </label>
      </div>
      {fieldError && <p className="text-sm text-red-400" role="alert">{fieldError}</p>}
    </div>
  );
};

// Native wallet sheet (Apple Pay / Google Pay). The order is created when the
// customer authorises, confirmed with the wallet token, then captured by the
// server — the same core as every other method (plan §10.D/E).
const WalletButton = ({ methodId, instance, environment, amount, createOrder, finish, onError, onCancel, onUnavailable }) => {
  const containerRef = useRef(null);
  const prepRef = useRef(null);
  const [state, setState] = useState('checking'); // checking | ready | unavailable | processing

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const prep = methodId === 'googlepay'
        ? await prepareGooglePay({ instance, amount, environment })
        : await prepareApplePay({ instance, amount });
      if (cancelled) return;
      if (!prep.ready) { setState('unavailable'); onUnavailable?.(methodId); return; }
      prepRef.current = prep;
      if (methodId === 'googlepay' && containerRef.current) containerRef.current.replaceChildren(prep.button);
      setState('ready');
    })().catch((e) => { if (!cancelled) { setState('unavailable'); onError?.(e?.message || 'The wallet could not be opened.'); } });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [methodId]);

  const startGooglePay = () => prepRef.current.pay({
    onAuthorized: async (paymentData) => {
      const created = await createOrder();
      if (!created.ok) return false;
      const { approved } = await confirmGooglePay({ googlePaySession: prepRef.current.googlePaySession, orderId: created.data.paypalOrderId, paymentMethodData: paymentData.paymentMethodData });
      if (approved) await finish(created.data);
      return approved;
    }
  }).catch((e) => { setState('ready'); onError?.(e?.message || 'Google Pay could not complete.'); });

  const startApplePay = () => prepRef.current.pay({
    onAuthorized: async (event) => {
      const created = await createOrder();
      if (!created.ok) return false;
      const { approved } = await confirmApplePay({ applePaySession: prepRef.current.session, orderId: created.data.paypalOrderId, token: event.payment.token, billingContact: event.payment.billingContact, shippingContact: event.payment.shippingContact });
      if (approved) await finish(created.data);
      return approved;
    },
    onCancel: () => { setState('ready'); onCancel?.(); }
  });

  useEffect(() => {
    if (methodId !== 'applepay' || state !== 'ready' || !containerRef.current) return;
    const el = document.createElement('apple-pay-button');
    el.setAttribute('type', 'buy');
    el.setAttribute('locale', 'en-GB');
    el.addEventListener('click', startApplePay);
    containerRef.current.replaceChildren(el);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [methodId, state]);

  if (state === 'unavailable') {
    return <p className="text-sm text-text-secondary" data-testid="wallet-unavailable">{methodId === 'applepay' ? 'Apple Pay' : 'Google Pay'} is not available on this device or browser. Please choose another way to pay.</p>;
  }
  return (
    <div>
      {methodId === 'googlepay'
        ? <div ref={containerRef} className="min-h-[40px]" data-testid="google-pay-button" onClick={state === 'ready' ? startGooglePay : undefined} />
        : <div ref={containerRef} className="min-h-[40px]" data-testid="apple-pay-button" />}
      {state === 'checking' && <p className="text-xs text-text-muted mt-2">Checking {methodId === 'applepay' ? 'Apple Pay' : 'Google Pay'}…</p>}
      {state === 'processing' && <p className="text-xs text-text-muted mt-2" aria-live="polite">Confirming with your wallet…</p>}
      <button type="button" onClick={methodId === 'googlepay' ? startGooglePay : startApplePay} disabled={state !== 'ready'} className="sr-only">Pay with {methodId === 'applepay' ? 'Apple Pay' : 'Google Pay'}</button>
    </div>
  );
};

const ExpandedCheckoutPayment = ({
  method = 'paypal',
  orderSummary,
  onSuccess,
  onError,
  onCancel,
  onPending,
  onMethodUnavailable,
  allowCredit = false
}) => {
  const { guestEmail, isGuestCheckout, shippingMethod, billingAddress, shippingAddress } = useCheckout();
  const [status, setStatus] = useState('initialising'); // initialising | ready | processing | pending | error
  const [error, setError] = useState(null);
  const [pendingMessage, setPendingMessage] = useState(null);
  const sdkRef = useRef(null);
  const sdkEnvironmentRef = useRef('sandbox');
  const cardSessionRef = useRef(null);
  const pollRef = useRef(null);

  const methodId = method.id || method.type || method;

  const fail = (message) => {
    setStatus('ready');
    setError(message);
    onError?.(message);
  };

  const pending = (data) => {
    setStatus('pending');
    setPendingMessage(data?.message || 'Your payment is being confirmed. Nothing else needs to be done; we will email you once it has checked out.');
    onPending?.(data);
    // SAFE-02: recover after refresh/return by asking the session-protected status endpoint
    const attemptId = data?.attemptId;
    if (!attemptId || pollRef.current) return;
    let tries = 0;
    pollRef.current = setInterval(async () => {
      tries += 1;
      try {
        const r = await getCheckoutStatus(attemptId);
        if (r.ok && r.data?.state === 'COMPLETED' && r.data.paid) {
          clearInterval(pollRef.current); pollRef.current = null;
          onSuccess?.({ orderId: r.data.orderId, orderNumber: r.data.orderNumber, amount: r.data.amount, paymentMethod: 'paypal', status: 'captured' });
        }
      } catch { /* keep polling until the budget is spent */ }
      if (tries >= POLL_ATTEMPTS) { clearInterval(pollRef.current); pollRef.current = null; }
    }, POLL_INTERVAL_MS);
  };

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  const capture = async (attemptId, payerId) => {
    let r;
    try {
      r = await captureAttempt(attemptId, { payerId });
    } catch {
      // Network failure after approval: outcome unknown — never a second charge
      return pending({ attemptId, status: 'pending_confirmation', message: 'We could not confirm the result straight away. Your payment is being checked; we will email you once it has.' });
    }
    if (r.ok && r.data?.status === 'captured') {
      onSuccess?.({ ...r.data, status: 'captured' });
      return true;
    }
    if (r.ok && (r.data?.status === 'pending_confirmation' || r.data?.status === 'already_captured')) {
      if (r.data?.status === 'already_captured') { onSuccess?.({ ...r.data, status: 'captured' }); return true; }
      pending(r.data);
      return true; // a pending outcome is handled; the sheet may close
    }
    if (r.status === 402) { fail(r.error || 'Your payment was declined. No money has been taken; your basket is kept so you can try another way to pay.'); return false; }
    if (r.status === 409) {
      if (r.data?.status === 'not_approved') { fail(r.error || 'PayPal has not confirmed your approval yet. Please try again.'); return false; }
      if (r.data?.status === 'on_hold') { setStatus('pending'); setPendingMessage('Your payment is being reviewed. Please contact support with your PayPal order ID.'); return true; }
      fail(r.error || 'This payment can no longer be completed. Please return to the checkout and try again.');
      return false;
    }
    fail(r.error || 'Payment failed. Please try again or choose a different payment method.');
    return false;
  };

  const createOrderFor = async () => createExpandedOrder({
    shippingAddress: mapAddressForApi(shippingAddress || orderSummary?.shippingAddress),
    shippingMethodId: shippingMethod?.id,
    method: methodId,
    customerEmail: isGuestCheckout ? guestEmail : undefined,
    quote: orderSummary?.quote
  });

  const startPayment = async () => {
    if (status !== 'ready') return;
    setStatus('processing');
    setError(null);
    try {
      const created = await createOrderFor();
      if (!created.ok) {
        if (created.status === 409 && created.data?.status === 'stale_quote') return fail('Your order total has changed. Please review the updated total and try again.');
        return fail(created.error || 'We could not start the payment. Please try again.');
      }
      const { attemptId, paypalOrderId } = created.data;

      if (WALLET_METHODS.has(methodId)) {
        startWalletSession({
          instance: sdkRef.current,
          orderId: paypalOrderId,
          onApprove: ({ payerId }) => capture(attemptId, payerId),
          onCancel: () => { setStatus('ready'); onCancel?.(); },
          onError: (e) => fail(e?.message || 'The PayPal window could not be opened. Please try again.')
        });
        return;
      }

      if (methodId === 'card') {
        const result = await submitCardPayment({ cardSession: cardSessionRef.current, orderId: paypalOrderId, billingAddress: mapAddressForApi(billingAddress || shippingAddress) });
        if (result.state === 'succeeded') return capture(attemptId);
        if (result.state === 'canceled') { setStatus('ready'); setError('The 3D Secure check was cancelled. You can try again.'); return; }
        return fail(result.message || 'Your card could not be charged. Please check the details or try another way to pay.');
      }

      return fail('That payment method is not available.');
    } catch (e) {
      return fail(e?.message || 'Payment failed. Please try again or choose a different payment method.');
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (methodId === 'credit' && !allowCredit) throw new Error('PayPal Credit is not available');
        const token = await getPayPalClientToken();
        if (!token.ok) throw new Error(token.error || 'Payment service is unavailable');
        const paypal = await loadPayPalV6({ environment: token.data?.environment || 'sandbox' });
        const { supported, instance } = await createSdkInstance({ paypal, clientToken: token.data.clientToken, components: componentsFor([methodId]) });
        if (cancelled) return;
        if (!supported) throw new Error('This browser cannot run the PayPal payment window. Please use a different browser or device.');
        const eligibility = await findEligibleMethods({ instance, amount: orderSummary.orderTotal.toFixed(2) });
        if (cancelled) return;
        // FIN-02: provider eligibility hides the method; other methods remain
        if (!eligibility.isEligible(methodId)) {
          setStatus('error');
          setError(`${METHOD_LABEL[methodId] || 'That payment method'} is not available for this order. Please choose another way to pay.`);
          onMethodUnavailable?.(methodId);
          return;
        }
        sdkRef.current = instance;
        sdkEnvironmentRef.current = token.data?.environment || 'sandbox';
        if (methodId === 'card') cardSessionRef.current = instance.createCardFieldsOneTimePaymentSession();
        setStatus('ready');
      } catch (e) {
        if (cancelled) return;
        setStatus('error');
        setError(e?.message || 'Payment could not be started. Please try another way to pay.');
        onError?.(e?.message || 'Payment could not be started.');
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [methodId]);

  const busy = status === 'initialising' || status === 'processing';

  return (
    <div className="bg-bg-card border border-border-subtle rounded-lg p-5" data-testid="expanded-checkout" data-method={methodId}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-heading text-lg font-semibold text-text-primary">{METHOD_LABEL[methodId] || 'Pay'}</h3>
        <span className="font-mono text-lg text-cyan-400" data-testid="paypal-order-total">{formatCurrency(orderSummary.orderTotal)}</span>
      </div>

      {status === 'error' && (
        <div className="mb-4 p-3 rounded-md bg-red-subtle border border-red text-sm text-red-400" role="alert" data-testid="payment-error">
          {error}
        </div>
      )}

      {status === 'pending' && (
        <div className="mb-4 p-3 rounded-md bg-cyan-400/10 border border-cyan-400/30 text-sm text-text-primary" role="status" aria-live="polite" data-testid="payment-pending">
          {pendingMessage}
        </div>
      )}

      {status !== 'error' && status !== 'pending' && (
        <>
          {methodId === 'card' && cardSessionRef.current && <CardFields cardSession={cardSessionRef.current} />}
          {(methodId === 'applepay' || methodId === 'googlepay') && sdkRef.current && (
            <div className="mb-3">
              <WalletButton
                methodId={methodId}
                instance={sdkRef.current}
                environment={sdkEnvironmentRef.current}
                amount={orderSummary.orderTotal.toFixed(2)}
                createOrder={createOrderFor}
                finish={(data) => capture(data.attemptId)}
                onError={(m) => { setStatus('ready'); setError(m); onError?.(m); }}
                onCancel={() => { setStatus('ready'); onCancel?.(); }}
                onUnavailable={(m) => onMethodUnavailable?.(m)}
              />
            </div>
          )}
          {status !== 'processing' && error && (
            <div className="mb-4 p-3 rounded-md bg-red-subtle border border-red text-sm text-red-400" role="alert" data-testid="payment-error">{error}</div>
          )}
          {!(methodId === 'applepay' || methodId === 'googlepay') && <button
            type="button"
            onClick={startPayment}
            disabled={busy}
            aria-busy={busy}
            className="w-full inline-flex items-center justify-center px-6 py-3 rounded-md bg-gradient-to-r from-cyan-400 to-matrix-400 text-text-on-accent font-heading font-semibold text-sm uppercase tracking-wider hover:shadow-glow-cyan transition-all disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            data-testid="expanded-pay-button"
          >
            {status === 'processing' ? 'Processing…' : `Pay ${formatCurrency(orderSummary.orderTotal)}`}
          </button>}
          <p className="mt-3 text-xs text-text-muted">
            {isGuestCheckout ? 'No account is needed. ' : ''}Your payment is processed by PayPal; we never see your card details.
          </p>
        </>
      )}
    </div>
  );
};

export default ExpandedCheckoutPayment;
