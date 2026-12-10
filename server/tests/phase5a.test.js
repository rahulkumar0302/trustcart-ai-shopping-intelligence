import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/trustcart_phase5a_test';

const { connectDB, disconnectDB } = await import('../src/config/db.js');
const { env } = await import('../src/config/env.js');
const { createApp } = await import('../src/app.js');
const { errorHandler } = await import('../src/middleware/errorHandler.js');
const { seedCatalogIfEmpty } = await import('../src/seeds/seed.js');
const { User } = await import('../src/models/User.js');
const { AuditLog } = await import('../src/models/AuditLog.js');
const { Subscription } = await import('../src/models/Subscription.js');
const { protect, requireRole, signAuthToken } = await import('../src/middleware/auth.js');
const {
  logAuditEvent,
  revokeUserSessions,
  sanitizeAuditMetadata,
} = await import('../src/services/auditService.js');

let server;
let baseUrl;
let rbacServer;
let rbacBaseUrl;

const pass = `P5a_${crypto.randomBytes(6).toString('hex')}1!`;
const shopperEmail = `p5a_user_${Date.now()}@trustcart.test`;
const adminEmail = `p5a_admin_${Date.now()}@trustcart.test`;
const superEmail = `p5a_super_${Date.now()}@trustcart.test`;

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
  await connectDB('mongodb://127.0.0.1:27017/trustcart_phase5a_test');
  await mongoose.connection.dropDatabase();
  await seedCatalogIfEmpty();
  await Subscription.syncIndexes();
  await User.syncIndexes();
  await AuditLog.syncIndexes();

  const app = createApp();

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}/api`;
      resolve();
    });
  });

  // Dedicated Express instance testing protect + requireRole('super_admin') over HTTP
  const rbacApp = express();
  rbacApp.get('/super-only', protect, requireRole('super_admin'), (req, res) => {
    res.json({ success: true, data: { role: req.user.role, id: req.user._id.toString() } });
  });
  rbacApp.use(errorHandler);
  await new Promise((resolve) => {
    rbacServer = rbacApp.listen(0, () => {
      const addr = rbacServer.address();
      rbacBaseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  if (rbacServer) {
    await new Promise((resolve) => rbacServer.close(resolve));
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.dropDatabase();
  await disconnectDB();
});

describe('Phase 5A: Backend Foundation & Security', () => {
  it('Supports existing user & admin roles plus super_admin RBAC hierarchy isolation', async () => {
    const regUser = await apiFetch('/auth/register', {
      method: 'POST',
      body: { name: 'P5A Shopper', email: shopperEmail, password: pass },
    });
    assert.equal(regUser.status, 201);
    assert.equal(regUser.data.data.user.planTier, 'free');
    assert.equal(regUser.data.data.user.aiMonthlyQuota, 50);

    const regAdmin = await apiFetch('/auth/register', {
      method: 'POST',
      body: { name: 'P5A Admin', email: adminEmail, password: pass },
    });
    assert.equal(regAdmin.status, 201);
    await User.updateOne({ email: adminEmail }, { $set: { role: 'admin' } });

    const regSuper = await apiFetch('/auth/register', {
      method: 'POST',
      body: { name: 'P5A Super Admin', email: superEmail, password: pass },
    });
    assert.equal(regSuper.status, 201);
    await User.updateOne({ email: superEmail }, { $set: { role: 'super_admin' } });

    const [userLogin, adminLogin, superLogin] = await Promise.all([
      apiFetch('/auth/login', { method: 'POST', body: { email: shopperEmail, password: pass } }),
      apiFetch('/auth/login', { method: 'POST', body: { email: adminEmail, password: pass } }),
      apiFetch('/auth/login', { method: 'POST', body: { email: superEmail, password: pass } }),
    ]);

    const userToken = userLogin.data.data.token;
    const adminToken = adminLogin.data.data.token;
    const superToken = superLogin.data.data.token;

    // 1. Existing admin endpoint accepts admin and super_admin, blocks user
    assert.equal((await apiFetch('/admin/analytics', { token: userToken })).status, 403);
    assert.equal((await apiFetch('/admin/analytics', { token: adminToken })).status, 200);
    assert.equal((await apiFetch('/admin/analytics', { token: superToken })).status, 200);

    // 2. Super-admin-only authorization accepts super_admin and rejects standard admin & user
    const checkSuperOnly = async (tok) => {
      const res = await fetch(`${rbacBaseUrl}/super-only`, {
        headers: tok ? { Authorization: `Bearer ${tok}` } : {},
      });
      return { status: res.status, data: await res.json().catch(() => ({})) };
    };
    assert.equal((await checkSuperOnly(userToken)).status, 403);
    assert.equal((await checkSuperOnly(adminToken)).status, 403);
    const superCheck = await checkSuperOnly(superToken);
    assert.equal(superCheck.status, 200);
    assert.equal(superCheck.data.data.role, 'super_admin');

    // 3. Standard admin cannot elevate self/user to super_admin or modify super_admin
    const shopperId = userLogin.data.data.user.id;
    const superId = superLogin.data.data.user.id;

    const promoteAttempt = await apiFetch(`/admin/users/${shopperId}`, {
      method: 'PATCH',
      token: adminToken,
      body: { role: 'super_admin' },
    });
    assert.equal(promoteAttempt.status, 403);

    const modifySuperAttempt = await apiFetch(`/admin/users/${superId}`, {
      method: 'PATCH',
      token: adminToken,
      body: { isActive: false },
    });
    assert.equal(modifySuperAttempt.status, 403);

    // 4. Last active super_admin cannot demote itself
    const demoteLastSuper = await apiFetch(`/admin/users/${superId}`, {
      method: 'PATCH',
      token: superToken,
      body: { role: 'admin' },
    });
    assert.equal(demoteLastSuper.status, 400);
    assert.equal(demoteLastSuper.data.error.code, 'LAST_SUPER_ADMIN');
  });

  it('Validates tokenVersion against DB, preserves legacy JWTs (version 0), and rejects revoked or disabled sessions', async () => {
    const userDoc = await User.findOne({ email: shopperEmail });
    assert.equal(userDoc.tokenVersion, 0);

    // Newly issued JWT contains tokenVersion claim = 0
    const modernToken = signAuthToken(userDoc);
    const modernDecoded = jwt.verify(modernToken, env.jwtSecret);
    assert.equal(modernDecoded.tokenVersion, 0);
    assert.equal((await apiFetch('/auth/me', { token: modernToken })).status, 200);

    // Legacy JWT without tokenVersion claim remains compatible when DB tokenVersion is 0
    const legacyToken = jwt.sign(
      { sub: userDoc._id.toString(), role: userDoc.role },
      env.jwtSecret,
      { expiresIn: '1h' }
    );
    assert.equal(jwt.decode(legacyToken).tokenVersion, undefined);
    assert.equal((await apiFetch('/auth/me', { token: legacyToken })).status, 200);

    // Incrementing tokenVersion via revokeUserSessions invalidates both prior tokens
    const adminDoc = await User.findOne({ email: adminEmail });
    await revokeUserSessions({ targetUser: userDoc, actor: adminDoc, reason: 'security_test' });
    assert.equal((await apiFetch('/auth/me', { token: modernToken })).status, 401);
    assert.equal((await apiFetch('/auth/me', { token: legacyToken })).status, 401);

    // Fresh login receives tokenVersion = 1 and works
    const freshLogin = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email: shopperEmail, password: pass },
    });
    assert.equal(freshLogin.status, 200);
    const freshToken = freshLogin.data.data.token;
    assert.equal(jwt.verify(freshToken, env.jwtSecret).tokenVersion, 1);
    assert.equal((await apiFetch('/auth/me', { token: freshToken })).status, 200);

    // Deactivating user still blocks valid tokenVersion JWT
    const adminLogin = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email: adminEmail, password: pass },
    });
    const disableRes = await apiFetch(`/admin/users/${userDoc._id.toString()}`, {
      method: 'PATCH',
      token: adminLogin.data.data.token,
      body: { isActive: false },
    });
    assert.equal(disableRes.status, 200);
    assert.equal((await apiFetch('/auth/me', { token: freshToken })).status, 403);

    // Re-enable user afterward
    await apiFetch(`/admin/users/${userDoc._id.toString()}`, {
      method: 'PATCH',
      token: adminLogin.data.data.token,
      body: { isActive: true },
    });
  });

  it('Persists append-only AuditLog entries and strips sensitive metadata fields', async () => {
    const failedLogin = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email: shopperEmail, password: 'WrongPassword99!' },
    });
    assert.equal(failedLogin.status, 401);

    const actions = await AuditLog.distinct('action');
    assert.ok(actions.includes('AUTH_REGISTER'));
    assert.ok(actions.includes('AUTH_LOGIN_SUCCESS'));
    assert.ok(actions.includes('AUTH_LOGIN_FAILED'));
    assert.ok(actions.includes('USER_SESSIONS_REVOKED'));
    assert.ok(actions.includes('USER_STATUS_CHANGED'));

    // Verify metadata sanitization strips sensitive keys and secret-like values
    const sanitized = sanitizeAuditMetadata({
      password: 'should_not_appear',
      passwordHash: '$2a$12$abcdef',
      jwtSecret: 'secret_value',
      apiKey: 'AIzaSyFakeSecretValue12345678901234567890',
      authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9',
      nested: {
        token: 'abc',
        note: 'Bearer super_secret_token_here',
        safeField: 'allowed_value',
      },
    });

    assert.equal(sanitized.password, undefined);
    assert.equal(sanitized.passwordHash, undefined);
    assert.equal(sanitized.jwtSecret, undefined);
    assert.equal(sanitized.apiKey, undefined);
    assert.equal(sanitized.authorization, undefined);
    assert.equal(sanitized.nested.token, undefined);
    assert.equal(sanitized.nested.note, '[REDACTED]');
    assert.equal(sanitized.nested.safeField, 'allowed_value');

    await logAuditEvent({
      action: 'TEST_SANITIZE_CHECK',
      actorEmail: shopperEmail,
      actorRole: 'user',
      summary: 'Sanitization verification',
      metadata: {
        password: 'leak_attempt',
        safeContext: 'ok',
      },
    });
    const stored = await AuditLog.findOne({ action: 'TEST_SANITIZE_CHECK' }).lean();
    assert.equal(stored.metadata.password, undefined);
    assert.equal(stored.metadata.safeContext, 'ok');

    // Append-only enforcement rejects updateOne / deleteOne
    await assert.rejects(
      () => AuditLog.updateOne({ _id: stored._id }, { $set: { summary: 'tampered' } }),
      /append-only/i
    );
    await assert.rejects(() => AuditLog.deleteOne({ _id: stored._id }), /append-only/i);
  });

  it('Enforces Subscription schema defaults, unique user constraint, and does not auto-create subscriptions for existing users', async () => {
    const existingSubsCount = await Subscription.countDocuments();
    assert.equal(existingSubsCount, 0);

    const userDoc = await User.findOne({ email: shopperEmail });
    const created = await Subscription.create({
      user: userDoc._id,
      notes: '  <script>Manual QA</script>  ',
    });

    assert.equal(created.tier, 'free');
    assert.equal(created.billingStatus, 'unconfigured');
    assert.equal(created.provider, 'none');
    assert.equal(created.monthlyAiLimit, 50);
    assert.equal(created.notes, 'scriptManual QA/script');

    await assert.rejects(
      () => Subscription.create({ user: userDoc._id, tier: 'pro' }),
      /duplicate key|E11000/i
    );
  });
});
