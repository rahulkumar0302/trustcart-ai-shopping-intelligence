import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      tokenVersion: user.tokenVersion ?? 0,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function isTokenVersionValid(decoded, user) {
  const claimVersion = typeof decoded?.tokenVersion === 'number' ? decoded.tokenVersion : 0;
  const userVersion = typeof user?.tokenVersion === 'number' ? user.tokenVersion : 0;
  return claimVersion === userVersion;
}

export const protect = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }

  const decoded = jwt.verify(token, env.jwtSecret);
  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new AppError('User account no longer exists', 401, 'UNAUTHORIZED');
  }
  if (!user.isActive) {
    throw new AppError('Account has been deactivated', 403, 'ACCOUNT_DISABLED');
  }
  if (!isTokenVersionValid(decoded, user)) {
    throw new AppError('Session has been revoked. Please sign in again.', 401, 'SESSION_REVOKED');
  }

  req.user = user;
  next();
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) return next();

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.sub);
    if (user && user.isActive && isTokenVersionValid(decoded, user)) {
      req.user = user;
    }
  } catch {
    // Optional auth silently ignores expired/invalid tokens
  }
  next();
});

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError('Insufficient permissions for this action', 403, 'FORBIDDEN'));
    }
    next();
  };
}
