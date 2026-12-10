import mongoose from 'mongoose';

function sanitizeNotes(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[<>]/g, '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 500);
}

const subscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    tier: {
      type: String,
      enum: ['free', 'pro', 'enterprise'],
      default: 'free',
      index: true,
    },
    billingStatus: {
      type: String,
      enum: ['unconfigured', 'complimentary', 'active', 'past_due', 'canceled'],
      default: 'unconfigured',
      index: true,
    },
    provider: {
      type: String,
      enum: ['none', 'manual_entitlement', 'stripe', 'razorpay'],
      default: 'none',
    },
    providerCustomerId: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
    },
    providerSubscriptionId: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
    },
    monthlyAiLimit: {
      type: Number,
      default: 50,
      min: 0,
    },
    currentPeriodStart: {
      type: Date,
    },
    currentPeriodEnd: {
      type: Date,
    },
    grantedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    notes: {
      type: String,
      default: '',
      set: sanitizeNotes,
    },
  },
  {
    timestamps: true,
  }
);

subscriptionSchema.index({ tier: 1, billingStatus: 1 });

export const Subscription = mongoose.model('Subscription', subscriptionSchema);
