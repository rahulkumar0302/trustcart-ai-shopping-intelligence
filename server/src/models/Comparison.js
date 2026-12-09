import mongoose from 'mongoose';

const comparisonSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    products: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true,
      },
    ],
    priorities: {
      type: [String],
      default: ['value', 'rating', 'price'],
    },
    aiReport: {
      executiveSummary: { type: String, required: true },
      winnerProductId: { type: String, default: '' },
      winnerName: { type: String, default: '' },
      personalizedReasoning: { type: String, default: '' },
      categoryWinners: {
        type: [
          {
            category: String,
            productName: String,
            reason: String,
          },
        ],
        default: [],
      },
      productBreakdown: {
        type: [
          {
            productId: String,
            name: String,
            pros: [String],
            cons: [String],
            bestFor: String,
          },
        ],
        default: [],
      },
      tradeoffs: { type: [String], default: [] },
    },
    providerMode: {
      type: String,
      enum: ['gemini', 'heuristic_fallback'],
      default: 'gemini',
    },
    modelUsed: {
      type: String,
      default: 'gemini-3.5-flash-lite',
    },
  },
  {
    timestamps: true,
  }
);

comparisonSchema.index({ user: 1, createdAt: -1 });

export const Comparison = mongoose.model('Comparison', comparisonSchema);
