import { z } from 'zod';
import { WishlistItem } from '../models/WishlistItem.js';
import { Product } from '../models/Product.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { evaluatePriceAlertsForProduct } from '../services/priceAlertService.js';

export const wishlistUpsertSchema = z.object({
  productId: z.string().min(1),
  targetPrice: z.coerce.number().min(0).optional(),
  notifyOnDrop: z.boolean().optional(),
  notes: z.string().max(300).optional(),
});

export const wishlistUpdateSchema = z.object({
  targetPrice: z.coerce.number().min(0).nullable().optional(),
  notifyOnDrop: z.boolean().optional(),
  notes: z.string().max(300).optional(),
});

export const listWishlist = asyncHandler(async (req, res) => {
  const items = await WishlistItem.find({ user: req.user._id })
    .populate('product')
    .sort({ createdAt: -1 })
    .lean();

  const activeItems = items.filter((item) => item.product && item.product.isActive !== false);

  res.json({
    success: true,
    data: {
      items: activeItems,
    },
  });
});

export const addToWishlist = asyncHandler(async (req, res) => {
  const { productId, targetPrice, notifyOnDrop, notes } = req.body;

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }

  const defaultTarget = targetPrice !== undefined ? targetPrice : Math.round(product.currentPrice * 0.9);
  const currency = (product.currency || 'INR').toUpperCase();

  const item = await WishlistItem.findOneAndUpdate(
    { user: req.user._id, product: product._id },
    {
      $set: {
        targetPrice: defaultTarget,
        targetCurrency: currency,
        notifyOnDrop: notifyOnDrop !== undefined ? notifyOnDrop : true,
        ...(notes !== undefined ? { notes } : {}),
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  ).populate('product');

  if (item.notifyOnDrop && item.targetPrice >= product.currentPrice) {
    await evaluatePriceAlertsForProduct(product);
  }

  res.status(201).json({
    success: true,
    data: { item },
  });
});

export const updateWishlistItem = asyncHandler(async (req, res) => {
  const item = await WishlistItem.findOne({
    _id: req.params.id,
    user: req.user._id,
  }).populate('product');

  if (!item) {
    throw new AppError('Wishlist item not found', 404, 'WISHLIST_NOT_FOUND');
  }

  if (req.body.targetPrice !== undefined) {
    item.targetPrice = req.body.targetPrice === null ? undefined : req.body.targetPrice;
    item.targetCurrency = (item.product?.currency || 'INR').toUpperCase();
    item.lastNotifiedPrice = undefined;
  }
  if (req.body.notifyOnDrop !== undefined) item.notifyOnDrop = req.body.notifyOnDrop;
  if (req.body.notes !== undefined) item.notes = req.body.notes;

  await item.save();

  if (item.notifyOnDrop && item.targetPrice !== undefined && item.product) {
    await evaluatePriceAlertsForProduct(item.product);
  }

  res.json({
    success: true,
    data: { item },
  });
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const result = await WishlistItem.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!result) {
    throw new AppError('Wishlist item not found', 404, 'WISHLIST_NOT_FOUND');
  }

  res.json({
    success: true,
    message: 'Removed from wishlist',
  });
});

export const checkWishlistAlerts = asyncHandler(async (req, res) => {
  const items = await WishlistItem.find({
    user: req.user._id,
    notifyOnDrop: true,
  }).populate('product');

  let alertsTriggered = 0;
  for (const item of items) {
    if (item.product && item.targetPrice >= item.product.currentPrice) {
      alertsTriggered += await evaluatePriceAlertsForProduct(item.product);
    }
  }

  res.json({
    success: true,
    data: {
      checkedItems: items.length,
      alertsTriggered,
    },
  });
});
