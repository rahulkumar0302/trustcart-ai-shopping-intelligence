import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    recommendedProducts: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        name: String,
        brand: String,
        price: Number,
        currency: { type: String, default: 'INR' },
        rating: Number,
        reason: String,
      },
    ],
    alternatives: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        name: String,
        price: Number,
        currency: { type: String, default: 'INR' },
        tradeoff: String,
      },
    ],
    providerMode: {
      type: String,
      enum: ['gemini', 'heuristic_fallback'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const chatSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      default: 'New Shopping Consultation',
      maxlength: 120,
    },
    budgetMax: {
      type: Number,
      min: 0,
    },
    preferredCategory: {
      type: String,
      default: '',
    },
    messages: {
      type: [chatMessageSchema],
      default: [],
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

chatSessionSchema.index({ user: 1, lastActivityAt: -1 });

export const ChatSession = mongoose.model('ChatSession', chatSessionSchema);
