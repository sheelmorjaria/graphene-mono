import emailService from '../services/emailService.js';
import { toPence } from '../utils/money.js';
import { recordVerifiedEvent, recordFlowCapture } from '../services/payments/webhookInbox.js';
import FlashOrder from '../models/FlashOrder.js';
import { getPayPalClient } from './paymentController.js';
import { verifyPayPalWebhookSignature } from '../services/paypalWebhookVerificationService.js';
import logger, { logError, logPaymentEvent } from '../utils/logger.js';

// Supported Pixel models.
// MUST stay in lock-step with the FlashOrder schema enum and the frontend
// SUPPORTED_PIXEL_MODELS (apps/frontend/src/services/flashOrderService.js).
// Pixel 11 series: GrapheneOS is an experimental build for these as of
// Dec 2026 — the flash-service page states this and orders are taken on
// that understanding.
const SUPPORTED_PIXEL_MODELS = [
  'Pixel 6a',
  'Pixel 7', 'Pixel 7 Pro', 'Pixel 7a',
  'Pixel 8', 'Pixel 8 Pro', 'Pixel 8a',
  'Pixel Fold',
  'Pixel 9', 'Pixel 9 Pro XL', 'Pixel 9a',
  'Pixel 10', 'Pixel 10a', 'Pixel 10 Pro', 'Pixel 10 Pro XL', 'Pixel 10 Pro Fold',
  'Pixel 11', 'Pixel 11 Pro', 'Pixel 11 Pro XL', 'Pixel 11 Pro Fold'
];

// Default pricing
const BASE_PRICE = 84.99;
// Return-shipping rates by destination region. UK includes insurance;
// Europe and Rest of World are standard (uninsured) rates.
const SHIPPING_RATES = {
  uk: 20.45,
  europe: 13.95,
  world: 13.95
};
const round2 = (n) => Math.round(n * 100) / 100;

// PO Box address (revealed only after payment). Env-overridable so the
// address can be changed in CapRover without a redeploy; code fallback is
// the live PO Box. Exported — adminFlashOrderController stamps the same
// object when it marks an order Paid.
export const PO_BOX_ADDRESS = {
  recipientName: process.env.FLASH_PO_BOX_RECIPIENT || 'Mr Sheel Morjaria',
  poBoxName: process.env.FLASH_PO_BOX_NAME || 'Security',
  street: process.env.FLASH_PO_BOX_NUMBER || 'PO Box 81688',
  city: process.env.FLASH_PO_BOX_CITY || 'London',
  postalCode: process.env.FLASH_PO_BOX_POSTCODE || 'NW9 1TX',
  country: process.env.FLASH_PO_BOX_COUNTRY || 'United Kingdom',
  instructions: 'Include your order number on the package. Wrap device in bubble wrap and use a sturdy box.'
};

/**
 * Create a new Flash Order
 * POST /api/flash-orders
 */
