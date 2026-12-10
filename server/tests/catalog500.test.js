import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';

const TEST_DB_URI = 'mongodb://127.0.0.1:27017/trustcart_catalog500_test';
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = TEST_DB_URI;
process.env.GEMINI_API_KEY = '';

const { connectDB, disconnectDB } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');
const { seedCatalogIfEmpty } = await import('../src/seeds/seed.js');
const { upgradeCatalogToInr500 } = await import('../src/services/catalogUpgradeService.js');
const { formatCurrency } = await import('../src/utils/currency.js');
const { User } = await import('../src/models/User.js');
const { Category } = await import('../src/models/Category.js');
const { Product } = await import('../src/models/Product.js');
const { Review } = await import('../src/models/Review.js');
const { WishlistItem } = await import('../src/models/WishlistItem.js');
const { Notification } = await import('../src/models/Notification.js');
const { AuditLog } = await import('../src/models/AuditLog.js');

let server;
let baseUrl;
let userToken = '';
let superToken = '';

const pass = `Cat500_${crypto.randomBytes(6).toString('hex')}1!`;

async function apiFetch(pathname, { method = 'GET', token, body, raw = false } = {}) {
  const res = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (raw) {
    return { status: res.status, headers: res.headers, text: await res.text() };
  }
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

before(async () => {
  await connectDB(TEST_DB_URI);
  await mongoose.connection.dropDatabase();
  await Promise.all([User.syncIndexes(), Category.syncIndexes(), Product.syncIndexes(), AuditLog.syncIndexes()]);

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}/api`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.dropDatabase();
  await disconnectDB();
});

describe('500-Product Catalog, INR Currency & Super Admin Upgrade Suite', () => {
  it('Formats INR with exact Indian digit grouping', () => {
    assert.equal(formatCurrency(1299, 'INR'), '₹1,299');
    assert.equal(formatCurrency(12999, 'INR'), '₹12,999');
    assert.equal(formatCurrency(149999, 'INR'), '₹1,49,999');
  });

  it('Safely upgrades existing USD products & wishlist targets to INR, preserves IDs/users/reviews, never double-converts INR, and reaches 500 unique products idempotently', async () => {
    // 1. Seed minimal pre-upgrade database with 1 user, 1 USD product, 1 review, 1 wishlist item, and 1 INR product
    const userEmail = `upgrade_user_${Date.now()}@trustcart.test`;
    const superEmail = `upgrade_super_${Date.now()}@trustcart.test`;

    const [ru, rs] = await Promise.all([
      apiFetch('/auth/register', { method: 'POST', body: { name: 'Existing User', email: userEmail, password: pass } }),
      apiFetch('/auth/register', { method: 'POST', body: { name: 'Super Admin', email: superEmail, password: pass } }),
    ]);
    const userId = ru.data.data.user.id;
    const superId = rs.data.data.user.id;
    await User.updateOne({ _id: superId }, { $set: { role: 'super_admin' } });

    const [lu, ls] = await Promise.all([
      apiFetch('/auth/login', { method: 'POST', body: { email: userEmail, password: pass } }),
      apiFetch('/auth/login', { method: 'POST', body: { email: superEmail, password: pass } }),
    ]);
    userToken = lu.data.data.token;
    superToken = ls.data.data.token;

    const existingCat = await Category.create({
      name: 'Audio & Headphones',
      slug: 'audio-headphones',
      description: 'Pre-existing category',
      icon: 'Headphones',
    });

    const usdProduct = await Product.create({
      name: 'Legacy USD Headphones',
      slug: 'legacy-usd-headphones',
      brand: 'LegacyAudio',
      category: existingCat._id,
      categoryName: existingCat.name,
      description: 'Existing USD product that must be converted in-place without losing ID or reviews.',
      currentPrice: 100,
      originalPrice: 120,
      currency: 'USD',
      dataSource: 'sample',
      sellers: [{ sellerName: 'Sample Retail', price: 100, shipping: '$5 shipping', inStock: true, dataSource: 'sample' }],
      priceHistory: [{ price: 100, date: new Date(), seller: 'Sample Retail', dataSource: 'sample' }],
    });

    const inrAlreadyProduct = await Product.create({
      name: 'Already INR Earphones',
      slug: 'already-inr-earphones',
      brand: 'DesiSound',
      category: existingCat._id,
      categoryName: existingCat.name,
      description: 'Pre-existing INR item that must NOT be converted again.',
      currentPrice: 1999,
      currency: 'INR',
      dataSource: 'admin_curated',
    });

    const existingReview = await Review.create({
      product: usdProduct._id,
      user: userId,
      authorName: 'Existing User',
      rating: 5,
      title: 'Great legacy pair',
      comment: 'Must remain linked after USD to INR conversion.',
      verifiedPurchase: true,
    });

    await WishlistItem.create({
      user: userId,
      product: usdProduct._id,
      targetPrice: 90,
      targetCurrency: 'USD',
      notifyOnDrop: true,
    });

    // 2. Run idempotent upgrade against pre-populated DB
    const firstRun = await upgradeCatalogToInr500({ rate: 84.5 });
    assert.equal(firstRun.convertedProducts, 1);
    assert.equal(firstRun.convertedWishlistItems, 1);

    // Check USD product preserved _id & review, converted prices cleanly, and stored original USD metadata
    const convertedUsd = await Product.findById(usdProduct._id).lean();
    assert.equal(convertedUsd.currency, 'INR');
    assert.equal(convertedUsd.currentPrice, 8450);
    assert.equal(convertedUsd.originalPrice, 10140);
    assert.equal(convertedUsd.originalCurrency, 'USD');
    assert.equal(convertedUsd.originalCurrentPrice, 100);
    assert.equal(convertedUsd.originalCompareAtPrice, 120);
    assert.equal(convertedUsd.exchangeRateUsed, 84.5);
    assert.ok(convertedUsd.currencyConvertedAt);
    assert.equal(convertedUsd.sellers[0].price, 8450);
    assert.ok(convertedUsd.sellers[0].shipping.includes('₹423'));

    // Check existing review and user untouched
    assert.ok(await Review.findById(existingReview._id));
    assert.ok(await User.findById(userId));

    // Check wishlist item target converted from $90 -> ₹7,605
    const wishAfter = await WishlistItem.findOne({ user: userId, product: usdProduct._id }).lean();
    assert.equal(wishAfter.targetPrice, 7605);
    assert.equal(wishAfter.targetCurrency, 'INR');
    assert.equal(wishAfter.originalTargetPrice, 90);

    // Check already-INR product untouched
    const inrCheck = await Product.findById(inrAlreadyProduct._id).lean();
    assert.equal(inrCheck.currentPrice, 1999);
    assert.equal(inrCheck.currency, 'INR');
    assert.equal(inrCheck.originalCurrency, '');

    // 3. Re-run upgrade -> strictly idempotent (0 converted, 0 inserted)
    const secondRun = await upgradeCatalogToInr500({ rate: 84.5 });
    assert.equal(secondRun.convertedProducts, 0);
    assert.equal(secondRun.convertedWishlistItems, 0);
    assert.equal(secondRun.insertedProducts, 0);

    // Verify clean INR Wishlist price drop alert formatting (₹ instead of $)
    await apiFetch(`/products/${usdProduct._id.toString()}`, {
      method: 'PATCH',
      token: superToken,
      body: { currentPrice: 7000 },
    });
    const notif = await Notification.findOne({ user: userId, type: 'price_drop' }).lean();
    assert.ok(notif);
    assert.ok(notif.message.includes('₹7,000'), `Expected ₹ formatted alert, got: ${notif.message}`);
    assert.equal(notif.message.includes('$'), false);

    // Remove the 2 synthetic test-precondition products & test fresh 500-product seed state
    await Product.deleteMany({ _id: { $in: [usdProduct._id, inrAlreadyProduct._id] } });
  });

  it('Seeds exactly 500 unique INR products on a clean catalog with Option A zero-fake-ratings and multi-category coverage', async () => {
    await Product.deleteMany({});
    await Review.deleteMany({});
    await Category.deleteMany({});

    const res = await seedCatalogIfEmpty();
    assert.equal(res.skipped, false);
    assert.equal(res.createdProducts, 500);

    const allProducts = await Product.find().lean();
    assert.equal(allProducts.length, 500);

    const uniqueNames = new Set(allProducts.map((p) => p.name));
    const uniqueSlugs = new Set(allProducts.map((p) => p.slug));
    assert.equal(uniqueNames.size, 500);
    assert.equal(uniqueSlugs.size, 500);
    assert.ok(allProducts.every((p) => p.currency === 'INR' && p.dataSource === 'sample'));

    // Check required categories exist with products
    const requiredCatNames = [
      'Electronics',
      'Mobiles',
      'Laptops',
      'Fashion',
      "Men's Clothing",
      'Shoes',
      'Home & Kitchen',
      'Beauty',
      'Accessories',
    ];
    const cats = await Category.find().lean();
    const catNames = new Set(cats.map((c) => c.name));
    for (const reqName of requiredCatNames) {
      assert.ok(catNames.has(reqName), `Missing required category: ${reqName}`);
    }

    // Verify Option A: 488 newly seeded products have averageRating: 0 & reviewCount: 0 (no fake reviews)
    const unreviewedCount = allProducts.filter((p) => p.reviewCount === 0 && p.averageRating === 0).length;
    assert.equal(unreviewedCount, 488);
    assert.equal(allProducts.filter((p) => p.reviewCount > 0).length, 12);
  });

  it('Supports 500-product pagination, category/availability filters, AI assistant INR discovery, and Super Admin import/export', async () => {
    // 1. Pagination across 500 items
    const p1 = await apiFetch('/products?limit=24&page=1');
    assert.equal(p1.status, 200);
    assert.equal(p1.data.data.pagination.total, 500);
    assert.equal(p1.data.data.pagination.totalPages, 21);
    assert.equal(p1.data.data.products.length, 24);

    // 2. Category + availability filtering
    const shoesRes = await apiFetch('/products?category=shoes&availability=In%20Stock&limit=10');
    assert.equal(shoesRes.status, 200);
    assert.ok(shoesRes.data.data.products.length > 0);
    assert.ok(
      shoesRes.data.data.products.every(
        (p) => p.categoryName === 'Shoes' && p.availabilityStatus === 'In Stock'
      )
    );

    // 3. AI Shopping Assistant searches all 500 INR products (e.g. Beauty under ₹1,000)
    const chatRes = await apiFetch('/ai/assistant/chat', {
      method: 'POST',
      token: userToken,
      body: {
        message: 'Recommend sunscreen or serum in Beauty under ₹1,000',
        budgetMax: 1000,
        preferredCategory: 'Beauty',
      },
    });
    assert.equal(chatRes.status, 200);
    const assistantMsg = chatRes.data.data.latestMessage;
    assert.ok(assistantMsg.recommendedProducts.length >= 1);
    assert.ok(assistantMsg.recommendedProducts.every((rp) => rp.price <= 1000 && rp.currency === 'INR'));
    assert.ok(assistantMsg.content.includes('₹'));

    // 4. Super Admin Overview includes real 500-product catalog telemetry
    const overview = await apiFetch('/super-admin/overview', { token: superToken });
    assert.equal(overview.status, 200);
    assert.equal(overview.data.data.catalog.totalProducts, 500);
    assert.equal(overview.data.data.catalog.inrProductsCount, 500);

    // 5. Super Admin paginated product listing + bulk import + duplicate skip + CSV export + audit log
    const saList = await apiFetch('/super-admin/products?search=Oxford&limit=10', { token: superToken });
    assert.equal(saList.status, 200);
    assert.ok(saList.data.data.products.length >= 1);

    const forbiddenImport = await apiFetch('/super-admin/products/import', {
      method: 'POST',
      token: userToken,
      body: {
        items: [
          {
            name: 'Unauthorized Import Item',
            brand: 'Test',
            categorySlug: 'accessories',
            currentPrice: 999,
            description: 'Should be rejected for normal users.',
          },
        ],
      },
    });
    assert.equal(forbiddenImport.status, 403);

    const importRes = await apiFetch('/super-admin/products/import', {
      method: 'POST',
      token: superToken,
      body: {
        dataSource: 'admin_curated',
        items: [
          {
            name: 'TrustCart Verified Bamboo Desk Stand',
            brand: 'ErgoCraft',
            categorySlug: 'accessories',
            currentPrice: 1499,
            availabilityStatus: 'In Stock',
            description: 'Ergonomic bamboo desk riser imported via audited Super Admin batch.',
          },
          {
            name: 'TrustCart Verified Bamboo Desk Stand',
            brand: 'ErgoCraft',
            categorySlug: 'accessories',
            currentPrice: 1499,
            availabilityStatus: 'In Stock',
            description: 'Duplicate entry inside same import batch should be skipped cleanly.',
          },
        ],
      },
    });
    assert.equal(importRes.status, 201);
    assert.equal(importRes.data.data.importedCount, 1);
    assert.equal(importRes.data.data.skippedCount, 1);

    const exportCsv = await apiFetch('/super-admin/products/export?search=ErgoCraft&format=csv', {
      token: superToken,
      raw: true,
    });
    assert.equal(exportCsv.status, 200);
    assert.ok(exportCsv.headers.get('content-type')?.includes('text/csv'));
    assert.ok(exportCsv.text.includes('TrustCart Verified Bamboo Desk Stand'));

    const auditActions = await AuditLog.distinct('action');
    assert.ok(auditActions.includes('PRODUCT_BULK_IMPORTED'));
    assert.ok(auditActions.includes('PRODUCT_CATALOG_EXPORTED'));
  });
});
