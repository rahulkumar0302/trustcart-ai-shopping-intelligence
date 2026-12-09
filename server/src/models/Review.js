import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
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
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2500,
    },
    verifiedPurchase: {
      type: Boolean,
      default: false,
    },
    helpfulCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    moderationStatus: {
      type: String,
      enum: ['approved', 'flagged', 'hidden'],
      default: 'approved',
      index: true,
    },
    suspiciousScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    suspiciousReasons: {
      type: [String],
      default: [],
    },
    flaggedByUser: {
      type: Boolean,
      default: false,
    },
    flagReason: {
      type: String,
      default: '',
    },
    dataSource: {
      type: String,
      enum: ['sample', 'user'],
      default: 'user',
    },
  },
  {
    timestamps: true,
  }
);

reviewSchema.index({ product: 1, moderationStatus: 1, createdAt: -1 });
reviewSchema.index({ suspiciousScore: -1 });

export const Review = mongoose.model('Review', reviewSchema);
