import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/trustcart_amazon_test';

const { connectDB, disconnectDB } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');
const { seedCatalogIfEmpty } = await import('../src/seeds/seed.js');
const { User } = await import('../src/models/User.js');
const { Product } = await import('../src/models/Product.js');
const { amazonCreatorsService } = await import('../src/services/amazonCreatorsService.js');

let server;
let baseUrl;
let userToken = '';
let adminToken = '';

const pass = `AmzPass_${crypto.randomBytes(6).toString('hex')}1!`;
const userEmail = `amz_user_${Date.now()}@trustcart.test`;
const adminEmail = `amz_admin_${Date.now()}@trustcart.test`;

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

const sampleAmazonItem = {
  asin: 'B09XS7JWHH',
  detailPageURL: 'https://www.amazon.in/dp/B09XS7JWHH?tag=test-21',
  images: {
    primary: {
      large: { url: 'https://m.media-amazon.com/images/I/mock-xm5.jpg' },
    },
    variants: [{ medium: { url: 'https://m.media-amazon.com/images/I/mock-xm5-side.jpg' } }],
  },
  itemInfo: {
    title: { displayValue: 'Sony WH-1000XM5 Wireless Headphones (India)' },
    byLineInfo: { brand: { displayValue: 'Sony' } },
    features: {
      displayValues: ['30-hour battery life', 'Industry-leading ANC', 'Multipoint Bluetooth'],
    },
    classifications: { productGroup: { displayValue: 'Electronics' } },
  },
  offersV2: {
    listings: [
      {
        isBuyBoxWinner: true,
        price: {
          money: { amount: 26990, currency: 'INR', displayAmount: '₹26,990.00' },
          savingBasis: { money: { amount: 34990, currency: 'INR' } },
        },
        availability: { type: 'Now', message: 'In stock.' },
        merchantInfo: { name: 'Appario Retail Private Ltd' },
      },
    ],
  },
  customerReviews: {
    count: 1420,
    starRating: { value: 4.5 },
  },
};

before(async () => {
  await connectDB('mongodb://127.0.0.1:27017/trustcart_amazon_test');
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

  const regUser = await apiFetch('/auth/register', {
    method: 'POST',
    body: { name: 'Amazon QA User', email: userEmail, password: pass },
  });
  userToken = regUser.data.data.token;

  await apiFetch('/auth/register', {
    method: 'POST',
    body: { name: 'Amazon QA Admin', email: adminEmail, password: pass },
  });
  await User.updateOne({ email: adminEmail.toLowerCase() }, { $set: { role: 'admin' } });
  const loginAdmin = await apiFetch('/auth/login', {
    method: 'POST',
    body: { email: adminEmail, password: pass },
  });
  adminToken = loginAdmin.data.data.token;
});

after(async () => {
  amazonCreatorsService.resetForTest();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.dropDatabase();
  await disconnectDB();
});

