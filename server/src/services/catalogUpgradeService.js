import mongoose from 'mongoose';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { Review } from '../models/Review.js';
import { WishlistItem } from '../models/WishlistItem.js';
import { AuditLog } from '../models/AuditLog.js';
import { logAuditEvent } from './auditService.js';
import { supportsMongoTransactions } from './superAdminGuardService.js';
import { buildAdditional488CatalogProducts, expandedSeedCategories } from '../seeds/catalog500Data.js';
import { seedProductsData } from '../seeds/seedData.js';
import {
  DEFAULT_USD_TO_INR_RATE,
  convertShippingTextUsdToInr,
  convertUsdAmountToInr,
} from '../utils/currency.js';

export const EXPECTED_PRODUCTION_DB_NAME = 'trustcart';

export function normalizeNameKey(value) {
  return String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function imagesMatch(currentImages, targetImages) {
  const a = Array.isArray(currentImages) ? currentImages : [];
  const b = Array.isArray(targetImages) ? targetImages : [];
  if (a.length !== b.length) return false;
  return a.every((url, idx) => url === b[idx]);
}

function withSession(query, session) {
  return session ? query.session(session) : query;
}

function buildFlagshipCandidates(rate, now = new Date()) {
  return seedProductsData.map((item) => {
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
}

function buildMigrationError(message, code) {
  const err = new Error(message);
  err.code = code;
  return err;
}

/**
 * Performs a strictly read-only analysis of projected USD->INR conversions, wishlist updates,
 * category additions, and missing catalog products without writing to MongoDB.
 */
export async function analyzeCatalogUpgradeDryRun({
  rate = DEFAULT_USD_TO_INR_RATE,
  expectedDbName = null,
} = {}) {
  const connectedDbName = mongoose.connection?.name || '';
  const connectedHost = mongoose.connection?.host || '';

  if (expectedDbName && connectedDbName !== expectedDbName) {
    throw buildMigrationError(
      `Database mismatch: connected to "${connectedDbName}", expected "${expectedDbName}"`,
      'DB_NAME_MISMATCH'
    );
  }

  const usdProducts = await Product.find({ currency: 'USD' }).select('_id slug name currentPrice').lean();
  const usdIds = usdProducts.map((p) => p._id);

  const wishlistTargetsToConvert = usdIds.length
    ? await WishlistItem.countDocuments({
        product: { $in: usdIds },
        targetPrice: { $ne: null },
        $or: [{ targetCurrency: { $exists: false } }, { targetCurrency: null }, { targetCurrency: 'USD' }],
      })
    : 0;

  const existingCategories = await Category.find().select('_id slug name').lean();
  const catSlugs = new Set(existingCategories.map((c) => c.slug.toLowerCase()));
  const catNames = new Set(existingCategories.map((c) => normalizeNameKey(c.name)));

  const categoriesToCreate = [];
  const categoriesMatchedExisting = [];
  for (const cat of expandedSeedCategories) {
    if (catSlugs.has(cat.slug.toLowerCase()) || catNames.has(normalizeNameKey(cat.name))) {
      categoriesMatchedExisting.push(cat.slug);
    } else {
      categoriesToCreate.push(cat.slug);
      catSlugs.add(cat.slug.toLowerCase());
      catNames.add(normalizeNameKey(cat.name));
    }
  }

  const existingProducts = await Product.find().select('slug name images dataSource').lean();
  const existingBySlug = new Map(existingProducts.map((p) => [p.slug.toLowerCase(), p]));
  const existingByName = new Map(existingProducts.map((p) => [normalizeNameKey(p.name), p]));
  const existingSlugs = new Set(existingBySlug.keys());
  const existingNames = new Set(existingByName.keys());

  const candidatePool = [...buildFlagshipCandidates(rate), ...buildAdditional488CatalogProducts()];
  let insertedProducts = 0;
  let skippedDuplicates = 0;
  let updatedProductImages = 0;

  for (const item of candidatePool) {
    const slugKey = item.slug.toLowerCase();
    const nameKey = normalizeNameKey(item.name);
    const matched = existingBySlug.get(slugKey) || existingByName.get(nameKey);
    if (matched) {
      skippedDuplicates += 1;
      if ((matched.dataSource || 'sample') === 'sample' && !imagesMatch(matched.images, item.images)) {
        updatedProductImages += 1;
      }
      continue;
    }
    if (existingSlugs.has(slugKey) || existingNames.has(nameKey)) {
      skippedDuplicates += 1;
      continue;
    }
    insertedProducts += 1;
    existingSlugs.add(slugKey);
    existingNames.add(nameKey);
  }

  const transactionsSupported = await supportsMongoTransactions();
  const existingTotal = existingProducts.length;

  return {
    dryRun: true,
    dbHost: connectedHost,
    dbName: connectedDbName,
    transactionsSupported,
    rate,
    convertedProducts: usdProducts.length,
    convertedWishlistItems: wishlistTargetsToConvert,
    categoriesUpserted: categoriesToCreate.length,
    categoriesToCreate,
    categoriesMatchedExistingCount: categoriesMatchedExisting.length,
    insertedProducts,
    updatedProductImages,
    skippedDuplicates,
    totalProducts: existingTotal,
    projectedTotalProducts: existingTotal + insertedProducts,
  };
}

/**
 * Converts any existing USD-priced products (and linked USD wishlist targets) to INR in place
 * using the configured fixed exchange rate while preserving original USD price metadata.
 * Products already in INR are never converted or overwritten.
 */
export async function convertExistingUsdProductsToInr({
  rate = DEFAULT_USD_TO_INR_RATE,
  actor = null,
  session = null,
} = {}) {
  const usdProducts = await withSession(Product.find({ currency: 'USD' }), session);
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

    await product.save(session ? { session } : undefined);
    convertedProductIds.push(product._id);
  }

  // Keep targetPrice in sync for wishlist items watching the newly converted USD products
  const wishlistCandidates = await withSession(
    WishlistItem.find({
      product: { $in: convertedProductIds },
      targetPrice: { $ne: null },
      $or: [{ targetCurrency: { $exists: false } }, { targetCurrency: null }, { targetCurrency: 'USD' }],
    }),
    session
  );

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
      await item.save(session ? { session } : undefined);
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
    session,
    throwOnError: Boolean(session),
  });

  return {
    convertedProducts: usdProducts.length,
    convertedWishlistItems,
    rate,
  };
}

