import React from 'react';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import ExpandedCheckoutPayment from '../ExpandedCheckoutPayment';

// Browser tests with controlled adapters (plan §11): the v6 SDK and the API
// are faked; these prove UI state, guest flow, errors and recovery — not
// live provider behaviour (WALLET-10 requires manual device evidence).

const sdkRef = { current: null };
const walletSessionRef = { current: null };
const cardSessionRef = { current: null };

vi.mock('../../../contexts/CheckoutContext', () => ({
  useCheckout: () => checkoutRef.current
}));
const checkoutRef = { current: {} };

vi.mock('../../../services/paymentService', () => ({
  formatCurrency: (amount) => `£${amount.toFixed(2)}`
}));

const api = { getClientToken: vi.fn(), createOrder: vi.fn(), capture: vi.fn(), status: vi.fn() };
vi.mock('../../../services/expandedCheckoutService', () => ({
  getPayPalClientToken: (...a) => api.getClientToken(...a),
  createExpandedOrder: (...a) => api.createOrder(...a),
  captureAttempt: (...a) => api.capture(...a),
  getCheckoutStatus: (...a) => api.status(...a)
}));

vi.mock('../../../utils/paypalV6', async (orig) => ({
  ...(await orig()),
  loadPayPalV6: vi.fn(async () => ({ createInstance: vi.fn() })),
  createSdkInstance: vi.fn(async ({ paypal, components }) => ({ supported: sdkRef.current?.unsupported !== true, instance: { id: 'sdk', components, paypal, ...(sdkRef.current.methods || {}) } })),
  findEligibleMethods: vi.fn(async () => ({ isEligible: (m) => !(sdkRef.current?.ineligible || []).includes(m) })),
  startWalletSession: vi.fn(({ orderId, onApprove, onCancel, onError }) => {
    walletSessionRef.current = { onApprove, onCancel, onError, orderId };
    return { start: vi.fn() };
  }),
  submitCardPayment: vi.fn(async ({ orderId, billingAddress }) => {
    const r = await cardSessionRef.current.submit(orderId, billingAddress);
    return { state: r.state, orderId: r.data?.orderId, liabilityShift: r.data?.liabilityShift, message: r.data?.message };
  }),
  prepareGooglePay: vi.fn(async () => ({ ready: false, reason: 'not_ready' })),
  prepareApplePay: vi.fn(async () => ({ ready: false, reason: 'not_ready' }))
}));

const orderSummary = {
  cartTotal: 99.99,
  shippingCost: 5.99,
  orderTotal: 105.98,
  shippingAddress: { fullName: 'Jane Doe', addressLine1: '1 Main St', city: 'London', stateProvince: 'ENG', postalCode: 'W1 1AA', country: 'GB' }
};

const cardFieldFactory = async () => document.createElement('input');
const readySdk = () => {
  sdkRef.current = {
    methods: {
    createCardFieldsOneTimePaymentSession: () => ({
      createCardFieldsComponent: cardFieldFactory,
      submit: (...a) => cardSessionRef.current.submit(...a)
    })
    },
    ineligible: []
  };
};

beforeEach(() => {
  vi.clearAllMocks();
  checkoutRef.current = { guestEmail: '', isGuestCheckout: false, shippingMethod: { id: 'ship-1' }, shippingAddress: orderSummary.shippingAddress };
  walletSessionRef.current = null;
  cardSessionRef.current = { submit: vi.fn().mockResolvedValue({ state: 'succeeded', data: { orderId: 'PP-1', liabilityShift: 'POSSIBLE' } }) };
  readySdk();
  api.getClientToken.mockResolvedValue({ ok: true, data: { clientToken: 'ct', environment: 'sandbox' } });
  api.createOrder.mockResolvedValue({ ok: true, data: { attemptId: 'att-1', paypalOrderId: 'PP-1' } });
  api.capture.mockResolvedValue({ ok: true, status: 200, data: { status: 'captured', orderId: 'o1', orderNumber: 'ORD-1', amount: 105.98 } });
});

const renderReady = async (method = 'paypal', props = {}) => {
  const onSuccess = vi.fn(); const onError = vi.fn(); const onCancel = vi.fn(); const onPending = vi.fn(); const onMethodUnavailable = vi.fn();
  render(<ExpandedCheckoutPayment method={method} orderSummary={orderSummary} onSuccess={onSuccess} onError={onError} onCancel={onCancel} onPending={onPending} onMethodUnavailable={onMethodUnavailable} {...props} />);
  // settled = Pay button enabled, or an honest alert / unavailable notice
  await waitFor(() => {
    const button = screen.queryByTestId('expanded-pay-button');
    if (button && !button.disabled) return;
    if (screen.queryByRole('alert') || screen.queryByTestId('wallet-unavailable')) return;
    throw new Error('not settled');
  }, { timeout: 3000 });
  return { onSuccess, onError, onCancel, onPending, onMethodUnavailable };
};

