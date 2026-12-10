import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { amazonCreatorsService } from '../services/amazonCreatorsService.js';
import { evaluatePriceAlertsForProduct } from '../services/priceAlertService.js';
import { AppError, asyncHandler } from '../utils/errors.js';

function slugify(text) {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 70) +
    '-' +
    Math.random().toString(36).slice(2, 6)
  );
}

export const getAmazonStatus = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    data: amazonCreatorsService.getStatus(),
  });
});

export const searchAmazonProducts = asyncHandler(async (req, res) => {
  const result = await amazonCreatorsService.searchItems(req.query);
  res.json({
    success: true,
    data: result,
  });
});

export const getAmazonProductByAsin = asyncHandler(async (req, res) => {
  const result = await amazonCreatorsService.getItemByAsin(req.params.asin);
  res.json({
    success: true,
    data: result,
  });
});

export const importAmazonProductByAsin = asyncHandler(async (req, res) => {
  const { asin } = req.params;
  const { categoryId } = req.body || {};

  const { item } = await amazonCreatorsService.getItemByAsin(asin);

  if (typeof item.currentPrice !== 'number') {
    throw new AppError(
      'Amazon item has no active offer price to import into TrustCart catalog',
      422,
      'AMAZON_NO_ACTIVE_PRICE'
    );
  }

  let category = null;
  if (categoryId) {
    category = await Category.findById(categoryId);
    if (!category) {
      throw new AppError('Selected category does not exist', 404, 'CATEGORY_NOT_FOUND');
    }
  } else {
    category = await Category.findOne({ isActive: true }).sort({ createdAt: 1 });
    if (!category) {
      category = await Category.create({
        name: item.categoryName || 'Amazon India Live',
        slug: slugify(item.categoryName || 'amazon-india-live'),
        description: 'Live catalog items imported from Amazon India',
      });
    }
  }

  const existing = await Product.findOne({
    externalProvider: 'amazon_in',
    asin: item.asin,
  });

  if (existing) {
    const previousPrice = existing.currentPrice;
    existing.name = item.name || existing.name;
    existing.brand = item.brand || existing.brand;
    existing.description = item.description || existing.description;
    existing.currentPrice = item.currentPrice;
    existing.originalPrice = item.originalPrice ?? existing.originalPrice;
    existing.currency = item.currency || 'INR';
    existing.images = item.images?.length > 0 ? item.images : existing.images;
    existing.sellers = item.sellers?.length > 0 ? item.sellers : existing.sellers;
    existing.affiliateUrl = item.affiliateUrl || existing.affiliateUrl;
    existing.availabilityStatus = item.availabilityStatus || existing.availabilityStatus;
    existing.lastLiveSyncAt = new Date();
    existing.dataSource = 'live';
    existing.priceHistory.push({
      price: item.currentPrice,
      date: new Date(),
      seller: 'Amazon.in (Live Sync)',
      dataSource: 'live',
    });

    await existing.save();

    let alertsTriggered = 0;
    if (existing.currentPrice < previousPrice) {
      alertsTriggered = await evaluatePriceAlertsForProduct(existing);
    }

    return res.json({
      success: true,
      data: {
        product: existing,
        updated: true,
        alertsTriggered,
      },
    });
  }

  const product = await Product.create({
    name: item.name || `Amazon Product ${item.asin}`,
    slug: slugify(`${item.name || item.asin}-${item.asin}`),
    brand: item.brand || 'Amazon',
    category: category._id,
    categoryName: category.name,
    description: item.description || item.name || `Amazon India product (${item.asin})`,
    currentPrice: item.currentPrice,
    originalPrice: item.originalPrice ?? undefined,
    currency: item.currency || 'INR',
    images: item.images || [],
    specifications: item.features?.length
      ? Object.fromEntries(item.features.slice(0, 8).map((f, idx) => [`Feature ${idx + 1}`, f]))
      : {},
    averageRating: item.averageRating ?? 0,
    reviewCount: item.reviewCount ?? 0,
    sellers: item.sellers || [],
    priceHistory: [
      {
        price: item.currentPrice,
        date: new Date(),
        seller: 'Amazon.in (Live)',
        dataSource: 'live',
      },
    ],
    dataSource: 'live',
    asin: item.asin,
    affiliateUrl: item.affiliateUrl || '',
    availabilityStatus: item.availabilityStatus || '',
    lastLiveSyncAt: new Date(),
    externalProvider: 'amazon_in',
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    data: {
      product,
      updated: false,
      alertsTriggered: 0,
    },
  });
});
