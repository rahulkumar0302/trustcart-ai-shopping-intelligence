import mongoose from 'mongoose';

const aiQuotaUsageSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    periodKey: {
      type: String,
      required: true,
      trim: true,
    },
    consumed: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

aiQuotaUsageSchema.index({ user: 1, periodKey: 1 }, { unique: true });

export const AiQuotaUsage = mongoose.model('AiQuotaUsage', aiQuotaUsageSchema);
