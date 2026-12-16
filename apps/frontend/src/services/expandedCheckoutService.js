// Expanded Checkout API client (plan §8). All of these 404 until the backend
// flag PAYPAL_EXPANDED_CHECKOUT_ENABLED is on; the checkout then keeps using
// the existing v5 PayPal button. Same auth/cookie handling as paymentService.
import { API_BASE_URL } from '../utils/apiConfig';

const authHeaders = () => {
  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('authToken');
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
};

const request = async (url, options = {}) => {
  const response = await fetch(`${API_BASE_URL}${url}`, { credentials: 'include', ...options, headers: { ...authHeaders(), ...(options.headers || {}) } });
  let body = null;
  try { body = await response.json(); } catch { body = null; }
  return { status: response.status, ok: response.ok, data: body?.data, error: body?.error || (response.ok ? null : 'Request failed') };
};

export const getCheckoutQuote = ({ shippingAddress, shippingMethodId, billingAddress }) =>
  request('/checkout/quote', { method: 'POST', body: JSON.stringify({ shippingAddress, shippingMethodId, billingAddress }) });

export const getPayPalClientToken = () => request('/paypal/client-token', { method: 'POST', body: JSON.stringify({}) });

export const createExpandedOrder = ({ shippingAddress, shippingMethodId, method, customerEmail, quote }) =>
  request('/paypal/orders', { method: 'POST', body: JSON.stringify({ shippingAddress, shippingMethodId, method, customerEmail, quote }) });

export const captureAttempt = (attemptId, { payerId } = {}) =>
  request(`/paypal/attempts/${encodeURIComponent(attemptId)}/capture`, { method: 'POST', body: JSON.stringify({ payerId }) });

export const getCheckoutStatus = (attemptId) =>
  request(`/checkout/${encodeURIComponent(attemptId)}/status`);

export const EXPANDED_METHODS = ['card', 'applepay', 'googlepay', 'paylater', 'credit'];
export const isExpandedMethod = (method) => Boolean(method && (method.expanded || EXPANDED_METHODS.includes(method.id || method.type)));
