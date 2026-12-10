import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { SecurityLock } from '../models/SecurityLock.js';
import { AppError } from '../utils/errors.js';

const DEFAULT_LOCK_KEY = 'super_admin_guard';

/**
 * Checks whether the currently connected MongoDB topology supports multi-document ACID transactions
 * (replica set or sharded mongos). Standalone mongod instances return false.
 */
export async function supportsMongoTransactions() {
  const admin = mongoose.connection?.db?.admin?.();
  if (!admin) return false;
  try {
    const hello = await admin.command({ hello: 1 });
    return Boolean(hello?.setName || hello?.msg === 'isdbgrid');
  } catch {
    return false;
  }
}

async function acquireGuardLock({ key = DEFAULT_LOCK_KEY, ttlMs = 10000, timeoutMs = 5000 } = {}) {
  const owner = crypto.randomUUID();
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlMs);
    try {
      const doc = await SecurityLock.findOneAndUpdate(
        {
          _id: key,
          $or: [{ owner: null }, { expiresAt: { $lte: now } }],
        },
        {
          $set: { owner, acquiredAt: now, expiresAt },
        },
        {
          upsert: true,
          new: true,
        }
      );
      if (doc && doc.owner === owner) {
        return owner;
      }
    } catch (err) {
      // E11000 indicates another holder owns the active lock document; retry until timeout
      if (err?.code !== 11000) {
        throw err;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  }

  throw new AppError(
    'Unable to acquire exclusive security guard lock; please retry safely.',
    409,
    'SECURITY_LOCK_BUSY'
  );
}

async function releaseGuardLock({ key = DEFAULT_LOCK_KEY, owner }) {
  if (!owner) return;
  await SecurityLock.updateOne(
    { _id: key, owner },
    { $set: { owner: null, expiresAt: new Date(0) } }
  ).catch(() => {});
}

/**
 * Serializes critical Super Admin role/status/bootstrap mutations using an atomic single-document
 * MongoDB lease (eliminating snapshot write-skew and standalone races), and wraps operations in
 * a multi-document MongoDB transaction whenever the connected topology supports transactions.
 */
export async function withSuperAdminGuardLock(fn, options = {}) {
  const key = options.key || DEFAULT_LOCK_KEY;
  const owner = await acquireGuardLock({
    key,
    ttlMs: options.ttlMs || 10000,
    timeoutMs: options.timeoutMs || 5000,
  });

  try {
    const transactionsSupported = await supportsMongoTransactions();
    if (!transactionsSupported) {
      if (options.requireTransactions) {
        throw new AppError(
          'MongoDB replica set transactions are required for this operation.',
          503,
          'TRANSACTIONS_UNSUPPORTED'
        );
      }
      return await fn({ session: null, transactionsSupported: false });
    }

    const session = await mongoose.startSession();
    try {
      let result;
      await session.withTransaction(async () => {
        result = await fn({ session, transactionsSupported: true });
      });
      return result;
    } finally {
      await session.endSession();
    }
  } finally {
    await releaseGuardLock({ key, owner });
  }
}
