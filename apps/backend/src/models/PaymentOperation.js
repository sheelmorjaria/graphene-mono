import mongoose from 'mongoose';

// Durable operation journal (plan §6 "Concurrency and idempotency"):
// the intent to call the provider is persisted BEFORE the call, with the
// request key sent as PayPal-Request-Id, so a retry or a crash after the
// request was submitted can be reconciled instead of repeated.

const paymentOperationSchema = new mongoose.Schema({
  operationId: { type: String, required: true, unique: true },
  attemptId: { type: String, required: true, index: true, ref: 'PaymentAttempt' },
  intent: { type: String, required: true, enum: ['create_order', 'capture', 'refund'] },
  // Sent to PayPal as PayPal-Request-Id; unique locally
  requestKey: { type: String, required: true, unique: true },
  // Hash of the semantic request; a retry must present the identical request
  payloadFingerprint: { type: String, required: true },
  state: { type: String, required: true, enum: ['reserved', 'sent', 'succeeded', 'failed', 'unknown'], default: 'reserved' },
  providerOperationId: { type: String },
  result: { status: String, amountPence: Number, currency: String },
  error: { type: String },
  attempts: { type: Number, default: 0 },
  sentAt: Date,
  completedAt: Date
}, { timestamps: true });

export default mongoose.model('PaymentOperation', paymentOperationSchema);