export const createFlashOrder = async (req, res) => {
  try {
    const { customerEmail, pixelModel, returnAddress, factoryResetConfirmed, serviceConsentConfirmed, shippingRegion } = req.body;

    // Validate required fields
    if (!customerEmail || !pixelModel || !returnAddress) {
      return res.status(400).json({
        success: false,
        error: 'Customer email, pixel model, and return address are required'
      });
    }

    // Validate return address fields
    const requiredAddressFields = ['fullName', 'addressLine1', 'city', 'stateProvince', 'postalCode'];
    const missingAddressFields = requiredAddressFields.filter(field => !returnAddress[field]);
    if (missingAddressFields.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Missing required address fields: ${missingAddressFields.join(', ')}`
      });
    }

    // Validate Pixel model
    if (!SUPPORTED_PIXEL_MODELS.includes(pixelModel)) {
      return res.status(400).json({
        success: false,
        error: `Invalid Pixel model. Only supported Pixel models are accepted. Received: ${pixelModel}`
      });
    }

    // Validate factory reset confirmation
    if (factoryResetConfirmed !== true) {
      return res.status(400).json({
        success: false,
        error: 'You must confirm that the device has been factory reset before ordering'
      });
    }

    if (serviceConsentConfirmed !== true) {
      return res.status(400).json({
        success: false,
        error: 'You must acknowledge that the service begins upon receipt of your device and that you lose the right to cancel once flashing is complete'
      });
    }

    // Resolve return-shipping region (defaults to UK for backward compatibility)
    const region = Object.keys(SHIPPING_RATES).includes(shippingRegion) ? shippingRegion : 'uk';
    const returnShipping = SHIPPING_RATES[region];

    // Create Flash Order
    const order = new FlashOrder({
      customerEmail,
      pixelModel,
      returnAddress: {
        fullName: returnAddress.fullName,
        addressLine1: returnAddress.addressLine1,
        addressLine2: returnAddress.addressLine2 || '',
        city: returnAddress.city,
        stateProvince: returnAddress.stateProvince,
        postalCode: returnAddress.postalCode,
        country: returnAddress.country || 'GB',
        phoneNumber: returnAddress.phoneNumber || ''
      },
      factoryResetConfirmed: true,
      serviceConsentConfirmed: true,
      basePrice: BASE_PRICE,
      returnShipping,
      shippingRegion: region,
      totalPrice: round2(BASE_PRICE + returnShipping)
    });

    await order.save();

    logPaymentEvent('flash_order_created', { orderId: order._id, orderNumber: order.orderNumber, pixelModel });

    // Return order WITHOUT PO Box address
    res.status(201).json({
      success: true,
      data: {
        orderId: order._id,
        orderNumber: order.orderNumber,
        customerEmail: order.customerEmail,
        pixelModel: order.pixelModel,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        basePrice: order.basePrice,
        returnShipping: order.returnShipping,
        shippingRegion: order.shippingRegion,
        totalPrice: order.totalPrice,
        createdAt: order.createdAt
      }
    });

  } catch (error) {
    logError(error, { context: 'flash_order_creation' });

    // Handle Mongoose validation errors
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        error: error.message
      });
    }

    res.status(500).json({
      success: false,
      error: 'Server error occurred while creating flash order'
    });
  }
};

/**
 * Handle PayPal webhook for Flash Orders
 * POST /api/flash-orders/paypal-webhook
 */
export const handleFlashOrderWebhook = async (req, res) => {
  try {
    // Signature verification fails CLOSED (mirrors the main payment webhook).
    const verification = await verifyPayPalWebhookSignature({ headers: req.headers, event: req.body, webhookId: process.env.PAYPAL_FLASH_WEBHOOK_ID });
    if (!verification.verified) {
      logError(new Error(verification.reason), { context: 'flash_webhook_signature_rejected' });
      return res.status(401).json({ error: 'Webhook signature verification failed' });
    }

    const webhookEvent = req.body;
    const eventType = webhookEvent.event_type;

    if (!webhookEvent || typeof webhookEvent.id !== 'string' || !webhookEvent.id || typeof eventType !== 'string' || !webhookEvent.resource || typeof webhookEvent.resource !== 'object') {
      logPaymentEvent('flash_order_webhook_malformed', { eventType });
      return res.status(400).json({ error: 'Malformed webhook event' });
    }
    logPaymentEvent('flash_order_webhook_received', { eventType, eventId: webhookEvent.id });

    // Durable, deduplicated acceptance (plan §9): a redelivery of the same
    // event id is acknowledged without reprocessing; a storage failure is
    // retryable so the event is never lost.
    let recorded;
    try {
      recorded = await recordVerifiedEvent({ environment: process.env.PAYPAL_ENVIRONMENT === 'live' ? 'live' : 'sandbox', webhookId: process.env.PAYPAL_FLASH_WEBHOOK_ID, event: webhookEvent });
    } catch (storageError) {
      logError(storageError, { context: 'flash_order_webhook_inbox_store', eventType });
      return res.status(500).json({ error: 'Webhook could not be stored' });
    }
    if (recorded.duplicate) {
      logPaymentEvent('flash_order_webhook_duplicate_ignored', { eventType, eventId: webhookEvent.id });
      return res.status(200).json({ received: true });
    }

    switch (eventType) {
      case 'PAYMENT.CAPTURE.COMPLETED':
        await handleFlashPaymentCaptureCompleted(webhookEvent);
        break;

      case 'PAYMENT.CAPTURE.DENIED':
        await handleFlashPaymentCaptureDenied(webhookEvent);
        break;

      default:
        logger.warn(`Unhandled Flash Order webhook event: ${eventType}`);
    }

    res.status(200).json({ received: true });

  } catch (error) {
    logError(error, { context: 'flash_order_webhook_processing' });
    res.status(500).json({ error: 'Webhook processing failed' });
  }
};

/**
 * Handle successful payment capture for Flash Order
 */
const handleFlashPaymentCaptureCompleted = async (webhookEvent) => {
  try {
    const resource = webhookEvent.resource;
    const customId = resource.custom_id; // Flash Order ID
    const paypalOrderId = resource.supplementary_data?.related_ids?.order_id;
    const captureId = resource.id;
    const payerEmail = resource.payer?.email_address;
    const amount = resource.amount?.value;

    if (!customId) {
      logger.warn('Flash Order webhook missing custom_id');
      return;
    }

    // PayPal routes webhooks by EVENT TYPE, not by flow — both subscriptions
    // receive every PAYMENT.CAPTURE.COMPLETED of the app, so store-checkout
    // events land here too (their custom_id is a JSON checkout reference
    // {"c":cartId,"s":shippingId}). Anything that isn't a bare 24-hex
    // ObjectId is not one of ours; ignore it quietly instead of letting
    // findById throw a CastError on every store capture.
    if (!/^[0-9a-fA-F]{24}$/.test(customId)) {
      logger.info('Flash Order webhook custom_id is not a flash order reference — ignoring event', { customId });
      return;
    }

    // Find and update the Flash Order
    const order = await FlashOrder.findById(customId);

    // Refund guard: a retried/delayed CAPTURE.COMPLETED must never resurrect
    // a refunded order (it would flip paymentStatus back to Completed and
    // re-stamp the PO Box).
    if (order?.paymentStatus === 'Refunded') {
      logger.warn('Ignoring CAPTURE.COMPLETED for refunded Flash Order', { orderId: order._id });
      return;
    }

    // Retry idempotency: already processed this exact capture — skip
    if (order?.paymentStatus === 'Completed' && order.paymentDetails?.paypalTransactionId === captureId) {
      logger.info('Flash Order capture already processed — skipping webhook replay', { orderId: order._id });
      return;
    }
    if (!order) {
      logger.warn(`Flash Order not found for webhook: ${customId}`);
      return;
    }

    // The real money is recorded on the capture ledger and must match the
    // order's total before anything is marked paid (plan §7, HOOK-07).
    const check = await recordFlowCapture({
      environment: process.env.PAYPAL_ENVIRONMENT === 'live' ? 'live' : 'sandbox',
      orderKind: 'flash',
      orderId: order._id,
      paypalOrderId,
      capture: { id: captureId, status: resource.status, amount: resource.amount, create_time: resource.create_time },
      expectedPence: toPence(order.totalPrice)
    });
    if (!check.ok) {
      logger.error('Flash Order capture failed validation — payment recorded, order NOT marked paid', { orderId: String(order._id), captureId, reasons: check.reasons, amountPence: check.amountPence });
      return;
    }

    // Update order status and populate PO Box
    order.paymentStatus = 'Completed';
    order.orderStatus = 'Paid';
    // Confirmation email — the refund/replay guards above mean we only reach
    // here for orders the capture endpoint did NOT already complete (its
    // early-return skips already-Completed orders), so no double-send.
    try {
      await emailService.sendFlashOrderConfirmationEmail(order);
    } catch (emailError) {
      logError(emailError, { context: 'flash_webhook_confirmation_email', orderId: order._id });
    }
    order.poBoxAddress = PO_BOX_ADDRESS;
    order.paymentDetails = {
      paypalOrderId: paypalOrderId,
      paypalTransactionId: captureId,
      paypalPayerEmail: payerEmail
    };

    // Add status history entry
    order.statusHistory.push({
      status: 'Paid',
      timestamp: new Date(),
      note: 'Payment received via PayPal'
    });

    await order.save();

    logPaymentEvent('flash_order_payment_completed', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      paypalOrderId,
      amount
    });

  } catch (error) {
    logError(error, { context: 'flash_payment_capture_completed_handler' });
  }
};

/**
 * Handle denied payment capture for Flash Order
 * Note: We don't update the order status - customer can try payment again
 */
const handleFlashPaymentCaptureDenied = async (webhookEvent) => {
  try {
    const resource = webhookEvent.resource;
    const customId = resource.custom_id;

    if (!customId) {
      return;
    }

    // Same event-type routing as the completed handler: ignore foreign
    // custom_ids (store checkout JSON refs) instead of throwing CastError
    if (!/^[0-9a-fA-F]{24}$/.test(customId)) {
      return;
    }

    const order = await FlashOrder.findById(customId);
    if (!order) {
      return;
    }

    // Log the denied payment but don't update order status
    // Customer can try payment again, so order remains in 'Unpaid' state
    logPaymentEvent('flash_order_payment_denied', { orderId: order._id });

  } catch (error) {
    logError(error, { context: 'flash_payment_capture_denied_handler' });
  }
};

/**
 * Get Flash Order shipping instructions (includes PO Box address)
 * GET /api/flash-orders/:id/instructions
 */
export const getFlashOrderInstructions = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ObjectId format
    if (!id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid order ID format'
      });
    }

    const order = await FlashOrder.findById(id);
    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Flash Order not found'
      });
    }

    // Security: Only reveal PO Box if payment is completed
    if (order.paymentStatus !== 'Completed') {
      return res.status(403).json({
        success: false,
        error: 'You must complete payment before accessing shipping instructions'
      });
    }

    // Return instructions with PO Box address
    res.json({
      success: true,
      data: {
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        poBoxAddress: order.poBoxAddress,
        instructions: order.poBoxAddress?.instructions || 'Include your order number on the package.',
        returnAddress: order.returnAddress,
        createdAt: order.createdAt
      }
    });

  } catch (error) {
    logError(error, { context: 'flash_order_instructions' });
    res.status(500).json({
      success: false,
      error: 'Server error occurred while fetching instructions'
    });
  }
};


/**
 * GET /api/flash-orders/:id/summary
 * Lightweight public summary (by unguessable order id, same auth level as the
 * rest of this flow) for the payment step — never includes PO Box details.
 */
export const getFlashOrderSummary = async (req, res) => {
  try {
    const order = await FlashOrder.findById(req.params.id)
      .select('orderNumber pixelModel shippingRegion basePrice returnShipping totalPrice paymentStatus orderStatus createdAt');

    if (!order) {
      return res.status(404).json({ success: false, error: 'Flash order not found' });
    }

    res.json({ success: true, data: order });
  } catch (error) {
    logError(error, { context: 'flash_order_summary' });
    res.status(500).json({ success: false, error: 'Server error occurred while fetching flash order' });
  }
};

/**
 * POST /api/flash-orders/:id/paypal/create-order
 * Server-side PayPal order for the flash service total (mirrors the checkout
 * flow — the client never handles amounts).
 */
export const createFlashOrderPayPalOrder = async (req, res) => {
  try {
    const order = await FlashOrder.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Flash order not found' });
    }
    if (order.paymentStatus === 'Completed') {
      return res.status(400).json({ success: false, error: 'This order is already paid' });
    }

    const paypalClient = getPayPalClient();
    if (!paypalClient) {
      return res.status(500).json({ success: false, error: 'PayPal payment processing is not available' });
    }

    const frontendUrl = process.env.FRONTEND_URL || 'https://graphene-security.com';
    const orderRequest = {
      intent: 'CAPTURE',
      purchaseUnits: [{
        customId: String(order._id),
        description: `GrapheneOS Flashing Service - ${order.orderNumber}`,
        amount: {
          currencyCode: 'GBP',
          value: order.totalPrice.toFixed(2)
        }
      }],
      applicationContext: {
        brandName: 'Graphene Security',
        userAction: 'PAY_NOW',
        returnUrl: `${frontendUrl}/flash-order/success?orderId=${order._id}`,
        cancelUrl: `${frontendUrl}/flash-service`
      }
    };

    let paypalOrder;
    try {
      paypalOrder = await paypalClient.ordersController.createOrder({ body: orderRequest });
    } catch (paypalError) {
      logError(paypalError, { context: 'flash_paypal_create_error', orderRequest });
      return res.status(503).json({
        success: false,
        error: 'PayPal service is temporarily unavailable. Please try again later or use an alternative payment method.'
      });
    }

    order.paymentDetails.paypalOrderId = paypalOrder.result.id;
    order.paymentStatus = 'Pending';
    order.statusHistory.push({ status: 'Pending', note: 'PayPal order created' });
    await order.save();

    logPaymentEvent('flash_paypal_order_created', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      paypalOrderId: paypalOrder.result.id,
      amount: order.totalPrice
    });

    res.json({ success: true, data: { paypalOrderId: paypalOrder.result.id } });
  } catch (error) {
    logError(error, { context: 'flash_paypal_create' });
    res.status(500).json({ success: false, error: 'Server error occurred while creating PayPal order' });
  }
};

/**
 * POST /api/flash-orders/:id/paypal/capture
 * Captures the approved PayPal order and unlocks the shipping instructions.
 * Idempotent: re-capturing a paid order returns already_paid.
 */
export const captureFlashOrderPayPalOrder = async (req, res) => {
  try {
    const { paypalOrderId, payerId } = req.body;
    if (!paypalOrderId) {
      return res.status(400).json({ success: false, error: 'PayPal order ID is required' });
    }

    const order = await FlashOrder.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Flash order not found' });
    }

    if (order.paymentStatus === 'Completed') {
      return res.json({ success: true, data: { status: 'already_paid', orderNumber: order.orderNumber } });
    }

    if (order.paymentDetails.paypalOrderId !== paypalOrderId) {
      return res.status(400).json({
        success: false,
        error: 'PayPal order does not match this flash order. Please restart the payment.'
      });
    }

    const paypalClient = getPayPalClient();
    if (!paypalClient) {
      return res.status(500).json({ success: false, error: 'PayPal payment processing is not available' });
    }

    let captureResponse;
    try {
      captureResponse = await paypalClient.ordersController.captureOrder({ id: paypalOrderId });
    } catch (paypalError) {
      logError(paypalError, { context: 'flash_paypal_capture_error', paypalOrderId });
      return res.status(503).json({
        success: false,
        error: 'PayPal service is temporarily unavailable. Please try again later or use an alternative payment method.'
      });
    }

    if (captureResponse.result.status !== 'COMPLETED') {
      return res.status(400).json({ success: false, error: 'PayPal payment capture failed' });
    }

    const capture = captureResponse.result.purchaseUnits?.[0]?.payments?.captures?.[0];
    order.paymentStatus = 'Completed';
    order.orderStatus = 'Paid';
    order.paymentDetails.paypalPaymentId = capture?.id || captureResponse.result.id;
    order.paymentDetails.paypalTransactionId = capture?.id || captureResponse.result.id;
    if (payerId) order.paymentDetails.paypalPayerId = payerId;
    order.paymentDetails.paypalPayerEmail = captureResponse.result.payer?.emailAddress;
    // Stamp the PO Box at capture — the webhook does this too, but a capture
    // arriving before its webhook left poBoxAddress null and crashed the
    // success page (prod: reading 'recipientName' of undefined).
    if (!order.poBoxAddress) {
      order.poBoxAddress = PO_BOX_ADDRESS;
    }
    order.statusHistory.push({ status: 'Paid', note: 'PayPal payment captured' });
    await order.save();

    // Confirmation email — fire-and-forget, never fails the capture
    try {
      await emailService.sendFlashOrderConfirmationEmail(order);
    } catch (emailError) {
      logError(emailError, { context: 'flash_capture_confirmation_email', orderId: order._id });
    }

    logPaymentEvent('flash_payment_completed', {
      orderId: order._id,
      orderNumber: order.orderNumber,
      paypalOrderId,
      amount: order.totalPrice
    });

    res.json({ success: true, data: { status: 'captured', orderNumber: order.orderNumber } });
  } catch (error) {
    logError(error, { context: 'flash_paypal_capture' });
    res.status(500).json({ success: false, error: 'Server error occurred while capturing PayPal payment' });
  }
};
