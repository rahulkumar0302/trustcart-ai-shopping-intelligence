import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

function getOAuthClient() {
  if (!env.google.enabled) {
    throw new AppError(
      'Google OAuth is not configured on this server',
      501,
      'OAUTH_NOT_CONFIGURED'
    );
  }
  return new OAuth2Client(
    env.google.clientId,
    env.google.clientSecret,
    env.google.callbackUrl
  );
}

export function getGoogleAuthUrl(state = '') {
  const client = getOAuthClient();
  return client.generateAuthUrl({
    access_type: 'offline',
    scope: ['openid', 'email', 'profile'],
    prompt: 'select_account',
    ...(state ? { state } : {}),
  });
}

export async function exchangeGoogleCode(code) {
  const client = getOAuthClient();
  const { tokens } = await client.getToken(code);
  if (!tokens.id_token) {
    throw new AppError('Google did not return an ID token', 401, 'OAUTH_FAILED');
  }
  const ticket = await client.verifyIdToken({
    idToken: tokens.id_token,
    audience: env.google.clientId,
  });
  return ticket.getPayload();
}

export async function verifyGoogleIdToken(idToken) {
  const client = getOAuthClient();
  const ticket = await client.verifyIdToken({
    idToken,
    audience: env.google.clientId,
  });
  return ticket.getPayload();
}
