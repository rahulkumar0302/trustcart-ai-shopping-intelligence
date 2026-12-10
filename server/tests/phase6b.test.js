import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TEST_DB_URI = 'mongodb://127.0.0.1:27017/trustcart_phase6b_test';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = TEST_DB_URI;
// Explicitly disable Gemini API key for deterministic local quota boundary tests
process.env.GEMINI_API_KEY = '';

const { connectDB, disconnectDB } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');
const { seedCatalogIfEmpty } = await import('../src/seeds/seed.js');
const { User } = await import('../src/models/User.js');
const { Product } = await import('../src/models/Product.js');
const { AuditLog } = await import('../src/models/AuditLog.js');
const { Subscription } = await import('../src/models/Subscription.js');
const { AIUsageLog } = await import('../src/models/AIUsageLog.js');
const { AiQuotaUsage } = await import('../src/models/AiQuotaUsage.js');

let server;
let baseUrl;
let product1Id;
let product2Id;

const basePass = `P6b_${crypto.randomBytes(6).toString('hex')}1!`;
const updatedPass = `P6bNew_${crypto.randomBytes(6).toString('hex')}2!`;

async function apiFetch(pathname, { method = 'GET', token, body, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

function runBootstrapCli({ args = [], stdinValue = '', envOverrides = {} } = {}) {
  return new Promise((resolve) => {
    const scriptPath = path.resolve(__dirname, '../src/scripts/bootstrapSuperAdmin.js');
    const child = spawn(process.execPath, [scriptPath, ...args], {
      env: {
        ...process.env,
        NODE_ENV: 'test',
        MONGODB_URI: TEST_DB_URI,
        ...envOverrides,
      },
      stdio: ['pipe', 'pipe', 'pipe'],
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

    if (stdinValue !== undefined && stdinValue !== null) {
      child.stdin.write(stdinValue);
    }
    child.stdin.end();
  });
}

before(async () => {
  await connectDB(TEST_DB_URI);
  await mongoose.connection.dropDatabase();
  await seedCatalogIfEmpty();
  await Promise.all([
    User.syncIndexes(),
    AuditLog.syncIndexes(),
    Subscription.syncIndexes(),
    AiQuotaUsage.syncIndexes(),
  ]);

  const products = await Product.find({ isActive: true }).limit(2).lean();
  product1Id = products[0]._id.toString();
  product2Id = products[1]._id.toString();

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

describe('Phase 6B: Security Hardening & One-Time Bootstrap', () => {
  it('Invalidates existing sessions on password change and requires fresh login', async () => {
    const email = `p6b_pw_${Date.now()}@trustcart.test`;
    const reg = await apiFetch('/auth/register', {
      method: 'POST',
      body: { name: 'PW User', email, password: basePass },
    });
    assert.equal(reg.status, 201);
    const oldToken = reg.data.data.token;

    // Unrelated profile update must NOT invalidate current session
    const profRes = await apiFetch('/auth/profile', {
      method: 'PATCH',
      token: oldToken,
      body: { name: 'PW User Updated' },
    });
    assert.equal(profRes.status, 200);
    assert.equal((await apiFetch('/auth/me', { token: oldToken })).status, 200);

    // Changing password must invalidate current session
    const pwRes = await apiFetch('/auth/password', {
      method: 'PATCH',
      token: oldToken,
      body: { currentPassword: basePass, newPassword: updatedPass },
    });
    assert.equal(pwRes.status, 200);
    assert.equal(pwRes.data.requiresReauth, true);

    const afterPwMe = await apiFetch('/auth/me', { token: oldToken });
    assert.equal(afterPwMe.status, 401);
    assert.equal(afterPwMe.data.error.code, 'SESSION_REVOKED');

    // Fresh login succeeds
    const relogin = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email, password: updatedPass },
    });
    assert.equal(relogin.status, 200);
    assert.equal((await apiFetch('/auth/me', { token: relogin.data.data.token })).status, 200);
  });

  it('Invalidates sessions on role downgrade & account deactivation while preserving trusted audit IPs and append-only invariants', async () => {
    const superEmail = `p6b_sec_super_${Date.now()}@trustcart.test`;
    const targetEmail = `p6b_sec_target_${Date.now()}@trustcart.test`;

    const [rSuper, rTarget] = await Promise.all([
      apiFetch('/auth/register', { method: 'POST', body: { name: 'Sec Super', email: superEmail, password: basePass } }),
      apiFetch('/auth/register', { method: 'POST', body: { name: 'Sec Target', email: targetEmail, password: basePass } }),
    ]);
    await User.updateOne({ _id: rSuper.data.data.user.id }, { $set: { role: 'super_admin' } });
    await User.updateOne({ _id: rTarget.data.data.user.id }, { $set: { role: 'admin' } });

    const [lSuper, lTarget] = await Promise.all([
      apiFetch('/auth/login', { method: 'POST', body: { email: superEmail, password: basePass } }),
      apiFetch('/auth/login', {
        method: 'POST',
        body: { email: targetEmail, password: basePass },
        headers: { 'X-Forwarded-For': '203.0.113.99, 198.51.100.7' },
      }),
    ]);

    const superTok = lSuper.data.data.token;
    let targetTok = lTarget.data.data.token;
    const targetId = rTarget.data.data.user.id;

    // AuditLog must rely on Express trusted proxy hop (198.51.100.7), NOT spoofed leftmost X-Forwarded-For (203.0.113.99)
    const loginAudit = await AuditLog.findOne({
      actorEmail: targetEmail,
      action: 'AUTH_LOGIN_SUCCESS',
    })
      .sort({ createdAt: -1 })
      .lean();
    assert.ok(loginAudit);
    assert.notEqual(loginAudit.ipAddress, '203.0.113.99');
    assert.equal(loginAudit.ipAddress, '198.51.100.7');

    // Append-only blocks document-level save() & deleteOne()
    const loadedDoc = await AuditLog.findById(loginAudit._id);
    loadedDoc.summary = 'tampered';
    await assert.rejects(() => loadedDoc.save(), /append-only/i);
    await assert.rejects(() => loadedDoc.deleteOne(), /append-only/i);

    // Quota change does NOT revoke session
    const quotaUpdate = await apiFetch(`/super-admin/users/${targetId}`, {
      method: 'PATCH',
      token: superTok,
      body: { aiMonthlyQuota: 75 },
    });
    assert.equal(quotaUpdate.status, 200);
    assert.equal((await apiFetch('/auth/me', { token: targetTok })).status, 200);

    // Role downgrade (admin -> user) MUST invalidate target's existing JWT
    const downgrade = await apiFetch(`/super-admin/users/${targetId}`, {
      method: 'PATCH',
      token: superTok,
      body: { role: 'user' },
    });
    assert.equal(downgrade.status, 200);
    const downgradedMe = await apiFetch('/auth/me', { token: targetTok });
    assert.equal(downgradedMe.status, 401);
    assert.equal(downgradedMe.data.error.code, 'SESSION_REVOKED');

    // Fresh login succeeds, then account deactivation via /admin/users/:id also revokes session
    const relogin2 = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email: targetEmail, password: basePass },
    });
    targetTok = relogin2.data.data.token;

    const deactivateRes = await apiFetch(`/admin/users/${targetId}`, {
      method: 'PATCH',
      token: superTok,
      body: { isActive: false },
    });
    assert.equal(deactivateRes.status, 200);
    assert.equal((await apiFetch('/auth/me', { token: targetTok })).status, 403);

    // Re-activating keeps the pre-deactivation token revoked (tokenVersion was incremented)
    await apiFetch(`/admin/users/${targetId}`, {
      method: 'PATCH',
      token: superTok,
      body: { isActive: true },
    });
    const postReactivateMe = await apiFetch('/auth/me', { token: targetTok });
    assert.equal(postReactivateMe.status, 401);
    assert.equal(postReactivateMe.data.error.code, 'SESSION_REVOKED');
  });

  it('Prevents concurrent last Super Admin demotion attempts atomically', async () => {
    // Isolate exact active super_admin state for deterministic concurrency check
    await User.updateMany({ role: 'super_admin' }, { $set: { role: 'admin' } });

    const s1Email = `p6b_conc_s1_${Date.now()}@trustcart.test`;
    const s2Email = `p6b_conc_s2_${Date.now()}@trustcart.test`;
    const [r1, r2] = await Promise.all([
      apiFetch('/auth/register', { method: 'POST', body: { name: 'Conc S1', email: s1Email, password: basePass } }),
      apiFetch('/auth/register', { method: 'POST', body: { name: 'Conc S2', email: s2Email, password: basePass } }),
    ]);

    const s1Id = r1.data.data.user.id;
    const s2Id = r2.data.data.user.id;
    await User.updateMany({ _id: { $in: [s1Id, s2Id] } }, { $set: { role: 'super_admin' } });

    const [l1, l2] = await Promise.all([
      apiFetch('/auth/login', { method: 'POST', body: { email: s1Email, password: basePass } }),
      apiFetch('/auth/login', { method: 'POST', body: { email: s2Email, password: basePass } }),
    ]);
    const s1Tok = l1.data.data.token;
    const s2Tok = l2.data.data.token;

    // Concurrent cross-demotion: S1 tries to demote S2 at the exact same instant S2 tries to demote S1
    const [resA, resB] = await Promise.all([
      apiFetch(`/super-admin/users/${s2Id}`, {
        method: 'PATCH',
        token: s1Tok,
        body: { role: 'user' },
      }),
      apiFetch(`/super-admin/users/${s1Id}`, {
        method: 'PATCH',
        token: s2Tok,
        body: { role: 'user' },
      }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    assert.deepEqual(statuses, [200, 400]);

    const rejected = resA.status === 400 ? resA : resB;
    assert.equal(rejected.data.error.code, 'LAST_SUPER_ADMIN');

    const activeSuperAdmins = await User.countDocuments({ role: 'super_admin', isActive: true });
    assert.equal(activeSuperAdmins, 1, 'Exactly one active super_admin must remain after concurrent cross-demotion');
  });

  it('Enforces per-user monthly AI quota boundaries, subscription limits, cache exemptions, and concurrency', async () => {
    const qEmail = `p6b_quota_${Date.now()}@trustcart.test`;
    const reg = await apiFetch('/auth/register', {
      method: 'POST',
      body: { name: 'Quota Tester', email: qEmail, password: basePass },
    });
    const qToken = reg.data.data.token;
    const qUserId = reg.data.data.user.id;

    // Grant complimentary subscription with monthlyAiLimit = 2
    await User.updateOne({ _id: qUserId }, { $set: { planTier: 'pro', aiMonthlyQuota: 2 } });
    await Subscription.create({
      user: qUserId,
      tier: 'pro',
      billingStatus: 'complimentary',
      provider: 'manual_entitlement',
      monthlyAiLimit: 2,
    });

    // Fire 5 concurrent AI comparison calls -> strictly 2 succeed (200), 3 rejected (429)
    const concurrentCalls = Array.from({ length: 5 }, () =>
      apiFetch('/ai/compare', {
        method: 'POST',
        token: qToken,
        body: { productIds: [product1Id, product2Id], priorities: ['price'] },
      })
    );
    const results = await Promise.all(concurrentCalls);
    const okCount = results.filter((r) => r.status === 200).length;
    const limitedResults = results.filter((r) => r.status === 429);

    assert.equal(okCount, 2, 'Concurrent requests must not bypass monthly quota of 2');
    assert.equal(limitedResults.length, 3);
    assert.equal(limitedResults[0].data.error.code, 'AI_MONTHLY_QUOTA_EXCEEDED');

    // Cached review analysis hit must NOT be blocked when quota is exhausted (first ensure an analysis exists)
    const otherEmail = `p6b_seeder_${Date.now()}@trustcart.test`;
    const otherReg = await apiFetch('/auth/register', {
      method: 'POST',
      body: { name: 'Cache Seeder', email: otherEmail, password: basePass },
    });
    const seedAnalyze = await apiFetch(`/ai/reviews/${product1Id}/analyze`, {
      method: 'POST',
      token: otherReg.data.data.token,
    });
    assert.equal(seedAnalyze.status, 200);

    const cachedHit = await apiFetch(`/ai/reviews/${product1Id}/analyze`, {
      method: 'POST',
      token: qToken,
    });
    assert.equal(cachedHit.status, 200);
    assert.equal(cachedHit.data.data.fromCache, true);

    // Forced uncached refresh on exhausted quota must be rejected
    const uncachedBlocked = await apiFetch(`/ai/reviews/${product1Id}/analyze?refresh=true`, {
      method: 'POST',
      token: qToken,
    });
    assert.equal(uncachedBlocked.status, 429);
    assert.equal(uncachedBlocked.data.error.code, 'AI_MONTHLY_QUOTA_EXCEEDED');

    const quotaExceededLogs = await AIUsageLog.countDocuments({
      user: qUserId,
      status: 'quota_exceeded',
    });
    assert.ok(quotaExceededLogs >= 4);
  });

  it('Enforces secure CLI one-time Super Admin bootstrap rules without leaking secrets', async () => {
    // Clear any leftover super_admins & bootstrap audit events so bootstrap lifecycle tests cleanly
    await User.updateMany({ role: 'super_admin' }, { $set: { role: 'admin' } });
    await mongoose.connection.db.collection('auditlogs').deleteMany({ action: 'SUPER_ADMIN_BOOTSTRAPPED' });

    const validSecret = `bootstrap_${crypto.randomBytes(24).toString('hex')}`;
    const targetEmail = `p6b_boot_target_${Date.now()}@trustcart.test`;
    const inactiveEmail = `p6b_boot_inactive_${Date.now()}@trustcart.test`;
    const secondEmail = `p6b_boot_second_${Date.now()}@trustcart.test`;

    const [rt, ri, rs] = await Promise.all([
      apiFetch('/auth/register', { method: 'POST', body: { name: 'Boot Target', email: targetEmail, password: basePass } }),
      apiFetch('/auth/register', { method: 'POST', body: { name: 'Boot Inactive', email: inactiveEmail, password: basePass } }),
      apiFetch('/auth/register', { method: 'POST', body: { name: 'Boot Second', email: secondEmail, password: basePass } }),
    ]);
    await User.updateOne({ _id: ri.data.data.user.id }, { $set: { isActive: false } });
    const oldTargetToken = rt.data.data.token;

    // 1. Refuse CLI flag secret
    const argSecretRes = await runBootstrapCli({
      args: ['--email', targetEmail, `--secret=${validSecret}`],
      stdinValue: `${validSecret}\n`,
      envOverrides: { SUPER_ADMIN_BOOTSTRAP_SECRET: validSecret },
    });
    assert.notEqual(argSecretRes.code, 0);
    assert.equal((argSecretRes.stdout + argSecretRes.stderr).includes(validSecret), false);

    // 2. Missing env secret
    const missingEnvRes = await runBootstrapCli({
      args: ['--email', targetEmail],
      stdinValue: `${validSecret}\n`,
      envOverrides: { SUPER_ADMIN_BOOTSTRAP_SECRET: '' },
    });
    assert.notEqual(missingEnvRes.code, 0);

    // 3. Invalid secret
    const wrongSecret = `wrong_${crypto.randomBytes(24).toString('hex')}`;
    const invalidSecretRes = await runBootstrapCli({
      args: ['--email', targetEmail],
      stdinValue: `${wrongSecret}\n`,
      envOverrides: { SUPER_ADMIN_BOOTSTRAP_SECRET: validSecret },
    });
    assert.notEqual(invalidSecretRes.code, 0);
    assert.equal((invalidSecretRes.stdout + invalidSecretRes.stderr).includes(validSecret), false);
    assert.equal((invalidSecretRes.stdout + invalidSecretRes.stderr).includes(wrongSecret), false);

    // 4. Missing target account
    const missingUserRes = await runBootstrapCli({
      args: ['--email', 'does_not_exist@trustcart.test'],
      stdinValue: `${validSecret}\n`,
      envOverrides: { SUPER_ADMIN_BOOTSTRAP_SECRET: validSecret },
    });
    assert.notEqual(missingUserRes.code, 0);

    // 5. Inactive target account
    const inactiveUserRes = await runBootstrapCli({
      args: ['--email', inactiveEmail],
      stdinValue: `${validSecret}\n`,
      envOverrides: { SUPER_ADMIN_BOOTSTRAP_SECRET: validSecret },
    });
    assert.notEqual(inactiveUserRes.code, 0);

    // 6. Successful bootstrap via piped stdin
    const okRes = await runBootstrapCli({
      args: ['--email', targetEmail],
      stdinValue: `${validSecret}\n`,
      envOverrides: { SUPER_ADMIN_BOOTSTRAP_SECRET: validSecret },
    });
    assert.equal(okRes.code, 0, `Bootstrap failed: ${okRes.stderr}`);
    assert.equal((okRes.stdout + okRes.stderr).includes(validSecret), false);

    const promoted = await User.findById(rt.data.data.user.id).lean();
    assert.equal(promoted.role, 'super_admin');
    assert.equal(promoted.tokenVersion, 1);
    assert.equal((await apiFetch('/auth/me', { token: oldTargetToken })).status, 401);

    const bootAudit = await AuditLog.findOne({ action: 'SUPER_ADMIN_BOOTSTRAPPED' }).lean();
    assert.ok(bootAudit);
    assert.equal(bootAudit.targetId, promoted._id.toString());
    assert.equal(JSON.stringify(bootAudit).includes(validSecret), false);

    // 7. Re-running on same sole super_admin exits safely (idempotent no-op) without duplicating audit logs
    const noopRes = await runBootstrapCli({
      args: ['--email', targetEmail],
      stdinValue: `${validSecret}\n`,
      envOverrides: { SUPER_ADMIN_BOOTSTRAP_SECRET: validSecret },
    });
    assert.equal(noopRes.code, 0);
    assert.equal(await AuditLog.countDocuments({ action: 'SUPER_ADMIN_BOOTSTRAPPED' }), 1);

    // 8. Existing super_admin protection blocks promoting another account
    const existingSuperBlock = await runBootstrapCli({
      args: ['--email', secondEmail],
      stdinValue: `${validSecret}\n`,
      envOverrides: { SUPER_ADMIN_BOOTSTRAP_SECRET: validSecret },
    });
    assert.notEqual(existingSuperBlock.code, 0);
    const secondUser = await User.findById(rs.data.data.user.id).lean();
    assert.notEqual(secondUser.role, 'super_admin');

    // 9. Bootstrap cannot be reused even if existing super_admin is removed (SUPER_ADMIN_BOOTSTRAPPED already recorded)
    await User.updateOne({ _id: promoted._id }, { $set: { role: 'user' } });
    const reuseBlocked = await runBootstrapCli({
      args: ['--email', secondEmail],
      stdinValue: `${validSecret}\n`,
      envOverrides: { SUPER_ADMIN_BOOTSTRAP_SECRET: validSecret },
    });
    assert.notEqual(reuseBlocked.code, 0);
  });
});
