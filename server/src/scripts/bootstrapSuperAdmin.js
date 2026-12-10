import crypto from 'node:crypto';
import readline from 'node:readline';
import { z } from 'zod';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { AuditLog } from '../models/AuditLog.js';
import { logAuditEvent } from '../services/auditService.js';
import { withSuperAdminGuardLock } from '../services/superAdminGuardService.js';

const MIN_BOOTSTRAP_SECRET_LEN = 32;
const emailSchema = z.string().trim().email('Valid target email is required').toLowerCase();

const FORBIDDEN_SECRET_ARG_RE = /^--(secret|bootstrap-secret|bootstrap_secret|token)(?:=|$)|^-s$/i;

function sha256Digest(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest();
}

function timingSafeSecretEqual(provided, expected) {
  const a = sha256Digest(provided);
  const b = sha256Digest(expected);
  return crypto.timingSafeEqual(a, b);
}

function parseCliArgs(argv = []) {
  let email = '';
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (FORBIDDEN_SECRET_ARG_RE.test(arg)) {
      throw new Error(
        'Refusing secret passed via command-line arguments. Supply the secret via hidden prompt or stdin only.'
      );
    }
    if (arg === '--email' && argv[i + 1]) {
      email = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--email=')) {
      email = arg.slice('--email='.length);
    }
  }
  return { email };
}

async function readSecretFromHiddenPrompt(promptText) {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    const stdout = process.stdout;
    if (!stdin.isTTY) {
      reject(new Error('TTY unavailable for hidden prompt'));
      return;
    }

    stdout.write(promptText);
    const wasRaw = Boolean(stdin.isRaw);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    let buffer = '';
    const cleanup = () => {
      stdin.removeListener('data', onData);
      stdin.setRawMode(wasRaw);
      stdin.pause();
    };

    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          cleanup();
          stdout.write('\n');
          resolve(buffer);
          return;
        }
        if (ch === '\u0003') {
          cleanup();
          stdout.write('\n');
          reject(new Error('Bootstrap aborted by operator'));
          return;
        }
        if (ch === '\u007F' || ch === '\b') {
          if (buffer.length > 0) buffer = buffer.slice(0, -1);
          continue;
        }
        buffer += ch;
      }
    };

    stdin.on('data', onData);
  });
}

async function readSecretFromPipedStdin() {
  return new Promise((resolve, reject) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => {
      data += chunk;
      if (data.length > 4096) {
        reject(new Error('Bootstrap secret input exceeded maximum length'));
      }
    });
    process.stdin.on('end', () => {
      const firstLine = data.split(/\r?\n/)[0] || '';
      resolve(firstLine.trim());
    });
    process.stdin.on('error', reject);
    process.stdin.resume();
  });
}

async function readPromptValue(label) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    return await new Promise((resolve) => rl.question(label, resolve));
  } finally {
    rl.close();
  }
}

