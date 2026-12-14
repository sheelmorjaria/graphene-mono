const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

/**
 * Create a new Flash Order
 * @param {Object} orderData - The flash order data
 * @param {string} orderData.customerEmail - Customer email
 * @param {string} orderData.pixelModel - Pixel model (e.g., 'Pixel 8 Pro')
 * @param {Object} orderData.returnAddress - Return address
 * @param {boolean} orderData.factoryResetConfirmed - Factory reset confirmation
 * @returns {Promise<Object>} The created order
 */
export const createFlashOrder = async (orderData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/flash-orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(orderData)
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to create flash order');
    }

    return data.data;
  } catch (error) {
    console.error('Error creating flash order:', error);
    throw error;
  }
};

/**
 * Get shipping instructions for a Flash Order (includes PO Box address)
 * Only available after payment is completed
 * @param {string} orderId - The Flash Order ID
 * @returns {Promise<Object>} The order instructions
 */
export const getFlashOrderInstructions = async (orderId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/flash-orders/${orderId}/instructions`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include'
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to fetch instructions');
    }

    return data.data;
  } catch (error) {
    console.error('Error fetching flash order instructions:', error);
    throw error;
  }
};

/**
 * Supported Pixel models.
 *
 * MUST stay in lock-step with the backend allow-lists in
 * apps/backend/src/controllers/flashOrderController.js and the FlashOrder
 * schema enum: a model missing here cannot be ordered, and a model listed
 * here but not there is rejected at checkout AFTER the customer has filled
 * in the form.
 *
 * Pixel 11 series: GrapheneOS is an experimental build for these as of
 * Dec 2026 (stable has no timeline) — the flash-service page says so.
 */
export const SUPPORTED_PIXEL_MODELS = [
  { value: 'Pixel 6a', label: 'Pixel 6a' },
  { value: 'Pixel 7', label: 'Pixel 7' },
  { value: 'Pixel 7 Pro', label: 'Pixel 7 Pro' },
  { value: 'Pixel 7a', label: 'Pixel 7a' },
  { value: 'Pixel 8', label: 'Pixel 8' },
  { value: 'Pixel 8 Pro', label: 'Pixel 8 Pro' },
  { value: 'Pixel 8a', label: 'Pixel 8a' },
  { value: 'Pixel Fold', label: 'Pixel Fold' },
  { value: 'Pixel 9', label: 'Pixel 9' },
  { value: 'Pixel 9 Pro XL', label: 'Pixel 9 Pro XL' },
  { value: 'Pixel 9a', label: 'Pixel 9a' },
  { value: 'Pixel 10', label: 'Pixel 10' },
  { value: 'Pixel 10a', label: 'Pixel 10a' },
  { value: 'Pixel 10 Pro', label: 'Pixel 10 Pro' },
  { value: 'Pixel 10 Pro XL', label: 'Pixel 10 Pro XL' },
  { value: 'Pixel 10 Pro Fold', label: 'Pixel 10 Pro Fold' },
  { value: 'Pixel 11', label: 'Pixel 11 (experimental build)' },
  { value: 'Pixel 11 Pro', label: 'Pixel 11 Pro (experimental build)' },
  { value: 'Pixel 11 Pro XL', label: 'Pixel 11 Pro XL (experimental build)' },
  { value: 'Pixel 11 Pro Fold', label: 'Pixel 11 Pro Fold (experimental build)' }
];

/**
 * Flash Order pricing
 *
 * Return shipping is chosen by destination region. UK includes insurance;
 * Europe and Rest of World are standard (uninsured) rates. The backend is the
 * source of truth for the charged amount — these are for display only.
 */
export const FLASH_ORDER_PRICING = {
  basePrice: 84.99,
  shippingOptions: [
    { region: 'uk', label: 'UK (insured)', price: 20.45 },
    { region: 'europe', label: 'Europe', price: 13.95 },
    { region: 'world', label: 'Rest of World', price: 13.95 }
  ]
};

/**
 * Resolve the return-shipping option for a region (defaults to UK).
 */
export const getShippingOption = (region = 'uk') =>
  FLASH_ORDER_PRICING.shippingOptions.find((o) => o.region === region) ||
  FLASH_ORDER_PRICING.shippingOptions[0];

/**
 * Total price for a region: flashing + return shipping (2-decimal rounded).
 */
export const getFlashOrderTotal = (region = 'uk') =>
  Math.round((FLASH_ORDER_PRICING.basePrice + getShippingOption(region).price) * 100) / 100;

/**
 * Format currency for Flash Orders
 */
export const formatFlashOrderCurrency = (amount) => {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
};

/**
 * Get a public summary of a Flash Order (for the payment step)
 * @param {string} orderId - The Flash Order ID
 * @returns {Promise<Object>} { orderNumber, totalPrice, paymentStatus, ... }
 */
export const getFlashOrderSummary = async (orderId) => {
  const response = await fetch(`${API_BASE_URL}/flash-orders/${orderId}/summary`, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include'
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Failed to fetch flash order summary');
  }
  return data.data;
};

/**
 * Create a server-side PayPal order for a flash order
 * @param {string} orderId - The Flash Order ID
 * @returns {Promise<Object>} { paypalOrderId }
 */
export const createFlashOrderPayPalPayment = async (orderId) => {
  const response = await fetch(`${API_BASE_URL}/flash-orders/${orderId}/paypal/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include'
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Failed to create PayPal order');
  }
  return data.data;
};

/**
 * Capture the approved PayPal payment for a flash order
 * @param {string} orderId - The Flash Order ID
 * @param {Object} params - { paypalOrderId, payerId }
 */
export const captureFlashOrderPayPalPayment = async (orderId, { paypalOrderId, payerId }) => {
  const response = await fetch(`${API_BASE_URL}/flash-orders/${orderId}/paypal/capture`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ paypalOrderId, payerId })
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Failed to capture PayPal payment');
  }
  return data.data;
};
