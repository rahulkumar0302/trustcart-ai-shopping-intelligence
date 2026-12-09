import mongoose from 'mongoose';

const reviewAnalysisSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    cacheKey: {
      type: String,
      required: true,
      index: true,
    },
    summary: {
      type: String,
      required: true,
    },
    sentiment: {
      label: {
        type: String,
        enum: ['positive', 'mixed', 'negative'],
        required: true,
      },
      score: { type: Number, min: 0, max: 100, required: true },
      positivePct: { type: Number, min: 0, max: 100, required: true },
      neutralPct: { type: Number, min: 0, max: 100, required: true },
      negativePct: { type: Number, min: 0, max: 100, required: true },
    },
    pros: {
      type: [String],
      default: [],
    },
    cons: {
      type: [String],
      default: [],
    },
    commonComplaints: {
      type: [
        {
          topic: String,
          frequency: { type: String, enum: ['low', 'medium', 'high'] },
          detail: String,
        },
      ],
      default: [],
    },
    suspiciousPatterns: {
      riskLevel: {
        type: String,
        enum: ['low', 'moderate', 'elevated'],
        default: 'low',
      },
      disclaimer: {
        type: String,
        default:
          'Automated pattern indicators highlight statistical or linguistic anomalies only and do not prove that any review is definitively fake.',
      },
      indicators: { type: [String], default: [] },
      flaggedReviewCount: { type: Number, default: 0 },
    },
    buyingVerdict: {
      verdict: {
        type: String,
        enum: ['Strong Buy', 'Recommended', 'Consider Alternatives', 'Caution Advised'],
        required: true,
      },
      confidence: { type: Number, min: 0, max: 100, default: 75 },
      summary: { type: String, required: true },
      idealFor: { type: [String], default: [] },
      avoidIf: { type: [String], default: [] },
    },
    reviewCountAnalyzed: {
      type: Number,
      default: 0,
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
    latencyMs: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

reviewAnalysisSchema.index({ product: 1, createdAt: -1 });
reviewAnalysisSchema.index({ user: 1, createdAt: -1 });

export const ReviewAnalysis = mongoose.model('ReviewAnalysis', reviewAnalysisSchema);
