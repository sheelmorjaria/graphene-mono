import mongoose from 'mongoose';

// Verified webhook inbox (plan §9): an accepted event is stored durably
// before it is acknowledged; event ids and financial resource ids are
// deduplicated independently. Only minimal, redacted evidence is retained.

const webhookInboxSchema = new mongoose.Schema({
  provider: { type: String, required: true, enum: ['paypal'], default: 'paypal' },
  environment: { type: String, required: true, enum: ['sandbox', 'live'] },
  eventId: { type: String, required: true },
  // Required in production by validatePaymentEnvironment; absent only in
  // local/test environments where verification is mocked
  webhookId: { type: String },
  eventType: { type: String, required: true },
  resourceType: { type: String },
  resourceId: { type: String, index: true },
  relatedOrderId: { type: String, index: true },
  relatedCaptureId: { type: String, index: true },
  amountPence: Number,
  currency: String,
  verification: { verified: Boolean, at: Date },
  receivedAt: { type: Date, required: true, default: Date.now },
  processingState: { type: String, required: true, enum: ['accepted', 'processed', 'ignored', 'failed', 'quarantined'], default: 'accepted' },
  attempts: { type: Number, default: 0 },
  lastError: { type: String },
  processedAt: Date
}, { timestamps: true });

webhookInboxSchema.index({ provider: 1, environment: 1, eventId: 1 }, { unique: true });

export default mongoose.model('WebhookInbox', webhookInboxSchema);
