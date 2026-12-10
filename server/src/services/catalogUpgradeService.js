import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { Review } from '../models/Review.js';
import { WishlistItem } from '../models/WishlistItem.js';
import { logAuditEvent } from './auditService.js';
import { buildAdditional488CatalogProducts, expandedSeedCategories } from '../seeds/catalog500Data.js';
import { seedProductsData } from '../seeds/seedData.js';
import {
  DEFAULT_USD_TO_INR_RATE,
  convertShippingTextUsdToInr,
  convertUsdAmountToInr,
} from '../utils/currency.js';

/**
 * Converts any existing USD-priced products (and linked USD wishlist targets) to INR in place
 * using the configured fixed exchange rate while preserving original USD price metadata.
 * Products already in INR are never converted or overwritten.
 */
export async function convertExistingUsdProductsToInr({
  rate = DEFAULT_USD_TO_INR_RATE,
  actor = null,
} = {}) {
  const usdProducts = await Product.find({ currency: 'USD' });
  if (usdProducts.length === 0) {
    return { convertedProducts: 0, convertedWishlistItems: 0, rate };
  }

  const convertedAt = new Date();
  const convertedProductIds = [];

  for (const product of usdProducts) {
    // Preserve original USD prices strictly once
    product.originalCurrency = product.originalCurrency || 'USD';
    if (product.originalCurrentPrice === undefined) {
      product.originalCurrentPrice = product.currentPrice;
    }
    if (product.originalCompareAtPrice === undefined && product.originalPrice !== undefined) {
      product.originalCompareAtPrice = product.originalPrice;
    }
    product.exchangeRateUsed = rate;
    product.currencyConvertedAt = convertedAt;
    product.currency = 'INR';

    product.currentPrice = convertUsdAmountToInr(product.currentPrice, rate);
    if (typeof product.originalPrice === 'number') {
      product.originalPrice = convertUsdAmountToInr(product.originalPrice, rate);
    }
    if (typeof product.lowestRecordedPrice === 'number') {
      product.lowestRecordedPrice = convertUsdAmountToInr(product.lowestRecordedPrice, rate);
    }
    if (typeof product.highestRecordedPrice === 'number') {
      product.highestRecordedPrice = convertUsdAmountToInr(product.highestRecordedPrice, rate);
    }

    if (Array.isArray(product.priceHistory) && product.priceHistory.length > 0) {
      product.priceHistory = product.priceHistory.map((point) => ({
        price: convertUsdAmountToInr(point.price, rate),
        date: point.date,
        seller: point.seller,
        dataSource: point.dataSource || 'sample',
      }));
    }

    if (Array.isArray(product.sellers) && product.sellers.length > 0) {
      product.sellers = product.sellers.map((offer) => ({
        sellerName: offer.sellerName,
        price: convertUsdAmountToInr(offer.price, rate),
        shipping: convertShippingTextUsdToInr(offer.shipping, rate),
        inStock: offer.inStock,
        sellerRating: offer.sellerRating,
        url: offer.url || '',
        dataSource: offer.dataSource || 'sample',
        updatedAt: offer.updatedAt || convertedAt,
      }));
    }

    await product.save();
    convertedProductIds.push(product._id);
  }

  // Keep targetPrice in sync for wishlist items watching the newly converted USD products
  const wishlistCandidates = await WishlistItem.find({
    product: { $in: convertedProductIds },
    targetPrice: { $ne: null },
    $or: [{ targetCurrency: { $exists: false } }, { targetCurrency: null }, { targetCurrency: 'USD' }],
  });

  let convertedWishlistItems = 0;
  for (const item of wishlistCandidates) {
    if (typeof item.targetPrice === 'number') {
      if (item.originalTargetPrice === undefined) {
        item.originalTargetPrice = item.targetPrice;
      }
      item.targetPrice = convertUsdAmountToInr(item.targetPrice, rate);
      if (typeof item.lastNotifiedPrice === 'number') {
        item.lastNotifiedPrice = convertUsdAmountToInr(item.lastNotifiedPrice, rate);
      }
      item.targetCurrency = 'INR';
      await item.save();
      convertedWishlistItems += 1;
    }
  }

  await logAuditEvent({
    actor: actor || undefined,
    actorEmail: actor?.email || 'system@trustcart.local',
    actorRole: actor?.role || 'system',
    action: 'CATALOG_CURRENCY_MIGRATED',
    targetType: 'Product',
    summary: `Converted ${usdProducts.length} USD product(s) to INR at 1 USD = ₹${rate}`,
    metadata: {
      convertedProducts: usdProducts.length,
      convertedWishlistItems,
      rate,
    },
    severity: 'warning',
  });

  return {
    convertedProducts: usdProducts.length,
    convertedWishlistItems,
    rate,
  };
}

