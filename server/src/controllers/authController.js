import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';
import { signAuthToken } from '../middleware/auth.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { env } from '../config/env.js';
import { sendEmail } from '../services/emailService.js';
import {
  exchangeGoogleCode,
  getGoogleAuthUrl,
  verifyGoogleIdToken,
} from '../services/oauthService.js';
import { logAuditEvent, revokeUserSessions } from '../services/auditService.js';

export const getAuthProviders = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    data: {
      googleOAuthEnabled: env.google.enabled,
      emailNotificationsEnabled: env.smtp.enabled,
      geminiConfigured: Boolean(env.geminiApiKey),
      amazonIndiaEnabled: env.amazon.enabled,
      amazonMarketplace: env.amazon.marketplace,
    },
  });
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_IN_USE');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: 'user',
    authProvider: 'local',
    lastLoginAt: new Date(),
  });

  await Notification.create({
    user: user._id,
    type: 'welcome',
    title: 'Welcome to TrustCart',
    message:
      'Explore AI review intelligence, compare products side by side, and track target price drops on your wishlist.',
    link: '/products',
  });

  const token = signAuthToken(user);

  await logAuditEvent({
    req,
    actor: user,
    action: 'AUTH_REGISTER',
    targetType: 'User',
    targetId: user._id.toString(),
    summary: `New user registered (${user.email})`,
    metadata: { authProvider: 'local' },
  });

  res.status(201).json({
    success: true,
    data: {
      token,
      user: user.toSafeJSON(),
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.passwordHash) {
    await logAuditEvent({
      req,
      actorEmail: email,
      actorRole: 'anonymous',
      action: 'AUTH_LOGIN_FAILED',
      targetType: 'User',
      summary: `Failed login attempt for ${email}`,
      metadata: { reason: 'invalid_credentials' },
      severity: 'warning',
    });
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }
  if (!user.isActive) {
    await logAuditEvent({
      req,
      actor: user,
      action: 'AUTH_LOGIN_FAILED',
      targetType: 'User',
      targetId: user._id.toString(),
      summary: `Blocked login for disabled account ${user.email}`,
      metadata: { reason: 'account_disabled' },
      severity: 'warning',
    });
    throw new AppError('Your account has been disabled by an administrator', 403, 'ACCOUNT_DISABLED');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    await logAuditEvent({
      req,
      actor: user,
      action: 'AUTH_LOGIN_FAILED',
      targetType: 'User',
      targetId: user._id.toString(),
      summary: `Failed login attempt (incorrect password) for ${user.email}`,
      metadata: { reason: 'incorrect_password' },
      severity: 'warning',
    });
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  user.lastLoginAt = new Date();
  await user.save();

  await logAuditEvent({
    req,
    actor: user,
    action: 'AUTH_LOGIN_SUCCESS',
    targetType: 'User',
    targetId: user._id.toString(),
    summary: `User signed in (${user.email})`,
    metadata: { authProvider: user.authProvider },
  });

  const token = signAuthToken(user);
  res.json({
    success: true,
    data: {
      token,
      user: user.toSafeJSON(),
    },
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      user: req.user.toSafeJSON(),
    },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, avatar, preferences } = req.body;

  if (name !== undefined) req.user.name = name;
  if (avatar !== undefined) req.user.avatar = avatar;
  if (preferences) {
    req.user.preferences = {
      ...req.user.preferences?.toObject?.(),
      ...req.user.preferences,
      ...preferences,
    };
  }

  await req.user.save();
  res.json({
    success: true,
    data: {
      user: req.user.toSafeJSON(),
    },
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  if (!user.passwordHash) {
    throw new AppError(
      'This account uses external OAuth login and has no local password set',
      400,
      'NO_LOCAL_PASSWORD'
    );
  }

  const valid = await user.comparePassword(currentPassword);
  if (!valid) {
    throw new AppError('Current password is incorrect', 401, 'INVALID_CREDENTIALS');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();

  await logAuditEvent({
    req,
    actor: user,
    action: 'AUTH_PASSWORD_CHANGED',
    targetType: 'User',
    targetId: user._id.toString(),
    summary: `Password changed by ${user.email}; all active sessions revoked`,
    metadata: { newTokenVersion: user.tokenVersion },
    severity: 'warning',
  });

  await logAuditEvent({
    req,
    actor: user,
    action: 'USER_SESSIONS_REVOKED',
    targetType: 'User',
    targetId: user._id.toString(),
    summary: `Revoked active sessions for ${user.email}`,
    metadata: { reason: 'password_changed', newTokenVersion: user.tokenVersion },
    severity: 'warning',
  });

  res.json({
    success: true,
    requiresReauth: true,
    message: 'Password updated successfully. All active sessions have been invalidated; please sign in again.',
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email }).select('+resetPasswordTokenHash +resetPasswordExpiresAt');

  if (!user) {
    await logAuditEvent({
      req,
      actorEmail: email,
      actorRole: 'anonymous',
      action: 'AUTH_PASSWORD_RESET_REQUESTED',
      targetType: 'User',
      summary: `Password reset requested for unrecognized email ${email}`,
      metadata: { accountFound: false },
    });
    // Generic response to prevent email enumeration
    return res.json({
      success: true,
      message: 'If an account matches that email, password reset instructions have been issued.',
      emailSent: false,
    });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordTokenHash = tokenHash;
  user.resetPasswordExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  await logAuditEvent({
    req,
    actor: user,
    action: 'AUTH_PASSWORD_RESET_REQUESTED',
    targetType: 'User',
    targetId: user._id.toString(),
    summary: `Password reset token generated for ${user.email}`,
    metadata: { accountFound: true },
  });

  const resetUrl = `${env.clientUrl}/reset-password/${rawToken}`;
  const emailResult = await sendEmail({
    to: user.email,
    subject: 'TrustCart Password Reset',
    text: `Reset your TrustCart password using this link (valid for 30 minutes): ${resetUrl}`,
    html: `<p>Reset your TrustCart password using the link below (valid for 30 minutes):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
  });

  res.json({
    success: true,
    message: emailResult.sent
      ? 'Password reset instructions have been sent to your email.'
      : 'Reset token generated (SMTP email is not configured on this server).',
    emailSent: emailResult.sent,
    ...((env.isDev || env.isTest) && !emailResult.sent
      ? { devResetToken: rawToken, devResetUrl: resetUrl }
      : {}),
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select('+passwordHash +resetPasswordTokenHash +resetPasswordExpiresAt');

  if (!user) {
    throw new AppError('Reset token is invalid or has expired', 400, 'INVALID_RESET_TOKEN');
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  await user.save();

  await revokeUserSessions({
    targetUser: user,
    actor: user,
    req,
    reason: 'password_reset_completed',
  });

  await logAuditEvent({
    req,
    actor: user,
    action: 'AUTH_PASSWORD_RESET_COMPLETED',
    targetType: 'User',
    targetId: user._id.toString(),
    summary: `Password reset completed for ${user.email}`,
    severity: 'warning',
  });

  res.json({
    success: true,
    message: 'Password has been reset. You may now sign in.',
  });
});

async function upsertGoogleUser(payload) {
  if (!payload?.email || !payload?.sub) {
    throw new AppError('Incomplete Google profile returned', 401, 'OAUTH_FAILED');
  }
  const email = payload.email.toLowerCase();
  let user = await User.findOne({ $or: [{ googleId: payload.sub }, { email }] });

  if (!user) {
    user = await User.create({
      name: payload.name || email.split('@')[0],
      email,
      authProvider: 'google',
      googleId: payload.sub,
      avatar: payload.picture || '',
      lastLoginAt: new Date(),
    });
  } else {
    if (!user.isActive) {
      throw new AppError('Account has been disabled', 403, 'ACCOUNT_DISABLED');
    }
    user.googleId = user.googleId || payload.sub;
    user.avatar = user.avatar || payload.picture || '';
    user.lastLoginAt = new Date();
    await user.save();
  }
  return user;
}

export const googleAuthStart = asyncHandler(async (_req, res) => {
  const url = getGoogleAuthUrl();
  res.redirect(url);
});

export const googleAuthCallback = asyncHandler(async (req, res) => {
  const { code } = req.query;
  if (!code || typeof code !== 'string') {
    throw new AppError('Missing Google OAuth authorization code', 400, 'OAUTH_CODE_MISSING');
  }
  const payload = await exchangeGoogleCode(code);
  const user = await upsertGoogleUser(payload);
  await logAuditEvent({
    req,
    actor: user,
    action: 'AUTH_LOGIN_SUCCESS',
    targetType: 'User',
    targetId: user._id.toString(),
    summary: `Google OAuth sign-in (${user.email})`,
    metadata: { authProvider: 'google' },
  });
  const token = signAuthToken(user);
  res.redirect(`${env.clientUrl}/oauth/callback?token=${encodeURIComponent(token)}`);
});

export const googleTokenSignIn = asyncHandler(async (req, res) => {
  const { idToken } = req.body || {};
  if (!idToken) {
    throw new AppError('Google idToken is required', 400, 'VALIDATION_ERROR');
  }
  const payload = await verifyGoogleIdToken(idToken);
  const user = await upsertGoogleUser(payload);
  await logAuditEvent({
    req,
    actor: user,
    action: 'AUTH_LOGIN_SUCCESS',
    targetType: 'User',
    targetId: user._id.toString(),
    summary: `Google token sign-in (${user.email})`,
    metadata: { authProvider: 'google' },
  });
  const token = signAuthToken(user);
  res.json({
    success: true,
    data: { token, user: user.toSafeJSON() },
  });
});
