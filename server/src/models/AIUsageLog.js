import mongoose from 'mongoose';

const aiUsageLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    feature: {
      type: String,
      enum: ['review_analyzer', 'comparison', 'assistant'],
      required: true,
      index: true,
    },
    model: {
      type: String,
      default: 'gemini-3.5-flash-lite',
    },
    status: {
      type: String,
      enum: ['success', 'cached', 'fallback', 'timeout', 'quota_exceeded', 'error'],
      required: true,
      index: true,
    },
    latencyMs: {
      type: Number,
      default: 0,
    },
    errorMessage: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

aiUsageLogSchema.index({ createdAt: -1 });

export const AIUsageLog = mongoose.model('AIUsageLog', aiUsageLogSchema);