/**
 * Safely upgrades an existing TrustCart MongoDB database to the 500-product INR catalog:
 * 1. Converts any remaining USD products & wishlist targets to INR (idempotent; keeps _id & reviews).
 * 2. Upserts expanded categories without modifying existing category IDs.
 * 3. Inserts only missing sample catalog products by unique slug without overwriting existing products.
 */
export async function upgradeCatalogToInr500({
  rate = DEFAULT_USD_TO_INR_RATE,
  actor = null,
} = {}) {
  const conversion = await convertExistingUsdProductsToInr({ rate, actor });

  const categoryMap = new Map();
  let categoriesUpserted = 0;
  for (const cat of expandedSeedCategories) {
    const existingCat = await Category.findOne({ slug: cat.slug });
    if (existingCat) {
      categoryMap.set(cat.slug, existingCat);
    } else {
      const created = await Category.create(cat);
      categoryMap.set(cat.slug, created);
      categoriesUpserted += 1;
    }
  }

  const now = new Date();
  const flagshipCandidates = seedProductsData.map((item) => {
    const inrPrice = convertUsdAmountToInr(item.currentPrice, rate);
    const inrOrig =
      typeof item.originalPrice === 'number'
        ? convertUsdAmountToInr(item.originalPrice, rate)
        : undefined;
    return {
      ...item,
      currentPrice: inrPrice,
      ...(inrOrig !== undefined ? { originalPrice: inrOrig } : {}),
      currency: 'INR',
      originalCurrency: 'USD',
      originalCurrentPrice: item.currentPrice,
      ...(typeof item.originalPrice === 'number' ? { originalCompareAtPrice: item.originalPrice } : {}),
      exchangeRateUsed: rate,
      currencyConvertedAt: now,
      availabilityStatus: 'In Stock',
      sellers: (item.sellers || []).map((s) => ({
        ...s,
        price: convertUsdAmountToInr(s.price, rate),
        shipping: convertShippingTextUsdToInr(s.shipping, rate),
      })),
      priceHistory: (item.priceHistory || []).map((pt) => ({
        ...pt,
        price: convertUsdAmountToInr(pt.price, rate),
      })),
    };
  });

  const all488 = buildAdditional488CatalogProducts();
  const candidatePool = [...flagshipCandidates, ...all488];
  const candidateSlugs = candidatePool.map((p) => p.slug);

  const existingDocs = await Product.find({ slug: { $in: candidateSlugs } })
    .select('slug name')
    .lean();
  const existingSlugs = new Set(existingDocs.map((d) => d.slug));
  const existingNames = new Set(existingDocs.map((d) => d.name.toLowerCase()));

  let insertedProducts = 0;
  const bulkToInsert = [];

  for (const item of candidatePool) {
    if (existingSlugs.has(item.slug) || existingNames.has(item.name.toLowerCase())) {
      continue;
    }
    const categoryDoc = categoryMap.get(item.categorySlug);
    if (!categoryDoc) continue;

    const { reviews = [], categorySlug: _slug, ...rest } = item;
    if (reviews.length > 0) {
      const avgRating = Number(
        (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(2)
      );
      const created = await Product.create({
        ...rest,
        category: categoryDoc._id,
        categoryName: categoryDoc.name,
        averageRating: avgRating,
        reviewCount: reviews.length,
        dataSource: 'sample',
      });
      await Review.insertMany(
        reviews.map((r) => ({
          ...r,
          product: created._id,
          moderationStatus: r.suspiciousScore >= 70 ? 'flagged' : 'approved',
          dataSource: 'sample',
        }))
      );
      insertedProducts += 1;
    } else {
      const histPrices = (rest.priceHistory || []).map((p) => p.price);
      bulkToInsert.push({
        ...rest,
        category: categoryDoc._id,
        categoryName: categoryDoc.name,
        lowestRecordedPrice: Math.min(...histPrices, rest.currentPrice),
        highestRecordedPrice: Math.max(...histPrices, rest.currentPrice),
      });
    }
    existingSlugs.add(item.slug);
    existingNames.add(item.name.toLowerCase());
  }

  if (bulkToInsert.length > 0) {
    const inserted = await Product.insertMany(bulkToInsert, { ordered: false });
    insertedProducts += inserted.length;
  }

  if (insertedProducts > 0 || categoriesUpserted > 0) {
    await logAuditEvent({
      actor: actor || undefined,
      actorEmail: actor?.email || 'system@trustcart.local',
      actorRole: actor?.role || 'system',
      action: 'CATALOG_SEEDED_500',
      targetType: 'Product',
      summary: `Upgraded catalog safely: ${insertedProducts} sample INR products added, ${categoriesUpserted} categories added`,
      metadata: {
        insertedProducts,
        categoriesUpserted,
        convertedProducts: conversion.convertedProducts,
        rate,
      },
      severity: 'info',
    });
  }

  const totalProducts = await Product.countDocuments();
  return {
    ...conversion,
    categoriesUpserted,
    insertedProducts,
    totalProducts,
  };
}
