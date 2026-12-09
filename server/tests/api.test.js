import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/trustcart_test';

const { connectDB, disconnectDB } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');
const { seedCatalogIfEmpty } = await import('../src/seeds/seed.js');
const { User } = await import('../src/models/User.js');

let server;
let baseUrl;

// Ephemeral test credentials generated per test run (no hardcoded passwords)
const userPass = `Pass_${crypto.randomBytes(6).toString('hex')}1!`;
const newPass = `New_${crypto.randomBytes(6).toString('hex')}2!`;
const userEmail = `shopper_${Date.now()}@trustcart.test`;
const adminEmail = `admin_${Date.now()}@trustcart.test`;

let userToken = '';
let adminToken = '';
let sampleProductId = '';
let secondProductId = '';
let createdReviewId = '';
let wishlistItemId = '';
let chatSessionId = '';
let createdCategoryId = '';
let createdProductId = '';

async function apiFetch(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

before(async () => {
  await connectDB('mongodb://127.0.0.1:27017/trustcart_test');
  await mongoose.connection.dropDatabase();
  await seedCatalogIfEmpty();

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

describe('TrustCart End-to-End API Suite', () => {
  it('Health & API docs endpoints respond cleanly', async () => {
    const health = await apiFetch('/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.success, true);
    assert.equal(health.data.data.database, 'connected');

    const docs = await apiFetch('/docs');
    assert.equal(docs.status, 200);
    assert.ok(docs.data.data.paths['/products']);
  });

  it('Module 1 & 10: Registration, Login, Profile, Forgot/Reset Password, RBAC', async () => {
    // Register shopper
    const reg = await apiFetch('/auth/register', {
      method: 'POST',
      body: { name: 'Test Shopper', email: userEmail, password: userPass },
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.data.data.token);
    userToken = reg.data.data.token;

    // Duplicate email rejected
    const dup = await apiFetch('/auth/register', {
      method: 'POST',
      body: { name: 'Dup User', email: userEmail, password: userPass },
    });
    assert.equal(dup.status, 409);

    // Invalid password rejected
    const badLogin = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email: userEmail, password: 'WrongPassword123' },
    });
    assert.equal(badLogin.status, 401);

    // Profile update
    const prof = await apiFetch('/auth/profile', {
      method: 'PATCH',
      token: userToken,
      body: { name: 'Updated Shopper', preferences: { priorities: ['price', 'battery'] } },
    });
    assert.equal(prof.status, 200);
    assert.equal(prof.data.data.user.name, 'Updated Shopper');

    // Forgot & Reset password flow
    const forgot = await apiFetch('/auth/forgot-password', {
      method: 'POST',
      body: { email: userEmail },
    });
    assert.equal(forgot.status, 200);
    assert.ok(forgot.data.devResetToken);

    const reset = await apiFetch('/auth/reset-password', {
      method: 'POST',
      body: { token: forgot.data.devResetToken, password: newPass },
    });
    assert.equal(reset.status, 200);

    // Login with new password
    const relogin = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email: userEmail, password: newPass },
    });
    assert.equal(relogin.status, 200);
    userToken = relogin.data.data.token;

    // Non-admin blocked from admin endpoint
    const forbidden = await apiFetch('/admin/analytics', { token: userToken });
    assert.equal(forbidden.status, 403);

    // Create admin user & elevate role directly in test DB
    const regAdmin = await apiFetch('/auth/register', {
      method: 'POST',
      body: { name: 'Test Admin', email: adminEmail, password: userPass },
    });
    assert.equal(regAdmin.status, 201);
    await User.updateOne({ email: adminEmail.toLowerCase() }, { $set: { role: 'admin' } });
    const adminLogin = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email: adminEmail, password: userPass },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.data.user.role, 'admin');
    adminToken = adminLogin.data.data.token;
  });

  it('Module 2 & 6: Product catalog, filters, detail, price intelligence, reviews', async () => {
    const list = await apiFetch('/products?limit=6&sort=rating_desc');
    assert.equal(list.status, 200);
    assert.equal(list.data.data.products.length, 6);
    assert.ok(list.data.data.pagination.total >= 12);

    sampleProductId = list.data.data.products[0]._id;
    secondProductId = list.data.data.products[1]._id;

    // Search filter + ReDoS regex escaping + invalid ObjectId handling
    const search = await apiFetch('/products?search=Sony');
    assert.equal(search.status, 200);
    assert.ok(search.data.data.products.some((p) => p.brand === 'Sony'));

    const redosSearch = await apiFetch(`/products?search=${encodeURIComponent('(((a+)+)+$')}`);
    assert.equal(redosSearch.status, 200);
    assert.equal(redosSearch.data.data.products.length, 0);

    const filtered = await apiFetch('/products?brand=Sony&minPrice=200&maxPrice=2000&minRating=3');
    assert.equal(filtered.status, 200);
    assert.ok(filtered.data.data.products.every((p) => p.brand === 'Sony' && p.currentPrice >= 200));

    const badId = await apiFetch('/products/not-a-valid-objectid');
    assert.equal(badId.status, 400);
    assert.equal(badId.data.error.code, 'INVALID_ID');

    // Detail + Price Intelligence
    const detail = await apiFetch(`/products/${sampleProductId}`);
    assert.equal(detail.status, 200);
    assert.ok(detail.data.data.product.name);

    const priceIntel = await apiFetch(`/products/${sampleProductId}/price-intelligence`);
    assert.equal(priceIntel.status, 200);
    assert.equal(priceIntel.data.data.dataSource, 'sample');
    assert.ok(priceIntel.data.data.lowestRecordedPrice <= priceIntel.data.data.highestRecordedPrice);

    // Add & flag review
    const addRev = await apiFetch(`/products/${sampleProductId}/reviews`, {
      method: 'POST',
      token: userToken,
      body: {
        rating: 5,
        title: 'Solid daily performer',
        comment: 'Tested for two weeks across travel and office work. Very reliable.',
        verifiedPurchase: true,
      },
    });
    assert.equal(addRev.status, 201);
    createdReviewId = addRev.data.data.review._id;

    const flag = await apiFetch(`/products/reviews/${createdReviewId}/flag`, {
      method: 'POST',
      token: userToken,
      body: { reason: 'Testing moderation queue' },
    });
    assert.equal(flag.status, 200);
    assert.equal(flag.data.data.review.moderationStatus, 'flagged');
  });

  it('Module 3: AI Review Analyzer runs, returns structured JSON, caches, and saves history', async () => {
    const first = await apiFetch(`/ai/reviews/${sampleProductId}/analyze`, {
      method: 'POST',
      token: userToken,
    });
    assert.equal(first.status, 200);
    assert.equal(first.data.data.fromCache, false);
    assert.ok(first.data.data.analysis.buyingVerdict.verdict);
    assert.ok(first.data.data.analysis.suspiciousPatterns.disclaimer.includes('do not prove'));

    const second = await apiFetch(`/ai/reviews/${sampleProductId}/analyze`, {
      method: 'POST',
      token: userToken,
    });
    assert.equal(second.status, 200);
    assert.equal(second.data.data.fromCache, true);

    const hist = await apiFetch(`/ai/reviews/${sampleProductId}/history`);
    assert.equal(hist.status, 200);
    assert.ok(hist.data.data.analyses.length >= 1);
  });

  it('Module 4: Product Comparison produces AI report and personalized winner', async () => {
    const comp = await apiFetch('/ai/compare', {
      method: 'POST',
      token: userToken,
      body: {
        productIds: [sampleProductId, secondProductId],
        priorities: ['price', 'rating'],
      },
    });
    assert.equal(comp.status, 200);
    assert.equal(comp.data.data.products.length, 2);
    assert.ok(comp.data.data.aiReport.winnerName);

    const hist = await apiFetch('/ai/compare/history', { token: userToken });
    assert.equal(hist.status, 200);
    assert.equal(hist.data.data.comparisons.length, 1);
  });

  it('Module 5: AI Shopping Assistant handles budget queries and conversation history', async () => {
    const chat = await apiFetch('/ai/assistant/chat', {
      method: 'POST',
      token: userToken,
      body: {
        message: 'Best headphones or laptop under $400',
        budgetMax: 400,
      },
    });
    assert.equal(chat.status, 200);
    assert.ok(chat.data.data.session._id);
    assert.equal(chat.data.data.session.messages.length, 2);
    chatSessionId = chat.data.data.session._id;

    const sessions = await apiFetch('/ai/assistant/sessions', { token: userToken });
    assert.equal(sessions.status, 200);
    assert.equal(sessions.data.data.sessions.length, 1);

    const del = await apiFetch(`/ai/assistant/sessions/${chatSessionId}`, {
      method: 'DELETE',
      token: userToken,
    });
    assert.equal(del.status, 200);
  });

  it('Module 7 & 8: Wishlist target price alerts, notifications, and User Dashboard', async () => {
    const prodRes = await apiFetch(`/products/${sampleProductId}`);
    const currentPrice = prodRes.data.data.product.currentPrice;
    const targetPrice = Math.max(10, currentPrice - 15);

    const wish = await apiFetch('/wishlist', {
      method: 'POST',
      token: userToken,
      body: { productId: sampleProductId, targetPrice, notifyOnDrop: true },
    });
    assert.equal(wish.status, 201);
    wishlistItemId = wish.data.data.item._id;

    // Admin drops price below targetPrice -> should trigger price_drop notification
    const dropRes = await apiFetch(`/products/${sampleProductId}`, {
      method: 'PATCH',
      token: adminToken,
      body: { currentPrice: Math.max(5, targetPrice - 5) },
    });
    assert.equal(dropRes.status, 200);
    assert.ok(dropRes.data.data.alertsTriggered >= 1);

    const notifs = await apiFetch('/notifications', { token: userToken });
    assert.equal(notifs.status, 200);
    assert.ok(notifs.data.data.notifications.some((n) => n.type === 'price_drop'));

    const markAll = await apiFetch('/notifications/read-all', {
      method: 'PATCH',
      token: userToken,
    });
    assert.equal(markAll.status, 200);

    const dash = await apiFetch('/dashboard', { token: userToken });
    assert.equal(dash.status, 200);
    assert.equal(dash.data.data.stats.savedProductsCount, 1);
    assert.ok(dash.data.data.stats.aiAnalysesCount >= 1);

    const removeWish = await apiFetch(`/wishlist/${wishlistItemId}`, {
      method: 'DELETE',
      token: userToken,
    });
    assert.equal(removeWish.status, 200);
  });

  it('Module 9: Admin Dashboard CRUD, moderation, and analytics', async () => {
    const analytics = await apiFetch('/admin/analytics', { token: adminToken });
    assert.equal(analytics.status, 200);
    assert.ok(analytics.data.data.overview.totalProducts >= 12);
    assert.ok(analytics.data.data.overview.flaggedReviewsCount >= 1);

    const cat = await apiFetch('/admin/categories', {
      method: 'POST',
      token: adminToken,
      body: { name: 'Smart Home Hubs', description: 'Connected home controllers' },
    });
    assert.equal(cat.status, 201);
    createdCategoryId = cat.data.data.category._id;

    const prod = await apiFetch('/products', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'TrustCart Test Hub Pro',
        brand: 'TrustTech',
        categoryId: createdCategoryId,
        description: 'Matter-compatible smart home controller for integration tests.',
        currentPrice: 129,
        originalPrice: 149,
        dataSource: 'admin_curated',
      },
    });
    assert.equal(prod.status, 201);
    createdProductId = prod.data.data.product._id;

    const mod = await apiFetch(`/admin/reviews/${createdReviewId}/moderate`, {
      method: 'PATCH',
      token: adminToken,
      body: { moderationStatus: 'approved' },
    });
    assert.equal(mod.status, 200);
    assert.equal(mod.data.data.review.moderationStatus, 'approved');

    // Clean up created product then category
    const delProd = await apiFetch(`/products/${createdProductId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(delProd.status, 200);

    const delCat = await apiFetch(`/admin/categories/${createdCategoryId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(delCat.status, 200);
  });
});
