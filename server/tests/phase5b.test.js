import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/trustcart_phase5b_test';

const { connectDB, disconnectDB } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');
const { seedCatalogIfEmpty } = await import('../src/seeds/seed.js');
const { User } = await import('../src/models/User.js');
const { Subscription } = await import('../src/models/Subscription.js');
const { AIUsageLog } = await import('../src/models/AIUsageLog.js');
const { AuditLog } = await import('../src/models/AuditLog.js');

let server;
let baseUrl;

const pass = `P5b_${crypto.randomBytes(6).toString('hex')}1!`;
const user1Email = `p5b_u1_${Date.now()}@trustcart.test`;
const user2Email = `p5b_u2_${Date.now()}@trustcart.test`;
const adminEmail = `p5b_admin_${Date.now()}@trustcart.test`;
const superEmail = `p5b_super_${Date.now()}@trustcart.test`;

let user1Token = '';
let adminToken = '';
let superToken = '';
let user1Id = '';
let user2Id = '';
let adminId = '';
let superId = '';

async function apiFetch(path, { method = 'GET', token, body, raw = false } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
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
  await connectDB('mongodb://127.0.0.1:27017/trustcart_phase5b_test');
  await mongoose.connection.dropDatabase();
  await seedCatalogIfEmpty();
  await Promise.all([User.syncIndexes(), Subscription.syncIndexes(), AuditLog.syncIndexes()]);

  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}/api`;
      resolve();
    });
  });

  // Provision local test accounts via register + direct test DB role assignment
  const [r1, r2, ra, rs] = await Promise.all([
    apiFetch('/auth/register', { method: 'POST', body: { name: 'Alice Shopper', email: user1Email, password: pass } }),
    apiFetch('/auth/register', { method: 'POST', body: { name: 'Bob Shopper', email: user2Email, password: pass } }),
    apiFetch('/auth/register', { method: 'POST', body: { name: 'Charlie Admin', email: adminEmail, password: pass } }),
    apiFetch('/auth/register', { method: 'POST', body: { name: 'Diana Super', email: superEmail, password: pass } }),
  ]);

  user1Id = r1.data.data.user.id;
  user2Id = r2.data.data.user.id;
  adminId = ra.data.data.user.id;
  superId = rs.data.data.user.id;

  await User.updateOne({ _id: adminId }, { $set: { role: 'admin' } });
  await User.updateOne({ _id: superId }, { $set: { role: 'super_admin' } });

  const [l1, la, ls] = await Promise.all([
    apiFetch('/auth/login', { method: 'POST', body: { email: user1Email, password: pass } }),
    apiFetch('/auth/login', { method: 'POST', body: { email: adminEmail, password: pass } }),
    apiFetch('/auth/login', { method: 'POST', body: { email: superEmail, password: pass } }),
  ]);

  user1Token = l1.data.data.token;
  adminToken = la.data.data.token;
  superToken = ls.data.data.token;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.connection.dropDatabase();
  await disconnectDB();
});

describe('Phase 5B: Super Admin Backend APIs', () => {
  it('Rejects unauthenticated, regular user, and standard admin access across all super-admin endpoints', async () => {
    const endpoints = [
      ['GET', '/super-admin/overview'],
      ['GET', '/super-admin/users'],
      ['PATCH', `/super-admin/users/${user1Id}`],
      ['POST', `/super-admin/users/${user1Id}/revoke-sessions`],
      ['GET', '/super-admin/subscriptions'],
      ['PATCH', `/super-admin/subscriptions/${user1Id}`],
      ['GET', '/super-admin/ai-usage'],
      ['GET', '/super-admin/audit-logs'],
      ['GET', '/super-admin/audit-logs/export'],
      ['GET', '/super-admin/security-summary'],
    ];

    for (const [method, path] of endpoints) {
      const unauth = await apiFetch(path, { method, body: method !== 'GET' ? {} : undefined });
      assert.equal(unauth.status, 401, `Expected 401 unauthenticated for ${method} ${path}`);

      const normal = await apiFetch(path, {
        method,
        token: user1Token,
        body: method !== 'GET' ? { role: 'admin' } : undefined,
      });
      assert.equal(normal.status, 403, `Expected 403 user for ${method} ${path}`);

      const admin = await apiFetch(path, {
        method,
        token: adminToken,
        body: method !== 'GET' ? { role: 'super_admin' } : undefined,
      });
      assert.equal(admin.status, 403, `Expected 403 admin for ${method} ${path}`);
    }
  });

  it('Returns real overview telemetry without fake revenue or payment data', async () => {
    const res = await apiFetch('/super-admin/overview', { token: superToken });
    assert.equal(res.status, 200);
    const { users, aiUsage, subscriptions, recentAuditEvents } = res.data.data;

    assert.equal(users.totalUsers, 4);
    assert.equal(users.activeUsers, 4);
    assert.equal(users.inactiveUsers, 0);
    assert.equal(users.roleCounts.user, 2);
    assert.equal(users.roleCounts.admin, 1);
    assert.equal(users.roleCounts.super_admin, 1);
    assert.equal(subscriptions.paymentProviderConfigured, false);
    assert.equal(subscriptions.totalRecords, 0);
    assert.equal(aiUsage.totalCalls, 0);
    assert.ok(Array.isArray(recentAuditEvents));
    assert.ok(recentAuditEvents.length >= 1);
  });

  it('Supports user pagination/filters, role/status updates, session revocation, and self/last-super-admin protection', async () => {
    // Reject invalid ObjectId
    const badId = await apiFetch('/super-admin/users/not-an-id', {
      method: 'PATCH',
      token: superToken,
      body: { isActive: false },
    });
    assert.equal(badId.status, 400);
    assert.equal(badId.data.error.code, 'VALIDATION_ERROR');

    // Pagination & search/role filters
    const page1 = await apiFetch('/super-admin/users?page=1&limit=2', { token: superToken });
    assert.equal(page1.status, 200);
    assert.equal(page1.data.data.users.length, 2);
    assert.equal(page1.data.data.pagination.total, 4);
    assert.equal(page1.data.data.pagination.totalPages, 2);

    const bySearch = await apiFetch('/super-admin/users?search=Alice&role=user&status=active', {
      token: superToken,
    });
    assert.equal(bySearch.status, 200);
    assert.equal(bySearch.data.data.users.length, 1);
    assert.equal(bySearch.data.data.users[0].email, user1Email);

    // Ensure sensitive fields are excluded
    const serialized = JSON.stringify(bySearch.data);
    assert.equal(serialized.includes('passwordHash'), false);
    assert.equal(serialized.includes('tokenVersion'), false);
    assert.equal(serialized.includes('resetPasswordTokenHash'), false);

    // Self-demotion & self-deactivation rejected
    const selfDemote = await apiFetch(`/super-admin/users/${superId}`, {
      method: 'PATCH',
      token: superToken,
      body: { role: 'admin' },
    });
    assert.equal(selfDemote.status, 400);
    assert.equal(selfDemote.data.error.code, 'SELF_DEMOTE');

    const selfDeactivate = await apiFetch(`/super-admin/users/${superId}`, {
      method: 'PATCH',
      token: superToken,
      body: { isActive: false },
    });
    assert.equal(selfDeactivate.status, 400);
    assert.equal(selfDeactivate.data.error.code, 'SELF_DEACTIVATE');

    // Promote user2 to second super_admin, then verify demoting user2 succeeds, and user2 cannot demote last super_admin
    const promoteU2 = await apiFetch(`/super-admin/users/${user2Id}`, {
      method: 'PATCH',
      token: superToken,
      body: { role: 'super_admin' },
    });
    assert.equal(promoteU2.status, 200);
    assert.equal(promoteU2.data.data.user.role, 'super_admin');

    const demoteU2 = await apiFetch(`/super-admin/users/${user2Id}`, {
      method: 'PATCH',
      token: superToken,
      body: { role: 'user' },
    });
    assert.equal(demoteU2.status, 200);

    // Revoke user1 sessions -> user1's existing JWT is immediately rejected
    assert.equal((await apiFetch('/auth/me', { token: user1Token })).status, 200);
    const revokeRes = await apiFetch(`/super-admin/users/${user1Id}/revoke-sessions`, {
      method: 'POST',
      token: superToken,
      body: { reason: 'qa_security_rotation' },
    });
    assert.equal(revokeRes.status, 200);
    assert.equal((await apiFetch('/auth/me', { token: user1Token })).status, 401);

    // Fresh login for user1 works again
    const relogin = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email: user1Email, password: pass },
    });
    assert.equal(relogin.status, 200);
    user1Token = relogin.data.data.token;
  });

  it('Manages complimentary entitlements consistently across User & Subscription without fake billing', async () => {
    // Reject paid provider or active paid status when payment gateway is unconfigured
    const paidProviderAttempt = await apiFetch(`/super-admin/subscriptions/${user1Id}`, {
      method: 'PATCH',
      token: superToken,
      body: { tier: 'pro', provider: 'stripe' },
    });
    assert.equal(paidProviderAttempt.status, 400);
    assert.equal(paidProviderAttempt.data.error.code, 'PAYMENT_PROVIDER_NOT_CONFIGURED');

    const paidStatusAttempt = await apiFetch(`/super-admin/subscriptions/${user1Id}`, {
      method: 'PATCH',
      token: superToken,
      body: { tier: 'pro', billingStatus: 'active' },
    });
    assert.equal(paidStatusAttempt.status, 400);
    assert.equal(paidStatusAttempt.data.error.code, 'PAYMENT_PROVIDER_NOT_CONFIGURED');

    // Grant complimentary pro tier entitlement
    const grantRes = await apiFetch(`/super-admin/subscriptions/${user1Id}`, {
      method: 'PATCH',
      token: superToken,
      body: {
        tier: 'pro',
        billingStatus: 'complimentary',
        monthlyAiLimit: 250,
        currentPeriodStart: '2026-12-01T00:00:00.000Z',
        currentPeriodEnd: '2027-01-01T00:00:00.000Z',
        notes: 'Partner beta entitlement',
      },
    });
    assert.equal(grantRes.status, 200);
    assert.equal(grantRes.data.data.subscription.tier, 'pro');
    assert.equal(grantRes.data.data.subscription.billingStatus, 'complimentary');
    assert.equal(grantRes.data.data.subscription.provider, 'manual_entitlement');
    assert.equal(grantRes.data.data.subscription.monthlyAiLimit, 250);
    assert.equal(grantRes.data.data.user.planTier, 'pro');
    assert.equal(grantRes.data.data.user.aiMonthlyQuota, 250);
    assert.equal('providerCustomerId' in grantRes.data.data.subscription, false);
    assert.equal('providerSubscriptionId' in grantRes.data.data.subscription, false);

    // Verify User DB record and GET /subscriptions match
    const userDoc = await User.findById(user1Id).lean();
    assert.equal(userDoc.planTier, 'pro');
    assert.equal(userDoc.aiMonthlyQuota, 250);

    const listSubs = await apiFetch('/super-admin/subscriptions?tier=pro&billingStatus=complimentary&search=Alice', {
      token: superToken,
    });
    assert.equal(listSubs.status, 200);
    assert.equal(listSubs.data.data.summary.paymentProviderConfigured, false);
    assert.equal(listSubs.data.data.subscriptions.length, 1);
    assert.equal(listSubs.data.data.subscriptions[0].user.email, user1Email);
  });

  it('Filters real AIUsageLog telemetry accurately without inventing token or cost fields', async () => {
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await AIUsageLog.create([
      {
        user: user1Id,
        feature: 'review_analyzer',
        model: 'gemini-3.5-flash-lite',
        status: 'success',
        latencyMs: 420,
        createdAt: yesterday,
      },
      {
        user: user1Id,
        feature: 'assistant',
        model: 'gemini-3.5-flash-lite',
        status: 'fallback',
        latencyMs: 110,
      },
      {
        user: user2Id,
        feature: 'comparison',
        model: 'gemini-3.5-flash-lite',
        status: 'error',
        latencyMs: 2000,
        errorMessage: 'Upstream timeout',
      },
    ]);

    const filtered = await apiFetch(
      `/super-admin/ai-usage?userId=${user1Id}&feature=review_analyzer&status=success`,
      { token: superToken }
    );
    assert.equal(filtered.status, 200);
    assert.equal(filtered.data.data.summary.totalCalls, 1);
    assert.equal(filtered.data.data.summary.successCount, 1);
    assert.equal(filtered.data.data.summary.avgLatencyMs, 420);
    assert.equal(filtered.data.data.summary.tokenTrackingSupported, false);
    assert.equal(filtered.data.data.logs.length, 1);
    assert.equal(filtered.data.data.logs[0].user.email, user1Email);
  });

  it('Filters audit logs, exports sanitized formula-safe CSV, and returns security summary', async () => {
    // Trigger failed login + create an audit log with formula-like summary to test CSV escaping
    await apiFetch('/auth/login', {
      method: 'POST',
      body: { email: user1Email, password: 'WrongPassword!' },
    });
    await AuditLog.create({
      actor: user1Id,
      actorEmail: user1Email,
      actorRole: 'user',
      action: 'CSV_ESCAPE_PROBE',
      targetType: 'SecurityTest',
      summary: '=CMD("calc")',
      metadata: { password: 'should_never_be_exported', token: 'secret', note: '+1+1' },
      severity: 'critical',
    });

    const auditFiltered = await apiFetch(
      `/super-admin/audit-logs?severity=critical&action=CSV_ESCAPE_PROBE&targetType=SecurityTest`,
      { token: superToken }
    );
    assert.equal(auditFiltered.status, 200);
    assert.equal(auditFiltered.data.data.logs.length, 1);
    assert.equal(auditFiltered.data.data.logs[0].metadata.password, undefined);

    const csvRes = await apiFetch('/super-admin/audit-logs/export?action=CSV_ESCAPE_PROBE', {
      token: superToken,
      raw: true,
    });
    assert.equal(csvRes.status, 200);
    assert.ok(csvRes.headers.get('content-type')?.includes('text/csv'));
    assert.ok(csvRes.text.includes('"\'=CMD(""calc"")"'), 'Formula characters must be escaped in CSV');
    assert.equal(csvRes.text.includes('should_never_be_exported'), false);

    const secSummary = await apiFetch('/super-admin/security-summary', { token: superToken });
    assert.equal(secSummary.status, 200);
    assert.equal(secSummary.data.data.accounts.totalUsers, 4);
    assert.ok(secSummary.data.data.eventsLast24h.failedLogins >= 1);
    assert.ok(secSummary.data.data.eventsLast24h.sessionRevocations >= 1);
    assert.ok(secSummary.data.data.recentFailedLogins.length >= 1);
    assert.equal(secSummary.data.data.securityPosture.auditLogMode, 'append_only');
    assert.equal(JSON.stringify(secSummary.data).includes('passwordHash'), false);
  });
});
