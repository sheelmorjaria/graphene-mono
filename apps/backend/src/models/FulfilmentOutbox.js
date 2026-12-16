import mongoose from 'mongoose';

// Transactional outbox (plan §6, §7): fulfilment effects are enqueued in the
// same transaction as the paid transition and processed afterwards with
// retries. The stable task key makes each effect idempotent.

const fulfilmentOutboxSchema = new mongoose.Schema({
  taskKey: { type: String, required: true, unique: true },
  attemptId: { type: String, required: true, index: true },
  orderKind: { type: String, required: true, enum: ['store', 'flash', 'aegis'] },
  orderId: { type: mongoose.Schema.Types.ObjectId, index: true },
  effectType: { type: String, required: true },
  payload: { type: mongoose.Schema.Types.Mixed },
  state: { type: String, required: true, enum: ['pending', 'done', 'failed'], default: 'pending' },
  attempts: { type: Number, default: 0 },
  lastError: { type: String },
  nextAttemptAt: { type: Date, default: Date.now },
  completedAt: Date
}, { timestamps: true });

fulfilmentOutboxSchema.index({ state: 1, nextAttemptAt: 1 });

export default mongoose.model('FulfilmentOutbox', fulfilmentOutboxSchema);
