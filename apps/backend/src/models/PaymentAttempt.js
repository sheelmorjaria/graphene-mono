import mongoose from 'mongoose';

// One payment attempt per customer-initiated payment for one immutable quote
// revision (Expanded Checkout plan §6). The attempt is the anchor that every
// operation, capture and webhook is tied to; it never holds card data.
//
// States are defined in services/payments/stateMachine.js.

const itemSnapshotSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  variationId: { type: mongoose.Schema.Types.ObjectId, required: true },
  name: { type: String, required: true },
  sku: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  // Price at quote time; a paid order is never recalculated from today's catalogue
  unitPricePence: { type: Number, required: true, min: 0 }
}, { _id: false });

const paymentAttemptSchema = new mongoose.Schema({
  attemptId: { type: String, required: true, unique: true },
  orderKind: { type: String, required: true, enum: ['store', 'flash', 'aegis'] },
  // Which business record this attempt is for (flash/aegis exist before payment;
  // a store order is created by the paid transition)
  orderRef: {
    flashOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'FlashOrder' },
    aegisOrderId: { type: mongoose.Schema.Types.ObjectId, ref: 'AegisOrder' },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' }
  },
  // Ownership: derived from the authenticated user or the guest cart session.
  ownerKey: { type: String, required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  ownerType: { type: String, required: true, enum: ['user', 'guest'] },
  customerEmail: { type: String, lowercase: true, trim: true },
  quote: {
    quoteId: { type: String, required: true },
    revision: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true, uppercase: true },
    amountPence: { type: Number, required: true, min: 1 },
    breakdownPence: {
      itemTotal: { type: Number, required: true, min: 0 },
      shipping: { type: Number, required: true, min: 0 },
      tax: { type: Number, required: true, min: 0 },
      discount: { type: Number, required: true, min: 0 }
    },
    cartId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cart' },
    shippingMethodId: { type: mongoose.Schema.Types.ObjectId, ref: 'ShippingMethod' },
    shippingMethodName: { type: String },
    shippingAddress: { type: mongoose.Schema.Types.Mixed },
    billingAddress: { type: mongoose.Schema.Types.Mixed },
    items: { type: [itemSnapshotSchema], default: [] },
    expiresAt: { type: Date, required: true }
  },
  provider: { type: String, required: true, default: 'paypal', enum: ['paypal'] },
  environment: { type: String, required: true, enum: ['sandbox', 'live'] },
  // Route the customer chose; provider eligibility only narrows this
  method: { type: String, required: true, enum: ['paypal', 'card', 'applepay', 'googlepay', 'paylater', 'credit'] },
  paypalOrderId: { type: String, index: true, unique: true, sparse: true },
  state: { type: String, required: true, enum: [
    'NEW', 'CREATING', 'AWAITING_CUSTOMER', 'ACTION_REQUIRED', 'APPROVED', 'CAPTURING',
    'COMPLETED', 'PENDING', 'UNKNOWN', 'DECLINED', 'EXPIRED', 'CANCELLED', 'EXCEPTION_HOLD'
  ], default: 'NEW' },
  providerRawStatus: { type: String },
  captureId: { type: String },
  // Fraud assessment taken before any money moved (capture path also has ctx)
  fraud: { riskLevel: String, indicators: [String], deviceFingerprint: String, ipAddress: String },
  exception: { reasons: [String], at: Date, detail: String },
  reconciliation: { lastCheckedAt: Date, checks: { type: Number, default: 0 }, nextRetryAt: Date },
  history: [{ state: String, at: Date, source: String }],
  paidAt: Date
}, { timestamps: true });

paymentAttemptSchema.index({ paypalOrderId: 1, environment: 1 });

export default mongoose.model('PaymentAttempt', paymentAttemptSchema);
