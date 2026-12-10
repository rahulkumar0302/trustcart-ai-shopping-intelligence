import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { Review } from '../models/Review.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { escapeRegex } from '../utils/sanitize.js';
import { evaluatePriceAlertsForProduct } from '../services/priceAlertService.js';
import { logAuditEvent } from '../services/auditService.js';

function slugify(text) {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') +
    '-' +
    Math.random().toString(36).slice(2, 6)
  );
}

export async function recomputeProductRating(productId) {
  const stats = await Review.aggregate([
    { $match: { product: productId, moderationStatus: { $ne: 'hidden' } } },
    {
      $group: {
        _id: '$product',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const avgRating = stats[0]?.avgRating ? Number(stats[0].avgRating.toFixed(2)) : 0;
  const count = stats[0]?.count || 0;

  await Product.findByIdAndUpdate(productId, {
    averageRating: avgRating,
    reviewCount: count,
  });
}

export const listProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    brand,
    minPrice,
    maxPrice,
    minRating,
    availability,
    dataSource,
    sort,
    page,
    limit,
  } = req.query;

  const filter = { isActive: true };

  if (search) {
    const safeSearch = escapeRegex(search);
    filter.$or = [
      { name: { $regex: safeSearch, $options: 'i' } },
      { brand: { $regex: safeSearch, $options: 'i' } },
      { description: { $regex: safeSearch, $options: 'i' } },
      { tags: { $regex: safeSearch, $options: 'i' } },
    ];
  }

  if (category) {
    if (/^[0-9a-fA-F]{24}$/.test(category)) {
      filter.category = category;
    } else {
      const catDoc = await Category.findOne({ slug: category.toLowerCase() });
      if (catDoc) {
        filter.category = catDoc._id;
      } else {
        filter.categoryName = { $regex: `^${escapeRegex(category)}$`, $options: 'i' };
      }
    }
  }

  if (brand) {
    filter.brand = { $regex: `^${escapeRegex(brand)}$`, $options: 'i' };
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.currentPrice = {};
    if (minPrice !== undefined) filter.currentPrice.$gte = minPrice;
    if (maxPrice !== undefined) filter.currentPrice.$lte = maxPrice;
  }

  if (minRating !== undefined) {
    filter.averageRating = { $gte: minRating };
  }

  if (availability) {
    filter.availabilityStatus = { $regex: `^${escapeRegex(availability)}$`, $options: 'i' };
  }

  if (dataSource) {
    filter.dataSource = dataSource;
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { currentPrice: 1 },
    price_desc: { currentPrice: -1 },
    rating_desc: { averageRating: -1, reviewCount: -1 },
    popular: { reviewCount: -1, averageRating: -1 },
  };

  const skip = (page - 1) * limit;

  const [items, total, brandsAgg, categories] = await Promise.all([
    Product.find(filter).sort(sortMap[sort]).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
    Product.distinct('brand', { isActive: true }),
    Category.find({ isActive: true }).sort({ name: 1 }).lean(),
  ]);

  res.json({
    success: true,
    data: {
      products: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      facets: {
        brands: brandsAgg.sort(),
        categories,
      },
    },
  });
});

export const getProductMetadata = asyncHandler(async (_req, res) => {
  const [categories, brands] = await Promise.all([
    Category.find({ isActive: true }).sort({ name: 1 }).lean(),
    Product.distinct('brand', { isActive: true }),
  ]);
  res.json({
    success: true,
    data: {
      categories,
      brands: brands.sort(),
    },
  });
});

export const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).populate('category', 'name slug icon');
  if (!product || (!product.isActive && !['admin', 'super_admin'].includes(req.user?.role))) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }

  const [reviews, similarProducts] = await Promise.all([
    Review.find({ product: product._id, moderationStatus: { $ne: 'hidden' } })
      .sort({ helpfulCount: -1, createdAt: -1 })
      .limit(50)
      .lean(),
    Product.find({
      _id: { $ne: product._id },
      isActive: true,
      $or: [{ category: product.category?._id || product.category }, { brand: product.brand }],
    })
      .sort({ averageRating: -1 })
      .limit(4)
      .lean(),
  ]);

  res.json({
    success: true,
    data: {
      product,
      reviews,
      similarProducts,
    },
  });
});

export const getProductPriceIntelligence = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).lean();
  if (!product) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }

  const history = product.priceHistory || [];
  const allPrices = [...history.map((h) => h.price), product.currentPrice];
  const lowestPrice = Math.min(...allPrices);
  const highestPrice = Math.max(...allPrices);
  const avgPrice = Number(
    (allPrices.reduce((sum, p) => sum + p, 0) / allPrices.length).toFixed(2)
  );

  const sellers = [...(product.sellers || [])].sort((a, b) => a.price - b.price);
  const bestSeller = sellers[0] || null;

  let pricePosition = 'Fair';
  if (product.currentPrice <= lowestPrice * 1.03) {
    pricePosition = 'Near All-Time Low';
  } else if (product.currentPrice < avgPrice) {
    pricePosition = 'Below Average';
  } else if (product.currentPrice > avgPrice * 1.05) {
    pricePosition = 'Above Average';
  }

  res.json({
    success: true,
    data: {
      productId: product._id,
      name: product.name,
      currency: product.currency,
      currentPrice: product.currentPrice,
      originalPrice: product.originalPrice,
      lowestRecordedPrice: lowestPrice,
      highestRecordedPrice: highestPrice,
      averagePrice: avgPrice,
      pricePosition,
      originalCurrency: product.originalCurrency || '',
      originalCurrentPrice: product.originalCurrentPrice ?? null,
      exchangeRateUsed: product.exchangeRateUsed ?? null,
      currencyConvertedAt: product.currencyConvertedAt || null,
      dataSource: product.dataSource,
      dataDisclaimer:
        product.dataSource === 'sample'
          ? 'Sample catalog pricing & simulated historical series for demonstration. Live retailer feeds require authorized provider credentials.'
          : 'Admin-curated or authorized provider pricing.',
      priceHistory: history,
      sellers,
      bestSeller,
    },
  });
});

