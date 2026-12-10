import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TEST_DB_NAME = 'trustcart_catalog500_test';
const TEST_DB_URI = `mongodb://127.0.0.1:27017/${TEST_DB_NAME}`;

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

function runUpgradeCli({ args = [] } = {}) {
  return new Promise((resolve) => {
    const scriptPath = path.resolve(__dirname, '../src/scripts/upgradeCatalog500.js');
    const child = spawn(process.execPath, [scriptPath, ...args], {
      env: {
        ...process.env,
        NODE_ENV: 'test',
        MONGODB_URI: TEST_DB_URI,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => {
      stdout += d.toString();
    });
    child.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    child.on('close', (code) => {
      resolve({ code, stdout, stderr });
    });
  });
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

describe('500-Product Catalog, INR Currency & Migration Safety Suite', () => {
  it('Formats INR with exact Indian digit grouping', () => {
    assert.equal(formatCurrency(1299, 'INR'), '₹1,299');
    assert.equal(formatCurrency(12999, 'INR'), '₹12,999');
    assert.equal(formatCurrency(149999, 'INR'), '₹1,49,999');
  });

  it('Enforces dry-run read-only safety, DB confirmation guard, transaction requirement, and abort handling', async () => {
    const userEmail = `safety_user_${Date.now()}@trustcart.test`;
    const regUser = await apiFetch('/auth/register', {
      method: 'POST',
      body: { name: 'Safety Shopper', email: userEmail, password: pass },
    });
    const uid = regUser.data.data.user.id;

    // Seed custom category & custom-slug duplicate product to verify dedupe + dryRun accuracy
    const customCat = await Category.create({
      name: '  Electronics  ',
      slug: 'custom-electronics-slug',
      description: 'Pre-existing custom-slug category matching Electronics name',
    });
    const dupProd = await Product.create({
      name: '  Sony   WH-1000XM5 Wireless Noise-Canceling Headphones ',
      slug: 'custom-xm5-slug',
      brand: 'Sony',
      category: customCat._id,
      categoryName: customCat.name,
      description: 'Existing USD item with custom slug and normalized duplicate flagship name.',
      currentPrice: 328,
      originalPrice: 399,
      currency: 'USD',
      dataSource: 'sample',
    });
    await WishlistItem.create({
      user: uid,
      product: dupProd._id,
      targetPrice: 300,
      targetCurrency: 'USD',
    });

    const beforeCounts = {
      products: await Product.countDocuments(),
      categories: await Category.countDocuments(),
      auditLogs: await AuditLog.countDocuments(),
    };

    // 1. CLI without --confirm-db must fail before any write
    const noConfirm = await runUpgradeCli({ args: [] });
    assert.notEqual(noConfirm.code, 0);
    assert.match(noConfirm.stderr, /confirm-db/i);

    // 2. CLI with wrong --confirm-db name must fail
    const wrongConfirm = await runUpgradeCli({ args: ['--confirm-db=otherdb'] });
    assert.notEqual(wrongConfirm.code, 0);

    // 3. CLI with --confirm-db=trustcart against trustcart_catalog500_test must fail with DB mismatch
    const mismatchConfirm = await runUpgradeCli({ args: ['--confirm-db=trustcart'] });
    assert.notEqual(mismatchConfirm.code, 0);
    assert.match(mismatchConfirm.stderr, /Database mismatch/i);
    assert.equal((mismatchConfirm.stdout + mismatchConfirm.stderr).includes('mongodb://'), false);

    // 4. Service call with missing or mismatched expectedDbName must reject
    await assert.rejects(
      () => upgradeCatalogToInr500({ rate: 84.5 }),
      /Database confirmation required/i
    );
    await assert.rejects(
      () => upgradeCatalogToInr500({ rate: 84.5, expectedDbName: 'trustcart' }),
      /Database mismatch/i
    );

    // 5. CLI --dry-run must execute read-only, report projections, and leave DB unchanged
    const dryCli = await runUpgradeCli({ args: ['--dry-run'] });
    assert.equal(dryCli.code, 0, `Dry run failed: ${dryCli.stderr}`);
    assert.equal((dryCli.stdout + dryCli.stderr).includes('mongodb://'), false);
    const jsonLine = dryCli.stdout
      .split(/\r?\n/)
      .find((l) => l.startsWith('[CATALOG_UPGRADE_500]'));
    assert.ok(jsonLine, 'Expected [CATALOG_UPGRADE_500] JSON summary line');
    const dryReport = JSON.parse(jsonLine.replace('[CATALOG_UPGRADE_500]', '').trim());
    assert.equal(dryReport.dryRun, true);
    assert.equal(dryReport.dbName, TEST_DB_NAME);
    assert.equal(dryReport.convertedProducts, 1);
    assert.equal(dryReport.convertedWishlistItems, 1);
    assert.equal(dryReport.categoriesUpserted, 15); // 16 expanded minus custom-slug Electronics match
    assert.equal(dryReport.insertedProducts, 499); // 500 minus custom-slug normalized XM5 duplicate
    assert.equal(dryReport.skippedDuplicates, 1);
    assert.equal(dryReport.projectedTotalProducts, 500);

    assert.equal(await Product.countDocuments(), beforeCounts.products);
    assert.equal(await Category.countDocuments(), beforeCounts.categories);
    assert.equal(await AuditLog.countDocuments(), beforeCounts.auditLogs);
    assert.equal((await Product.findById(dupProd._id).lean()).currency, 'USD');

    // 6. Real write on non-transactional topology without test override must REFUSE (no silent fallback)
    await assert.rejects(
      () => upgradeCatalogToInr500({ rate: 84.5, expectedDbName: TEST_DB_NAME }),
      (err) => err.code === 'TRANSACTIONS_UNSUPPORTED'
    );

    // 7. Transaction failure handling: verify abort & cleanup when withTransaction throws
    let startedTx = false;
    let abortedTx = false;
    let endedSession = false;
    await assert.rejects(
      () =>
        upgradeCatalogToInr500({
          rate: 84.5,
          expectedDbName: TEST_DB_NAME,
          supportsTransactionsFn: async () => true,
          startSessionFn: async () => ({
            async withTransaction(fn) {
              startedTx = true;
              try {
                await fn();
              } catch (err) {
                abortedTx = true;
                throw err;
              }
            },
            async endSession() {
              endedSession = true;
            },
          }),
          _executeWritesFn: async () => {
            throw new Error('Simulated mid-migration write failure');
          },
        }),
      /Simulated mid-migration write failure/
    );
    assert.equal(startedTx, true);
    assert.equal(abortedTx, true);
    assert.equal(endedSession, true);

    // 8. Run actual upgrade with explicit test-topology opt-in: verify custom-slug dedupe works & no E11000
    const applied = await upgradeCatalogToInr500({
      rate: 84.5,
      expectedDbName: TEST_DB_NAME,
      allowNonTransactionalTestRun: true,
    });
    assert.equal(applied.convertedProducts, 1);
    assert.equal(applied.convertedWishlistItems, 1);
    assert.equal(applied.categoriesUpserted, 15);
    assert.equal(applied.insertedProducts, 499);
    assert.equal(applied.totalProducts, 500);

    // Verify existing custom-slug category & product were reused/converted without duplicates
    assert.equal(await Category.countDocuments(), 16);
    assert.equal(await Product.countDocuments(), 500);
    const convertedCustom = await Product.findById(dupProd._id).lean();
    assert.equal(convertedCustom.currency, 'INR');
    assert.equal(convertedCustom.currentPrice, 27716);
    assert.equal(convertedCustom.originalCurrency, 'USD');

    // Clean DB back before subsequent tests
    await Promise.all([
      User.deleteMany({}),
      WishlistItem.deleteMany({}),
      Product.deleteMany({}),
      Category.deleteMany({}),
      Review.deleteMany({}),
      Notification.deleteMany({}),
    ]);
  });

  it('Safely upgrades existing USD products & wishlist targets to INR, preserves IDs/users/reviews, never double-converts INR, and reaches 500 unique products idempotently', async () => {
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

    const firstRun = await upgradeCatalogToInr500({
      rate: 84.5,
      expectedDbName: TEST_DB_NAME,
      allowNonTransactionalTestRun: true,
    });
    assert.equal(firstRun.convertedProducts, 1);
    assert.equal(firstRun.convertedWishlistItems, 1);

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

    assert.ok(await Review.findById(existingReview._id));
    assert.ok(await User.findById(userId));

    const wishAfter = await WishlistItem.findOne({ user: userId, product: usdProduct._id }).lean();
    assert.equal(wishAfter.targetPrice, 7605);
    assert.equal(wishAfter.targetCurrency, 'INR');
    assert.equal(wishAfter.originalTargetPrice, 90);

    const inrCheck = await Product.findById(inrAlreadyProduct._id).lean();
    assert.equal(inrCheck.currentPrice, 1999);
    assert.equal(inrCheck.currency, 'INR');
    assert.equal(inrCheck.originalCurrency, '');

    // Re-run upgrade -> strictly idempotent (0 converted, 0 inserted)
    const secondRun = await upgradeCatalogToInr500({
      rate: 84.5,
      expectedDbName: TEST_DB_NAME,
      allowNonTransactionalTestRun: true,
    });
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
    assert.ok(notif.message.includes('₹7,000'));
    assert.equal(notif.message.includes('$'), false);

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

    const unreviewedCount = allProducts.filter((p) => p.reviewCount === 0 && p.averageRating === 0).length;
    assert.equal(unreviewedCount, 488);
    assert.equal(allProducts.filter((p) => p.reviewCount > 0).length, 12);

    // Product-specific curated images check across all 500 items
    const primaryImgs = new Set(allProducts.map((p) => p.images?.[0]).filter(Boolean));
    assert.ok(primaryImgs.size >= 200, `Expected >=200 distinct primary images across 500 products, got ${primaryImgs.size}`);
    assert.ok(allProducts.every((p) => Array.isArray(p.images) && p.images.length >= 1 && p.images[0].startsWith('https://')));

    const genericBookUrl = 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80';
    const stationeriesWithBookImg = allProducts.filter(
      (p) =>
        (p.name.includes('Calculator') || p.name.includes('Fountain Pen') || p.name.includes('Desk Organizer') || p.name.includes('Fineliner')) &&
        p.images[0] === genericBookUrl
    );
    assert.equal(stationeriesWithBookImg.length, 0, 'Calculators, pens, and desk organizers must not use generic book photos');
  });

  it('Safely syncs curated product-specific images onto stale sample records while preserving IDs, prices, reviews, and idempotency', async () => {
    const staleBookUrl = 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80';
    const calc = await Product.findOne({ name: /Scientific Graphing Calculator/i, dataSource: 'sample' });
    assert.ok(calc);
    const originalId = calc._id.toString();
    const originalPrice = calc.currentPrice;
    const expectedImages = [...calc.images];

    // Simulate legacy repeated image in DB prior to migration
    await Product.updateOne({ _id: calc._id }, { $set: { images: [staleBookUrl] } });

    const dry = await upgradeCatalogToInr500({
      rate: 84.5,
      dryRun: true,
      expectedDbName: TEST_DB_NAME,
    });
    assert.equal(dry.updatedProductImages, 1);
    assert.equal(dry.insertedProducts, 0);

    const applied = await upgradeCatalogToInr500({
      rate: 84.5,
      expectedDbName: TEST_DB_NAME,
      allowNonTransactionalTestRun: true,
    });
    assert.equal(applied.updatedProductImages, 1);
    assert.equal(applied.insertedProducts, 0);
    assert.equal(applied.totalProducts, 500);

    const refreshed = await Product.findById(originalId).lean();
    assert.equal(refreshed._id.toString(), originalId);
    assert.equal(refreshed.currentPrice, originalPrice);
    assert.deepEqual(refreshed.images, expectedImages);

    const secondPass = await upgradeCatalogToInr500({
      rate: 84.5,
      expectedDbName: TEST_DB_NAME,
      allowNonTransactionalTestRun: true,
    });
    assert.equal(secondPass.updatedProductImages, 0);
    assert.equal(secondPass.totalProducts, 500);
  });

  it('Supports 500-product pagination, category/availability filters, AI assistant INR discovery, and Super Admin import/export', async () => {
    const p1 = await apiFetch('/products?limit=24&page=1');
    assert.equal(p1.status, 200);
    assert.equal(p1.data.data.pagination.total, 500);
    assert.equal(p1.data.data.pagination.totalPages, 21);
    assert.equal(p1.data.data.products.length, 24);

    const shoesRes = await apiFetch('/products?category=shoes&availability=In%20Stock&limit=10');
    assert.equal(shoesRes.status, 200);
    assert.ok(shoesRes.data.data.products.length > 0);
    assert.ok(
      shoesRes.data.data.products.every(
        (p) => p.categoryName === 'Shoes' && p.availabilityStatus === 'In Stock'
      )
    );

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

    const overview = await apiFetch('/super-admin/overview', { token: superToken });
    assert.equal(overview.status, 200);
    assert.equal(overview.data.data.catalog.totalProducts, 500);
    assert.equal(overview.data.data.catalog.inrProductsCount, 500);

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
