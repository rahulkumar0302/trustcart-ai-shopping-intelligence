import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';
import bcrypt from 'bcryptjs';
import { seedProductsData } from './seedData.js';
import { buildAdditional488CatalogProducts, expandedSeedCategories } from './catalog500Data.js';
import {
  DEFAULT_USD_TO_INR_RATE,
  convertShippingTextUsdToInr,
  convertUsdAmountToInr,
} from '../utils/currency.js';

function convertFlagshipSeedProductToInr(item, categoryDoc, rate = DEFAULT_USD_TO_INR_RATE, now = new Date()) {
  const { reviews = [], categorySlug: _slug, sellers = [], priceHistory = [], ...productFields } = item;

  const avgRating =
    reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(2))
      : 0;

  const inrCurrentPrice = convertUsdAmountToInr(productFields.currentPrice, rate);
  const inrOriginalPrice =
    typeof productFields.originalPrice === 'number'
      ? convertUsdAmountToInr(productFields.originalPrice, rate)
      : undefined;

  const convertedHistory = priceHistory.map((pt) => ({
    ...pt,
    price: convertUsdAmountToInr(pt.price, rate),
    dataSource: pt.dataSource || 'sample',
  }));
  const allPrices = [...convertedHistory.map((p) => p.price), inrCurrentPrice];
  const lowestRecordedPrice = Math.min(...allPrices);
  const highestRecordedPrice = Math.max(...allPrices, inrOriginalPrice ?? inrCurrentPrice);

  const convertedSellers = sellers.map((s) => ({
    ...s,
    price: convertUsdAmountToInr(s.price, rate),
    shipping: convertShippingTextUsdToInr(s.shipping, rate),
    dataSource: s.dataSource || 'sample',
  }));

  return {
    productDoc: {
      ...productFields,
      currentPrice: inrCurrentPrice,
      ...(inrOriginalPrice !== undefined ? { originalPrice: inrOriginalPrice } : {}),
      currency: 'INR',
      originalCurrency: 'USD',
      originalCurrentPrice: productFields.currentPrice,
      ...(typeof productFields.originalPrice === 'number'
        ? { originalCompareAtPrice: productFields.originalPrice }
        : {}),
      exchangeRateUsed: rate,
      currencyConvertedAt: now,
      lowestRecordedPrice,
      highestRecordedPrice,
      availabilityStatus: 'In Stock',
      category: categoryDoc._id,
      categoryName: categoryDoc.name,
      sellers: convertedSellers,
      priceHistory: convertedHistory,
      averageRating: avgRating,
      reviewCount: reviews.length,
      dataSource: 'sample',
    },
    reviews,
  };
}

export async function seedCatalogIfEmpty() {
  const existingCount = await Product.countDocuments();
  if (existingCount > 0) {
    return { skipped: true, productsCount: existingCount };
  }

  logger.info('Seeding TrustCart 500-product INR catalog, categories, and sample reviews...');
  const rate = env.usdToInrRate || DEFAULT_USD_TO_INR_RATE;
  const now = new Date();

  const categoryMap = new Map();
  for (const cat of expandedSeedCategories) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true, new: true }
    );
    categoryMap.set(cat.slug, doc);
  }

  let createdProducts = 0;
  let createdReviews = 0;

  for (const item of seedProductsData) {
    const categoryDoc = categoryMap.get(item.categorySlug);
    if (!categoryDoc) continue;

    const { productDoc, reviews } = convertFlagshipSeedProductToInr(item, categoryDoc, rate, now);
    const product = await Product.create(productDoc);
    createdProducts += 1;

    if (reviews.length > 0) {
      const reviewDocs = reviews.map((r) => ({
        ...r,
        product: product._id,
        moderationStatus: r.suspiciousScore >= 70 ? 'flagged' : 'approved',
        dataSource: 'sample',
      }));
      await Review.insertMany(reviewDocs);
      createdReviews += reviewDocs.length;
    }
  }

  const additional488 = buildAdditional488CatalogProducts();
  const bulkDocs = [];
  for (const item of additional488) {
    const categoryDoc = categoryMap.get(item.categorySlug);
    if (!categoryDoc) continue;
    const { categorySlug: _slug, ...rest } = item;
    const histPrices = (rest.priceHistory || []).map((p) => p.price);
    bulkDocs.push({
      ...rest,
      category: categoryDoc._id,
      categoryName: categoryDoc.name,
      lowestRecordedPrice: Math.min(...histPrices, rest.currentPrice),
      highestRecordedPrice: Math.max(...histPrices, rest.currentPrice),
    });
  }

  if (bulkDocs.length > 0) {
    const inserted = await Product.insertMany(bulkDocs, { ordered: false });
    createdProducts += inserted.length;
  }

  // Optional env-configured seed accounts (never hardcoded)
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim();
  const adminPass = process.env.SEED_ADMIN_PASSWORD?.trim();
  if (adminEmail && adminPass) {
    const existingAdmin = await User.findOne({ email: adminEmail.toLowerCase() });
    if (!existingAdmin) {
      await User.create({
        name: process.env.SEED_ADMIN_NAME?.trim() || 'TrustCart Admin',
        email: adminEmail.toLowerCase(),
        passwordHash: await bcrypt.hash(adminPass, 12),
        role: 'admin',
      });
      logger.info('Created env-configured seed admin account');
    }
  }

  const userEmail = process.env.SEED_USER_EMAIL?.trim();
  const userPass = process.env.SEED_USER_PASSWORD?.trim();
  if (userEmail && userPass) {
    const existingUser = await User.findOne({ email: userEmail.toLowerCase() });
    if (!existingUser) {
      await User.create({
        name: process.env.SEED_USER_NAME?.trim() || 'Demo Shopper',
        email: userEmail.toLowerCase(),
        passwordHash: await bcrypt.hash(userPass, 12),
        role: 'user',
      });
      logger.info('Created env-configured seed user account');
    }
  }

  logger.info(`Seed complete: ${createdProducts} sample products (INR), ${createdReviews} sample reviews`);
  return { skipped: false, createdProducts, createdReviews };
}

const isDirectRun = process.argv[1] && process.argv[1].endsWith('seed.js');
if (isDirectRun) {
  connectDB()
    .then(() => seedCatalogIfEmpty())
    .then((res) => {
      console.log('Seed result:', res);
      return disconnectDB();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