export const createProduct = asyncHandler(async (req, res) => {
  const { categoryId, sellers, specifications, ...rest } = req.body;
  const category = await Category.findById(categoryId);
  if (!category) {
    throw new AppError('Selected category does not exist', 404, 'CATEGORY_NOT_FOUND');
  }

  const product = await Product.create({
    ...rest,
    slug: slugify(rest.name),
    category: category._id,
    categoryName: category.name,
    specifications: specifications || {},
    sellers:
      sellers && sellers.length > 0
        ? sellers
        : [
            {
              sellerName: 'TrustCart Catalog',
              price: rest.currentPrice,
              shipping: 'Standard shipping',
              inStock: true,
              sellerRating: 4.5,
              dataSource: rest.dataSource === 'live' ? 'live' : 'sample',
            },
          ],
    priceHistory: [
      {
        price: rest.currentPrice,
        date: new Date(),
        seller: 'Initial Listing',
        dataSource: rest.dataSource === 'live' ? 'live' : 'sample',
      },
    ],
    createdBy: req.user._id,
  });

  await logAuditEvent({
    req,
    actor: req.user,
    action: 'PRODUCT_CREATED',
    targetType: 'Product',
    targetId: product._id.toString(),
    summary: `Created product "${product.name}"`,
    metadata: { brand: product.brand, currentPrice: product.currentPrice, categoryName: product.categoryName },
  });

  res.status(201).json({
    success: true,
    data: { product },
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }

  const previousPrice = product.currentPrice;
  const { categoryId, ...updates } = req.body;

  if (categoryId) {
    const category = await Category.findById(categoryId);
    if (!category) {
      throw new AppError('Selected category does not exist', 404, 'CATEGORY_NOT_FOUND');
    }
    product.category = category._id;
    product.categoryName = category.name;
  }

  Object.assign(product, updates);

  if (updates.currentPrice !== undefined && updates.currentPrice !== previousPrice) {
    product.priceHistory.push({
      price: updates.currentPrice,
      date: new Date(),
      seller: 'Price Update',
      dataSource: product.dataSource === 'live' ? 'live' : 'sample',
    });
  }

  await product.save();

  let alertsTriggered = 0;
  if (product.currentPrice < previousPrice) {
    alertsTriggered = await evaluatePriceAlertsForProduct(product);
  }

  await logAuditEvent({
    req,
    actor: req.user,
    action: 'PRODUCT_UPDATED',
    targetType: 'Product',
    targetId: product._id.toString(),
    summary: `Updated product "${product.name}"`,
    metadata: {
      updatedFields: Object.keys(updates),
      previousPrice,
      currentPrice: product.currentPrice,
      alertsTriggered,
    },
  });

  res.json({
    success: true,
    data: {
      product,
      alertsTriggered,
    },
  });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }
  await Review.deleteMany({ product: product._id });

  await logAuditEvent({
    req,
    actor: req.user,
    action: 'PRODUCT_DELETED',
    targetType: 'Product',
    targetId: product._id.toString(),
    summary: `Deleted product "${product.name}"`,
    metadata: { brand: product.brand, categoryName: product.categoryName },
    severity: 'warning',
  });

  res.json({
    success: true,
    message: 'Product deleted successfully',
  });
});

export const addReview = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product || !product.isActive) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }

  const { rating, title, comment, verifiedPurchase } = req.body;

  // Simple heuristic pattern check (advisory only, never claims definitively fake)
  const upperRatio =
    comment.length > 0
      ? (comment.match(/[A-Z!]/g) || []).length / comment.length
      : 0;
  let suspiciousScore = 0;
  const suspiciousReasons = [];
  if (upperRatio > 0.35) {
    suspiciousScore += 25;
    suspiciousReasons.push('High exclamation/uppercase density');
  }
  if (/100%\s*recommend|best product ever|must buy right now/i.test(comment)) {
    suspiciousScore += 35;
    suspiciousReasons.push('Generic promotional phrasing');
  }

  const review = await Review.create({
    product: product._id,
    user: req.user._id,
    authorName: req.user.name,
    rating,
    title,
    comment,
    verifiedPurchase: Boolean(verifiedPurchase),
    suspiciousScore,
    suspiciousReasons,
    moderationStatus: suspiciousScore >= 70 ? 'flagged' : 'approved',
    dataSource: 'user',
  });

  await recomputeProductRating(product._id);

  res.status(201).json({
    success: true,
    data: { review },
  });
});

export const flagReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.reviewId);
  if (!review) {
    throw new AppError('Review not found', 404, 'REVIEW_NOT_FOUND');
  }
  review.flaggedByUser = true;
  review.flagReason = req.body.reason;
  review.moderationStatus = 'flagged';
  review.suspiciousScore = Math.max(review.suspiciousScore || 0, 65);
  if (!review.suspiciousReasons.includes('Flagged by community user')) {
    review.suspiciousReasons.push('Flagged by community user');
  }
  await review.save();

  res.json({
    success: true,
    message: 'Review flagged for moderator review',
    data: { review },
  });
});