async function executeCatalogUpgradeWrites({ rate, actor, session }) {
  const conversion = await convertExistingUsdProductsToInr({ rate, actor, session });

  // Deduplicate categories by BOTH slug AND normalized name so custom slugs never trigger E11000
  const existingCategories = await withSession(Category.find(), session);
  const catBySlug = new Map(existingCategories.map((c) => [c.slug.toLowerCase(), c]));
  const catByName = new Map(existingCategories.map((c) => [normalizeNameKey(c.name), c]));
  const categoryMap = new Map();

  let categoriesUpserted = 0;
  for (const cat of expandedSeedCategories) {
    const slugKey = cat.slug.toLowerCase();
    const nameKey = normalizeNameKey(cat.name);
    const existing = catBySlug.get(slugKey) || catByName.get(nameKey);

    if (existing) {
      categoryMap.set(cat.slug, existing);
      continue;
    }

    const createdDocs = session
      ? await Category.create([cat], { session })
      : [await Category.create(cat)];
    const created = createdDocs[0];
    catBySlug.set(slugKey, created);
    catByName.set(nameKey, created);
    categoryMap.set(cat.slug, created);
    categoriesUpserted += 1;
  }

  // Deduplicate products across ALL existing DB products by BOTH slug AND normalized name,
  // and safely sync verified product-specific images onto matching sample records without altering IDs, prices, or reviews.
  const candidatePool = [...buildFlagshipCandidates(rate), ...buildAdditional488CatalogProducts()];
  const existingDocs = await withSession(
    Product.find().select('_id slug name images dataSource'),
    session
  ).lean();
  const existingBySlug = new Map(existingDocs.map((d) => [d.slug.toLowerCase(), d]));
  const existingByName = new Map(existingDocs.map((d) => [normalizeNameKey(d.name), d]));
  const existingSlugs = new Set(existingBySlug.keys());
  const existingNames = new Set(existingByName.keys());

  let insertedProducts = 0;
  let skippedDuplicates = 0;
  let updatedProductImages = 0;
  const bulkImageUpdates = [];
  const bulkToInsert = [];

  for (const item of candidatePool) {
    const slugKey = item.slug.toLowerCase();
    const nameKey = normalizeNameKey(item.name);
    const matched = existingBySlug.get(slugKey) || existingByName.get(nameKey);
    if (matched) {
      skippedDuplicates += 1;
      if ((matched.dataSource || 'sample') === 'sample' && !imagesMatch(matched.images, item.images)) {
        bulkImageUpdates.push({
          updateOne: {
            filter: { _id: matched._id },
            update: { $set: { images: item.images } },
          },
        });
        updatedProductImages += 1;
      }
      continue;
    }
    if (existingSlugs.has(slugKey) || existingNames.has(nameKey)) {
      skippedDuplicates += 1;
      continue;
    }

    const categoryDoc = categoryMap.get(item.categorySlug);
    if (!categoryDoc) continue;

    const { reviews = [], categorySlug: _slug, ...rest } = item;
    if (reviews.length > 0) {
      const avgRating = Number(
        (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(2)
      );
      const flagshipPayload = {
        ...rest,
        category: categoryDoc._id,
        categoryName: categoryDoc.name,
        averageRating: avgRating,
        reviewCount: reviews.length,
        dataSource: 'sample',
      };
      const created = session
        ? (await Product.create([flagshipPayload], { session }))[0]
        : await Product.create(flagshipPayload);

      await Review.insertMany(
        reviews.map((r) => ({
          ...r,
          product: created._id,
          moderationStatus: r.suspiciousScore >= 70 ? 'flagged' : 'approved',
          dataSource: 'sample',
        })),
        session ? { session } : undefined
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

    existingSlugs.add(slugKey);
    existingNames.add(nameKey);
  }

  if (bulkToInsert.length > 0) {
    const inserted = await Product.insertMany(
      bulkToInsert,
      session ? { session, ordered: true } : { ordered: true }
    );
    insertedProducts += inserted.length;
  }

  if (bulkImageUpdates.length > 0) {
    await Product.bulkWrite(bulkImageUpdates, session ? { session, ordered: false } : { ordered: false });
  }

  if (insertedProducts > 0 || categoriesUpserted > 0 || updatedProductImages > 0) {
    await logAuditEvent({
      actor: actor || undefined,
      actorEmail: actor?.email || 'system@trustcart.local',
      actorRole: actor?.role || 'system',
      action: 'CATALOG_SEEDED_500',
      targetType: 'Product',
      summary: `Upgraded catalog safely: ${insertedProducts} sample INR products added, ${updatedProductImages} product image arrays synced, ${categoriesUpserted} categories added`,
      metadata: {
        insertedProducts,
        updatedProductImages,
        categoriesUpserted,
        skippedDuplicates,
        convertedProducts: conversion.convertedProducts,
        rate,
      },
      severity: 'info',
      session,
      throwOnError: Boolean(session),
    });
  }

  const totalProducts = await withSession(Product.countDocuments(), session);
  return {
    dryRun: false,
    dbName: mongoose.connection?.name || '',
    transactionsSupported: Boolean(session),
    ...conversion,
    categoriesUpserted,
    insertedProducts,
    updatedProductImages,
    skippedDuplicates,
    totalProducts,
  };
}

/**
 * Safely upgrades an existing TrustCart MongoDB database to the 500-product INR catalog.
 * Enforces explicit expectedDbName verification, supports read-only dryRun mode, and
 * requires MongoDB replica-set transactions without silently falling back to unprotected writes.
 */
export async function upgradeCatalogToInr500({
  rate = DEFAULT_USD_TO_INR_RATE,
  actor = null,
  dryRun = false,
  expectedDbName = '',
  allowNonTransactionalTestRun = false,
  supportsTransactionsFn = supportsMongoTransactions,
  startSessionFn = () => mongoose.startSession(),
  _executeWritesFn = executeCatalogUpgradeWrites,
} = {}) {
  const connectedDbName = mongoose.connection?.name || '';

  if (dryRun) {
    return analyzeCatalogUpgradeDryRun({
      rate,
      expectedDbName: expectedDbName || null,
    });
  }

  const resolvedExpectedDb = String(expectedDbName || '').trim();
  if (!resolvedExpectedDb) {
    throw buildMigrationError(
      'Database confirmation required before writing (specify expectedDbName / --confirm-db=trustcart).',
      'DB_CONFIRMATION_REQUIRED'
    );
  }

  if (connectedDbName !== resolvedExpectedDb) {
    throw buildMigrationError(
      `Database mismatch: connected to "${connectedDbName}", expected "${resolvedExpectedDb}".`,
      'DB_NAME_MISMATCH'
    );
  }

  const transactionsSupported = await supportsTransactionsFn();
  if (!transactionsSupported) {
    const canBypassForUnitTest =
      Boolean(allowNonTransactionalTestRun) && process.env.NODE_ENV === 'test';
    if (!canBypassForUnitTest) {
      throw buildMigrationError(
        'MongoDB replica-set transactions are required for catalog migration; refusing unprotected writes on non-transactional topology.',
        'TRANSACTIONS_UNSUPPORTED'
      );
    }
    return _executeWritesFn({ rate, actor, session: null });
  }

  // Ensure collections exist prior to starting a multi-document transaction
  await Promise.all([
    Product.createCollection().catch(() => {}),
    Category.createCollection().catch(() => {}),
    Review.createCollection().catch(() => {}),
    WishlistItem.createCollection().catch(() => {}),
    AuditLog.createCollection().catch(() => {}),
  ]);

  const session = await startSessionFn();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await _executeWritesFn({ rate, actor, session });
    });
    return result;
  } finally {
    await session.endSession();
  }
}
