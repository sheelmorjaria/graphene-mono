import mongoose from 'mongoose';

// Capture ledger (plan §6): one row per real provider capture, unique per
// environment. It is the gate for the paid transition — a second delivery of
// the same capture (webhook after response, retry, race) cannot pass it.

const captureLedgerSchema = new mongoose.Schema({
  environment: { type: String, required: true, enum: ['sandbox', 'live'] },
  captureId: { type: String, required: true },
  attemptId: { type: String, required: true, index: true },
  orderKind: { type: String, required: true, enum: ['store', 'flash', 'aegis'] },
  orderId: { type: mongoose.Schema.Types.ObjectId },
  paypalOrderId: { type: String, required: true, index: true },
  amountPence: { type: Number, required: true, min: 1 },
  currency: { type: String, required: true, uppercase: true },
  payee: { type: String },
  capturedAt: Date,
  status: { type: String, required: true, enum: ['completed', 'pending', 'refunded', 'partially_refunded'], default: 'completed' },
  refundedPence: { type: Number, default: 0 },
  source: { type: String, required: true, enum: ['capture_response', 'webhook', 'reconciliation'] },
  reconciliationState: { type: String, required: true, enum: ['matched', 'mismatch_hold', 'duplicate_capture_hold', 'unmatched'], default: 'matched' },
  mismatchReasons: [String],
  // Gate bookkeeping: who created the row (atomic upsert) and whether the
  // paid transition has been committed for it
  insertionToken: { type: String, select: false },
  transitionApplied: { type: Boolean, default: false, required: true }
}, { timestamps: true });

captureLedgerSchema.index({ environment: 1, captureId: 1 }, { unique: true });

export default mongoose.model('CaptureLedger', captureLedgerSchema);