describe('ExpandedCheckoutPayment — wallet (PayPal / Pay Later)', () => {
  it('initialises with the browser-safe token and renders the total and a Pay button', async () => {
    await renderReady('paypal');
    expect(api.getClientToken).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('paypal-order-total')).toHaveTextContent('£105.98');
    expect(screen.getByTestId('expanded-pay-button')).toHaveTextContent('Pay £105.98');
    expect(screen.getByText(/never see your card details/i)).toBeInTheDocument();
  });

  it('creates the server order for the chosen method, starts the wallet, captures on approval and hands the order to the page', async () => {
    const h = await renderReady('paylater');
    await act(async () => { fireEvent.click(screen.getByTestId('expanded-pay-button')); });
    await waitFor(() => expect(api.createOrder).toHaveBeenCalledTimes(1));
    expect(api.createOrder.mock.calls[0][0]).toMatchObject({ method: 'paylater', shippingMethodId: 'ship-1' });
    expect(api.createOrder.mock.calls[0][0].customerEmail).toBeUndefined();
    await waitFor(() => expect(walletSessionRef.current).not.toBeNull());
    expect(walletSessionRef.current.orderId).toBe('PP-1');
    await act(async () => { await walletSessionRef.current.onApprove({ orderId: 'PP-1', payerId: 'PAYER-1' }); });
    expect(api.capture).toHaveBeenCalledWith('att-1', { payerId: 'PAYER-1' });
    expect(h.onSuccess).toHaveBeenCalledWith(expect.objectContaining({ orderId: 'o1', status: 'captured' }));
  });

  it('guest checkout passes the guest email with the order (CARD-01: no account needed)', async () => {
    checkoutRef.current.isGuestCheckout = true;
    checkoutRef.current.guestEmail = 'guest@example.com';
    await renderReady('paypal');
    await act(async () => { fireEvent.click(screen.getByTestId('expanded-pay-button')); });
    await waitFor(() => expect(api.createOrder).toHaveBeenCalledTimes(1));
    expect(api.createOrder.mock.calls[0][0].customerEmail).toBe('guest@example.com');
    expect(screen.getByText(/no account is needed/i)).toBeInTheDocument();
  });

  it('WALLET-04: closing the PayPal window keeps the basket and lets the customer try again', async () => {
    const h = await renderReady('paypal');
    await act(async () => { fireEvent.click(screen.getByTestId('expanded-pay-button')); });
    await waitFor(() => expect(walletSessionRef.current).not.toBeNull());
    await act(async () => { walletSessionRef.current.onCancel(); });
    expect(h.onCancel).toHaveBeenCalledTimes(1);
    expect(api.capture).not.toHaveBeenCalled();
    expect(screen.getByTestId('expanded-pay-button')).not.toBeDisabled();
  });

  it('FIN-02: when the provider says the method is ineligible, it is hidden with an honest message and the page is told', async () => {
    sdkRef.current = { ...readySdk(), ineligible: ['paylater'] };
    const h = await renderReady('paylater');
    await waitFor(() => expect(h.onMethodUnavailable).toHaveBeenCalledWith('paylater'));
    expect(screen.queryByTestId('expanded-pay-button')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/not available for this order/i);
  });

  it('FIN-04: standalone Credit never mounts without the explicit allowance', async () => {
    const h = await renderReady('credit');
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/not available/i));
    expect(api.createOrder).not.toHaveBeenCalled();
    expect(h.onSuccess).not.toHaveBeenCalled();
  });

  it('PAY-03 / SAFE-02: a pending capture shows the checking message, blocks a second attempt, and recovers when the status turns paid', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      api.capture.mockResolvedValue({ ok: true, status: 202, data: { status: 'pending_confirmation', attemptId: 'att-1', paypalOrderId: 'PP-1', message: 'Being checked' } });
      const h = await renderReady('paypal');
      await act(async () => { fireEvent.click(screen.getByTestId('expanded-pay-button')); });
      await waitFor(() => expect(walletSessionRef.current).not.toBeNull());
      await act(async () => { await walletSessionRef.current.onApprove({ orderId: 'PP-1', payerId: 'P' }); });
      expect(screen.getByTestId('payment-pending')).toHaveTextContent('Being checked');
      expect(screen.queryByTestId('expanded-pay-button')).not.toBeInTheDocument();
      expect(h.onSuccess).not.toHaveBeenCalled();
      expect(h.onPending).toHaveBeenCalledWith(expect.objectContaining({ attemptId: 'att-1' }));

      api.status.mockResolvedValue({ ok: true, data: { state: 'COMPLETED', paid: true, orderNumber: 'ORD-9', amount: 105.98 } });
      await act(async () => { await vi.advanceTimersByTimeAsync(5100); });
      expect(h.onSuccess).toHaveBeenCalledWith(expect.objectContaining({ orderNumber: 'ORD-9', status: 'captured' }));
    } finally {
      vi.useRealTimers();
    }
  });

  it('a declined payment keeps the basket, shows the reason, and never calls onSuccess', async () => {
    api.capture.mockResolvedValue({ ok: false, status: 402, error: 'Your payment was declined by PayPal.', data: { status: 'declined' } });
    const h = await renderReady('paypal');
    await act(async () => { fireEvent.click(screen.getByTestId('expanded-pay-button')); });
    await waitFor(() => expect(walletSessionRef.current).not.toBeNull());
    await act(async () => { await walletSessionRef.current.onApprove({ orderId: 'PP-1', payerId: 'P' }); });
    expect(screen.getByRole('alert')).toHaveTextContent(/declined/i);
    expect(h.onSuccess).not.toHaveBeenCalled();
    expect(screen.getByTestId('expanded-pay-button')).not.toBeDisabled();
  });

  it('SAFE-05: an SDK that cannot load produces an honest error, never a fabricated success', async () => {
    api.getClientToken.mockResolvedValue({ ok: false, status: 503, error: 'PayPal service is temporarily unavailable' });
    const h = await renderReady('paypal');
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/temporarily unavailable/i));
    expect(h.onError).toHaveBeenCalledWith(expect.stringMatching(/temporarily unavailable/i));
    expect(h.onSuccess).not.toHaveBeenCalled();
  });

  it('MONEY-04: a stale quote is reported as a changed total', async () => {
    api.createOrder.mockResolvedValue({ ok: false, status: 409, error: 'Your order total has changed.', data: { status: 'stale_quote' } });
    const h = await renderReady('paypal');
    await act(async () => { fireEvent.click(screen.getByTestId('expanded-pay-button')); });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/total has changed/i));
    expect(h.onSuccess).not.toHaveBeenCalled();
  });
});

