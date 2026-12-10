import dotenv from 'dotenv';
import { z } from 'zod';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().min(1).default('http://localhost:5173'),
  MONGODB_URI: z
    .string()
    .min(1)
    .refine((v) => v.startsWith('mongodb://') || v.startsWith('mongodb+srv://'), {
      message: 'MONGODB_URI must start with mongodb:// or mongodb+srv://',
    })
    .default('mongodb://127.0.0.1:27017/trustcart'),
  JWT_SECRET: z.string().optional(),
  JWT_EXPIRES_IN: z.string().default('7d'),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-3.5-flash-lite'),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().min(3000).max(60000).default(20000),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_CALLBACK_URL: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z
    .enum(['true', 'false', ''])
    .optional()
    .transform((v) => v === 'true'),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().default('TrustCart <noreply@trustcart.local>'),
  AMAZON_CREATORS_CREDENTIAL_ID: z.string().optional(),
  AMAZON_CREATORS_CREDENTIAL_SECRET: z.string().optional(),
  AMAZON_CREATORS_VERSION: z.enum(['2.1', '2.2', '2.3', '3.1', '3.2', '3.3']).default('3.2'),
  AMAZON_PARTNER_TAG: z.string().optional(),
  AMAZON_MARKETPLACE: z.string().trim().min(1).default('www.amazon.in'),
  AMAZON_CACHE_TTL_SECONDS: z.coerce.number().int().min(60).max(86400).default(3600),
  USD_TO_INR_RATE: z.coerce.number().positive().default(84.5),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;

const allowedOrigins = data.CLIENT_URL.split(',')
  .map((u) => u.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const normalizedOrigins = [];
for (const originUrl of allowedOrigins) {
  let parsedUrl;
  try {
    parsedUrl = new URL(originUrl);
  } catch {
    console.error(`FATAL: Invalid CLIENT_URL origin "${originUrl}".`);
    process.exit(1);
  }
  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    console.error(`FATAL: CLIENT_URL origin "${originUrl}" must use http or https.`);
    process.exit(1);
  }
  normalizedOrigins.push(parsedUrl.origin);
}

if (data.NODE_ENV === 'production') {
  if (!data.JWT_SECRET || data.JWT_SECRET.trim().length < 32) {
    console.error('FATAL: JWT_SECRET must be set (>= 32 chars) in production.');
    process.exit(1);
  }
  if (!process.env.CLIENT_URL?.trim()) {
    console.error('FATAL: CLIENT_URL must be explicitly set in production.');
    process.exit(1);
  }
  if (!process.env.MONGODB_URI?.trim()) {
    console.error('FATAL: MONGODB_URI must be explicitly set in production.');
    process.exit(1);
  }
}

// In development/test without a configured JWT_SECRET, generate an ephemeral per-process secret
// so no hardcoded secret exists in source code.
const resolvedJwtSecret =
  data.JWT_SECRET && data.JWT_SECRET.trim().length >= 16
    ? data.JWT_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

export const env = Object.freeze({
  nodeEnv: data.NODE_ENV,
  isDev: data.NODE_ENV === 'development',
  isTest: data.NODE_ENV === 'test',
  isProd: data.NODE_ENV === 'production',
  usdToInrRate: data.USD_TO_INR_RATE,
  port: data.PORT,
  clientUrl: normalizedOrigins[0],
  allowedOrigins: normalizedOrigins,
  mongodbUri: data.MONGODB_URI,
  jwtSecret: resolvedJwtSecret,
  jwtExpiresIn: data.JWT_EXPIRES_IN,
  geminiApiKey: data.GEMINI_API_KEY?.trim() || '',
  geminiModel: data.GEMINI_MODEL,
  geminiTimeoutMs: data.GEMINI_TIMEOUT_MS,
  google: {
    clientId: data.GOOGLE_CLIENT_ID?.trim() || '',
    clientSecret: data.GOOGLE_CLIENT_SECRET?.trim() || '',
    callbackUrl:
      data.GOOGLE_CALLBACK_URL?.trim() || `http://localhost:${data.PORT}/api/auth/google/callback`,
    enabled: Boolean(data.GOOGLE_CLIENT_ID?.trim() && data.GOOGLE_CLIENT_SECRET?.trim()),
  },
  smtp: {
    host: data.SMTP_HOST?.trim() || '',
    port: data.SMTP_PORT,
    secure: Boolean(data.SMTP_SECURE),
    user: data.SMTP_USER?.trim() || '',
    pass: data.SMTP_PASS?.trim() || '',
    from: data.SMTP_FROM,
    enabled: Boolean(data.SMTP_HOST?.trim() && data.SMTP_USER?.trim() && data.SMTP_PASS?.trim()),
  },
  amazon: {
    credentialId: data.AMAZON_CREATORS_CREDENTIAL_ID?.trim() || '',
    credentialSecret: data.AMAZON_CREATORS_CREDENTIAL_SECRET?.trim() || '',
    version: data.AMAZON_CREATORS_VERSION,
    partnerTag: data.AMAZON_PARTNER_TAG?.trim() || '',
    marketplace: data.AMAZON_MARKETPLACE,
    cacheTtlSeconds: data.AMAZON_CACHE_TTL_SECONDS,
    enabled: Boolean(
      data.AMAZON_CREATORS_CREDENTIAL_ID?.trim() &&
        data.AMAZON_CREATORS_CREDENTIAL_SECRET?.trim() &&
        data.AMAZON_PARTNER_TAG?.trim()
    ),
  },
});