export async function runBootstrapSuperAdmin({
  argv = process.argv.slice(2),
  envVars = process.env,
  readSecretFn = null,
  manageConnection = false,
  mongoUri = undefined,
} = {}) {
  const cli = parseCliArgs(argv);

  const expectedSecret = (envVars.SUPER_ADMIN_BOOTSTRAP_SECRET || '').trim();
  if (!expectedSecret || expectedSecret.length < MIN_BOOTSTRAP_SECRET_LEN) {
    throw new Error(
      `SUPER_ADMIN_BOOTSTRAP_SECRET must be set to at least ${MIN_BOOTSTRAP_SECRET_LEN} characters`
    );
  }

  let providedSecret = '';
  if (typeof readSecretFn === 'function') {
    providedSecret = String((await readSecretFn()) || '').trim();
  } else if (process.stdin.isTTY) {
    providedSecret = String(
      (await readSecretFromHiddenPrompt('Enter one-time Super Admin bootstrap secret: ')) || ''
    ).trim();
  } else {
    providedSecret = await readSecretFromPipedStdin();
  }

  if (!providedSecret || providedSecret.length < MIN_BOOTSTRAP_SECRET_LEN) {
    throw new Error(
      `Bootstrap secret must be provided securely and be at least ${MIN_BOOTSTRAP_SECRET_LEN} characters`
    );
  }

  if (!timingSafeSecretEqual(providedSecret, expectedSecret)) {
    throw new Error('Invalid Super Admin bootstrap secret');
  }

  let rawEmail = cli.email || envVars.SUPER_ADMIN_BOOTSTRAP_EMAIL || '';
  if (!rawEmail && process.stdin.isTTY) {
    rawEmail = await readPromptValue('Enter target account email: ');
  }

  const parsedEmail = emailSchema.safeParse(rawEmail);
  if (!parsedEmail.success) {
    throw new Error(parsedEmail.error.issues[0]?.message || 'Valid target email is required');
  }
  const targetEmail = parsedEmail.data;

  if (manageConnection) {
    await connectDB(mongoUri);
  }

  try {
    return await withSuperAdminGuardLock(async ({ session, transactionsSupported }) => {
      const targetQuery = User.findOne({ email: targetEmail });
      if (session) targetQuery.session(session);
      const targetUser = await targetQuery;

      if (!targetUser) {
        throw new Error(`Target account not found for email: ${targetEmail}`);
      }
      if (!targetUser.isActive) {
        throw new Error(`Target account is inactive and cannot be bootstrapped: ${targetEmail}`);
      }

      const otherSuperQuery = User.findOne({
        _id: { $ne: targetUser._id },
        role: 'super_admin',
      }).select('_id email');
      if (session) otherSuperQuery.session(session);
      const otherSuper = await otherSuperQuery;

      if (otherSuper) {
        throw new Error('Refusing bootstrap: another super_admin account already exists');
      }

      // If target is already the sole super_admin, exit cleanly as idempotent no-op without mutating DB
      if (targetUser.role === 'super_admin') {
        return {
          status: 'noop_already_super_admin',
          email: targetUser.email,
          userId: targetUser._id.toString(),
          transactionsSupported,
        };
      }

      const priorBootstrapQuery = AuditLog.findOne({ action: 'SUPER_ADMIN_BOOTSTRAPPED' }).select('_id');
      if (session) priorBootstrapQuery.session(session);
      const priorBootstrap = await priorBootstrapQuery;

      if (priorBootstrap) {
        throw new Error('Refusing bootstrap: one-time SUPER_ADMIN_BOOTSTRAPPED audit event already exists');
      }

      const previousRole = targetUser.role;
      const previousTokenVersion = targetUser.tokenVersion ?? 0;

      const updatedUser = await User.findOneAndUpdate(
        {
          _id: targetUser._id,
          isActive: true,
          role: { $ne: 'super_admin' },
        },
        {
          $set: { role: 'super_admin' },
          $inc: { tokenVersion: 1 },
        },
        {
          new: true,
          ...(session ? { session } : {}),
        }
      );

      if (!updatedUser) {
        throw new Error('Atomic bootstrap promotion precondition failed');
      }

      try {
        await logAuditEvent({
          actor: updatedUser,
          actorEmail: updatedUser.email,
          actorRole: updatedUser.role,
          action: 'SUPER_ADMIN_BOOTSTRAPPED',
          targetType: 'User',
          targetId: updatedUser._id.toString(),
          summary: `One-time Super Admin bootstrap completed for ${updatedUser.email}`,
          metadata: {
            previousRole,
            newRole: 'super_admin',
            newTokenVersion: updatedUser.tokenVersion,
            transactionsSupported,
          },
          severity: 'critical',
          session,
          throwOnError: true,
        });
      } catch (auditErr) {
        // Compensate if standalone MongoDB has no multi-document transaction rollback
        if (!session) {
          await User.updateOne(
            { _id: updatedUser._id },
            { $set: { role: previousRole, tokenVersion: previousTokenVersion } }
          ).catch(() => {});
        }
        throw auditErr;
      }

      return {
        status: 'promoted',
        email: updatedUser.email,
        userId: updatedUser._id.toString(),
        previousRole,
        newTokenVersion: updatedUser.tokenVersion,
        transactionsSupported,
      };
    });
  } finally {
    if (manageConnection) {
      await disconnectDB();
    }
  }
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  process.argv[1].replace(/\\/g, '/').endsWith('scripts/bootstrapSuperAdmin.js');

if (isDirectRun) {
  runBootstrapSuperAdmin({ manageConnection: true })
    .then((outcome) => {
      if (outcome.status === 'noop_already_super_admin') {
        console.log(
          `[BOOTSTRAP] Target account (${outcome.email}) is already the sole super_admin. No changes applied.`
        );
      } else {
        console.log(
          `[BOOTSTRAP] Promoted ${outcome.email} to super_admin (tokenVersion=${outcome.newTokenVersion}, auditLogged=true).`
        );
      }
      process.exit(0);
    })
    .catch((err) => {
      console.error('[BOOTSTRAP_ERROR]', err?.message || 'Bootstrap failed');
      process.exit(1);
    });
}
