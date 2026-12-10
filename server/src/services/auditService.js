import { AuditLog } from '../models/AuditLog.js';

const SENSITIVE_KEY_RE =
  /password|pass|hash|token|jwt|secret|apikey|api_key|credential|authorization|cookie|reset|otp|bearer/i;

const SECRET_VALUE_RE =
  /AIza[0-9A-Za-z\-_]{25,}|mongodb\+srv:\/\/|-----BEGIN [A-Z ]*PRIVATE KEY-----|Bearer\s+[A-Za-z0-9._-]+/i;

function sanitizeString(value, maxLen = 300) {
  const cleaned = String(value)
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim();
  if (SECRET_VALUE_RE.test(cleaned)) {
    return '[REDACTED]';
  }
  return cleaned.slice(0, maxLen);
}

/**
 * Recursively strips sensitive keys and secret-like string values from audit metadata.
 */
export function sanitizeAuditMetadata(input, depth = 0) {
  if (input === null || input === undefined) return undefined;
  if (depth > 4) return '[TRUNCATED]';

  if (typeof input === 'string') {
    return sanitizeString(input);
  }
  if (typeof input === 'number' || typeof input === 'boolean') {
    return input;
  }
  if (input instanceof Date) {
    return input.toISOString();
  }
  if (Array.isArray(input)) {
    return input.slice(0, 20).map((item) => sanitizeAuditMetadata(item, depth + 1));
  }
  if (typeof input === 'object') {
    if (typeof input.toString === 'function' && input._bsontype === 'ObjectId') {
      return input.toString();
    }
    const cleanObj = {};
    for (const [key, val] of Object.entries(input)) {
      if (SENSITIVE_KEY_RE.test(key)) {
        continue;
      }
      const sanitizedVal = sanitizeAuditMetadata(val, depth + 1);
      if (sanitizedVal !== undefined) {
        cleanObj[key] = sanitizedVal;
      }
    }
    return cleanObj;
  }

  return sanitizeString(input);
}

const ROLE_RANK = {
  user: 0,
  admin: 1,
  super_admin: 2,
};

export function isRoleDemotion(previousRole, nextRole) {
  if (!nextRole || nextRole === previousRole) return false;
  if (!(previousRole in ROLE_RANK) || !(nextRole in ROLE_RANK)) return false;
  return ROLE_RANK[nextRole] < ROLE_RANK[previousRole];
}

function extractRequestContext(req) {
  if (!req) return { ipAddress: '', userAgent: '' };
  // Rely exclusively on Express req.ip (respecting `trust proxy`) rather than raw X-Forwarded-For
  const ip = req.ip || req.socket?.remoteAddress || '';
  const ua = typeof req.headers?.['user-agent'] === 'string' ? req.headers['user-agent'] : '';
  return {
    ipAddress: sanitizeString(ip, 100),
    userAgent: sanitizeString(ua, 250),
  };
}

/**
 * Persists an append-only AuditLog record with sanitized metadata.
 * Logs persistence failures loudly and returns { logged, entry, error } without suppressing
 * caller security exceptions.
 */
export async function logAuditEvent({
  req,
  actor,
  actorEmail,
  actorRole,
  action,
  targetType = '',
  targetId = '',
  summary,
  metadata = {},
  severity = 'info',
  session = null,
  throwOnError = false,
}) {
  try {
    const { ipAddress, userAgent } = extractRequestContext(req);
    const resolvedActorId = actor?._id || (typeof actor === 'string' ? actor : undefined);
    const resolvedEmail = actorEmail ?? actor?.email ?? '';
    const resolvedRole = actorRole ?? actor?.role ?? 'anonymous';

    const doc = {
      actor: resolvedActorId,
      actorEmail: sanitizeString(resolvedEmail, 160).toLowerCase(),
      actorRole: sanitizeString(resolvedRole, 40),
      action: sanitizeString(action, 80),
      targetType: sanitizeString(targetType, 60),
      targetId: sanitizeString(String(targetId || ''), 120),
      summary: sanitizeString(summary || action, 300),
      metadata: sanitizeAuditMetadata(metadata) || {},
      ipAddress,
      userAgent,
      severity: ['info', 'warning', 'critical'].includes(severity) ? severity : 'info',
    };

    const entry = session
      ? (await AuditLog.create([doc], { session }))[0]
      : await AuditLog.create(doc);

    return { logged: true, entry };
  } catch (err) {
    console.error('[AUDIT_LOG_ERROR]', {
      action,
      error: err?.message || 'Unknown audit persistence failure',
    });
    if (throwOnError) {
      throw err;
    }
    return { logged: false, error: err };
  }
}

/**
 * Increments a user's tokenVersion to invalidate all previously issued JWT sessions
 * and appends a USER_SESSIONS_REVOKED audit event.
 */
export async function revokeUserSessions({
  targetUser,
  actor,
  req,
  reason = 'manual_revocation',
  session = null,
  skipSave = false,
}) {
  targetUser.tokenVersion = (targetUser.tokenVersion ?? 0) + 1;
  if (!skipSave) {
    await targetUser.save(session ? { session } : undefined);
  }

  await logAuditEvent({
    req,
    actor: actor || targetUser,
    actorEmail: (actor || targetUser).email,
    actorRole: (actor || targetUser).role,
    action: 'USER_SESSIONS_REVOKED',
    targetType: 'User',
    targetId: targetUser._id.toString(),
    summary: `Revoked active sessions for ${targetUser.email}`,
    metadata: {
      reason,
      newTokenVersion: targetUser.tokenVersion,
    },
    severity: 'warning',
    session,
  });

  return targetUser;
}