describe('Amazon India Creators API Backend Integration (Mocked)', () => {
  it('Reports unconfigured status and rejects calls cleanly when credentials are missing', async () => {
    amazonCreatorsService.resetForTest();

    const statusRes = await apiFetch('/products/amazon/status');
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.data.data.enabled, false);
    assert.equal(statusRes.data.data.marketplace, 'www.amazon.in');

    // Unauthenticated requests blocked by protect middleware
    const unauth = await apiFetch('/products/amazon/search?keywords=headphones');
    assert.equal(unauth.status, 401);

    // Authenticated request without Amazon credentials returns 503 AMAZON_NOT_CONFIGURED
    const missingCreds = await apiFetch('/products/amazon/search?keywords=headphones', {
      token: userToken,
    });
    assert.equal(missingCreds.status, 503);
    assert.equal(missingCreds.data.error.code, 'AMAZON_NOT_CONFIGURED');

    const missingItem = await apiFetch('/products/amazon/items/B09XS7JWHH', {
      token: userToken,
    });
    assert.equal(missingItem.status, 503);
    assert.equal(missingItem.data.error.code, 'AMAZON_NOT_CONFIGURED');
  });

  it('Validates search keywords and ASIN params strictly', async () => {
    const shortKw = await apiFetch('/products/amazon/search?keywords=a', { token: userToken });
    assert.equal(shortKw.status, 400);
    assert.equal(shortKw.data.error.code, 'VALIDATION_ERROR');

    const badAsin = await apiFetch('/products/amazon/items/BAD_ASIN', { token: userToken });
    assert.equal(badAsin.status, 400);
    assert.equal(badAsin.data.error.code, 'VALIDATION_ERROR');
  });

  it('Normalizes mocked SearchItems & GetItems responses, caches results, and supports Admin import without breaking sample products', async () => {
    let searchCalls = 0;
    let getItemsCalls = 0;

    amazonCreatorsService.setTestOverrides({
      minIntervalMs: 0,
      configOverride: {
        credentialId: 'mock-id',
        credentialSecret: 'mock-secret',
        partnerTag: 'trustcart-21',
        marketplace: 'www.amazon.in',
        version: '3.2',
        cacheTtlSeconds: 3600,
      },
      apiOverride: {
        async searchItems(marketplace, reqContent) {
          searchCalls += 1;
          assert.equal(marketplace, 'www.amazon.in');
          assert.equal(reqContent.partnerTag, 'trustcart-21');
          return {
            searchResult: {
              totalResultCount: 1,
              searchURL: 'https://www.amazon.in/s?k=sony&tag=trustcart-21',
              items: [sampleAmazonItem],
            },
          };
        },
        async getItems(marketplace, reqContent) {
          getItemsCalls += 1;
          assert.equal(marketplace, 'www.amazon.in');
          assert.deepEqual(reqContent.itemIds, ['B09XS7JWHH']);
          return {
            itemsResult: {
              items: [sampleAmazonItem],
            },
          };
        },
      },
    });

    // SearchItems live call
    const s1 = await apiFetch('/products/amazon/search?keywords=Sony%20XM5', { token: userToken });
    assert.equal(s1.status, 200);
    assert.equal(s1.data.data.fromCache, false);
    assert.equal(s1.data.data.items.length, 1);
    assert.equal(s1.data.data.items[0].asin, 'B09XS7JWHH');
    assert.equal(s1.data.data.items[0].currentPrice, 26990);
    assert.equal(s1.data.data.items[0].currency, 'INR');
    assert.equal(s1.data.data.items[0].affiliateUrl, 'https://www.amazon.in/dp/B09XS7JWHH?tag=test-21');
    assert.equal(s1.data.data.items[0].dataSource, 'live');
    assert.equal(searchCalls, 1);

    // SearchItems cached call
    const s2 = await apiFetch('/products/amazon/search?keywords=Sony%20XM5', { token: userToken });
    assert.equal(s2.status, 200);
    assert.equal(s2.data.data.fromCache, true);
    assert.equal(searchCalls, 1);

    // GetItems live call
    const g1 = await apiFetch('/products/amazon/items/b09xs7jwhh', { token: userToken });
    assert.equal(g1.status, 200);
    assert.equal(g1.data.data.item.asin, 'B09XS7JWHH');
    assert.equal(g1.data.data.item.availabilityStatus, 'In stock.');
    assert.equal(getItemsCalls, 1);

    // Non-admin blocked from importing
    const forbiddenImport = await apiFetch('/products/amazon/items/B09XS7JWHH/import', {
      method: 'POST',
      token: userToken,
    });
    assert.equal(forbiddenImport.status, 403);

    // Admin imports live Amazon.in product
    const imported = await apiFetch('/products/amazon/items/B09XS7JWHH/import', {
      method: 'POST',
      token: adminToken,
    });
    assert.equal(imported.status, 201);
    assert.equal(imported.data.data.product.asin, 'B09XS7JWHH');
    assert.equal(imported.data.data.product.externalProvider, 'amazon_in');
    assert.equal(imported.data.data.product.currency, 'INR');

    // Existing sample catalog (500 INR items) remains intact
    const sampleCount = await Product.countDocuments({ dataSource: 'sample' });
    assert.equal(sampleCount, 500);
  });

  it('Handles OAuth/authentication errors without exposing secrets', async () => {
    amazonCreatorsService.setTestOverrides({
      minIntervalMs: 0,
      configOverride: {
        credentialId: 'bad-client-id',
        credentialSecret: 'super-secret-value-must-never-leak',
        partnerTag: 'trustcart-21',
        marketplace: 'www.amazon.in',
        version: '3.2',
      },
      apiOverride: {
        async searchItems() {
          const err = new Error('UnauthorizedException: Bearer super-secret-token-xyz invalid');
          err.status = 401;
          throw err;
        },
      },
    });

    const authErr = await apiFetch('/products/amazon/search?keywords=laptop', { token: userToken });
    assert.equal(authErr.status, 502);
    assert.equal(authErr.data.error.code, 'AMAZON_AUTH_FAILED');
    const serialized = JSON.stringify(authErr.data);
    assert.ok(!serialized.includes('super-secret-value-must-never-leak'));
    assert.ok(!serialized.includes('super-secret-token-xyz'));
  });

  it('Handles upstream throttling errors and enforces outbound request spacing', async () => {
    // 1. Upstream 429 ThrottleException mapping
    amazonCreatorsService.setTestOverrides({
      minIntervalMs: 0,
      configOverride: {
        credentialId: 'id',
        credentialSecret: 'sec',
        partnerTag: 'trustcart-21',
        marketplace: 'www.amazon.in',
        version: '3.2',
      },
      apiOverride: {
        async getItems() {
          const err = new Error('TooManyRequests: ThrottleException');
          err.status = 429;
          throw err;
        },
      },
    });

    const throttled = await apiFetch('/products/amazon/items/B09XS7JWHH', { token: userToken });
    assert.equal(throttled.status, 429);
    assert.equal(throttled.data.error.code, 'AMAZON_THROTTLED');

    // 2. Outbound queue spacing test (>= 120ms between consecutive non-cached calls)
    const callTimestamps = [];
    amazonCreatorsService.setTestOverrides({
      minIntervalMs: 120,
      configOverride: {
        credentialId: 'id',
        credentialSecret: 'sec',
        partnerTag: 'trustcart-21',
        marketplace: 'www.amazon.in',
        version: '3.2',
      },
      apiOverride: {
        async searchItems() {
          callTimestamps.push(Date.now());
          return { searchResult: { totalResultCount: 0, items: [] } };
        },
      },
    });

    await Promise.all([
      apiFetch('/products/amazon/search?keywords=phone1', { token: userToken }),
      apiFetch('/products/amazon/search?keywords=phone2', { token: userToken }),
    ]);

    assert.equal(callTimestamps.length, 2);
    assert.ok(callTimestamps[1] - callTimestamps[0] >= 100);
  });
});