describe('ExpandedCheckoutPayment — guest card (Card Fields)', () => {
  it('CARD-05: a successful hosted-card submit captures on the server and completes', async () => {
    const h = await renderReady('card');
    expect(screen.getByTestId('card-fields')).toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getByTestId('expanded-pay-button')); });
    await waitFor(() => expect(api.capture).toHaveBeenCalledWith('att-1', { payerId: undefined }));
    expect(h.onSuccess).toHaveBeenCalledWith(expect.objectContaining({ status: 'captured' }));
  });

  it('CARD-06: a cancelled 3DS check re-enables Pay with a message and never captures', async () => {
    cardSessionRef.current.submit = vi.fn().mockResolvedValue({ state: 'canceled' });
    const h = await renderReady('card');
    await act(async () => { fireEvent.click(screen.getByTestId('expanded-pay-button')); });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/cancelled/i));
    expect(api.capture).not.toHaveBeenCalled();
    expect(h.onSuccess).not.toHaveBeenCalled();
    expect(screen.getByTestId('expanded-pay-button')).not.toBeDisabled();
  });

  it('CARD-03: a card failure shows an accessible error and keeps the basket', async () => {
    cardSessionRef.current.submit = vi.fn().mockResolvedValue({ state: 'failed', data: { message: 'Card declined' } });
    const h = await renderReady('card');
    await act(async () => { fireEvent.click(screen.getByTestId('expanded-pay-button')); });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/card declined/i));
    expect(api.capture).not.toHaveBeenCalled();
    expect(h.onSuccess).not.toHaveBeenCalled();
  });

  it('CARD-08: the component never handles raw card fields itself (hosted iframes only)', async () => {
    const { default: source } = await import('../ExpandedCheckoutPayment.jsx?raw');
    expect(source).not.toMatch(/cardNumber|\bpan\b|value=\{.*cvv/i);
    expect(source).toMatch(/createCardFieldsComponent/);
  });
});

describe('ExpandedCheckoutPayment — wallets', () => {
  it('WALLET-01: an unavailable wallet does not render as usable and tells the page', async () => {
    const { prepareGooglePay } = await import('../../../utils/paypalV6');
    prepareGooglePay.mockResolvedValue({ ready: false, reason: 'not_ready' });
    const h = await renderReady('googlepay');
    await waitFor(() => expect(h.onMethodUnavailable).toHaveBeenCalledWith('googlepay'));
    expect(screen.getByTestId('wallet-unavailable')).toHaveTextContent(/not available/i);
  });
});
