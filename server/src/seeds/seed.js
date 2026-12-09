import { connectDB, disconnectDB } from '../config/db.js';
import { logger } from '../config/logger.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Review } from '../models/Review.js';
import { User } from '../models/User.js';
import bcrypt from 'bcryptjs';
import { seedCategories, seedProductsData } from './seedData.js';

export async function seedCatalogIfEmpty() {
  const existingCount = await Product.countDocuments();
  if (existingCount > 0) {
    return { skipped: true, productsCount: existingCount };
  }

  logger.info('Seeding TrustCart sample categories, products, and reviews...');

  const categoryMap = new Map();
  for (const cat of seedCategories) {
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

    const { reviews = [], categorySlug, ...productFields } = item;

    const avgRating =
      reviews.length > 0
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(2))
        : 0;

    const product = await Product.create({
      ...productFields,
      category: categoryDoc._id,
      categoryName: categoryDoc.name,
      averageRating: avgRating,
      reviewCount: reviews.length,
      dataSource: 'sample',
    });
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

  logger.info(`Seed complete: ${createdProducts} sample products, ${createdReviews} sample reviews`);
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
