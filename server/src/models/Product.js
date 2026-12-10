import mongoose from 'mongoose';

const sellerOfferSchema = new mongoose.Schema(
  {
    sellerName: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    shipping: { type: String, default: 'Free shipping' },
    inStock: { type: Boolean, default: true },
    sellerRating: { type: Number, min: 0, max: 5, default: 4.5 },
    url: { type: String, default: '' },
    dataSource: {
      type: String,
      enum: ['sample', 'live', 'verified_partner'],
      default: 'sample',
    },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const pricePointSchema = new mongoose.Schema(
  {
    price: { type: Number, required: true, min: 0 },
    date: { type: Date, required: true },
    seller: { type: String, default: 'TrustCart Catalog' },
    dataSource: {
      type: String,
      enum: ['sample', 'live', 'verified_partner'],
      default: 'sample',
    },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    brand: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    categoryName: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: 4000,
    },
    currentPrice: {
      type: Number,
      required: true,
      min: 0,
      index: true,
    },
    originalPrice: {
      type: Number,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
      trim: true,
      uppercase: true,
      index: true,
    },
    originalCurrency: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    originalCurrentPrice: {
      type: Number,
      min: 0,
    },
    originalCompareAtPrice: {
      type: Number,
      min: 0,
    },
    exchangeRateUsed: {
      type: Number,
      min: 0,
    },
    currencyConvertedAt: {
      type: Date,
    },
    lowestRecordedPrice: {
      type: Number,
      min: 0,
    },
    highestRecordedPrice: {
      type: Number,
      min: 0,
    },
    images: {
      type: [String],
      default: [],
    },
    specifications: {
      type: Map,
      of: String,
      default: {},
    },
    tags: {
      type: [String],
      default: [],
      index: true,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
      index: true,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    sellers: {
      type: [sellerOfferSchema],
      default: [],
    },
    priceHistory: {
      type: [pricePointSchema],
      default: [],
    },
    dataSource: {
      type: String,
      enum: ['sample', 'live', 'admin_curated'],
      default: 'sample',
      index: true,
    },
    asin: {
      type: String,
      trim: true,
      uppercase: true,
      index: true,
    },
    affiliateUrl: {
      type: String,
      trim: true,
      default: '',
    },
    availabilityStatus: {
      type: String,
      trim: true,
      default: 'In Stock',
      index: true,
    },
    lastLiveSyncAt: {
      type: Date,
    },
    externalProvider: {
      type: String,
      enum: ['none', 'amazon_in'],
      default: 'none',
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

productSchema.index({ name: 'text', description: 'text', brand: 'text', tags: 'text' });
productSchema.index({ category: 1, currentPrice: 1, averageRating: -1 });
productSchema.index({ createdAt: -1 });
productSchema.index(
  { externalProvider: 1, asin: 1 },
  {
    unique: true,
    partialFilterExpression: { asin: { $exists: true, $type: 'string' } },
  }
);

productSchema.pre('save', function syncPriceStats(next) {
  if (this.priceHistory && this.priceHistory.length > 0) {
    const prices = this.priceHistory.map((p) => p.price);
    prices.push(this.currentPrice);
    this.lowestRecordedPrice = Math.min(...prices);
    this.highestRecordedPrice = Math.max(...prices);
  } else {
    this.lowestRecordedPrice = this.lowestRecordedPrice ?? this.currentPrice;
    this.highestRecordedPrice = Math.max(
      this.highestRecordedPrice ?? this.currentPrice,
      this.originalPrice ?? this.currentPrice,
      this.currentPrice
    );
  }
  next();
});

export const Product = mongoose.model('Product', productSchema);
