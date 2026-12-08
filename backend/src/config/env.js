import { z } from 'zod';

/**
 * @typedef {Object} AppEnv
 * @property {'development'|'test'|'production'} nodeEnv
 * @property {string} tz
 * @property {number} port
 * @property {string} appPublicUrl
 * @property {string[]} corsAllowedOrigins
 * @property {string[]} allowedEmbedOrigins
 * @property {string} supabaseUrl
 * @property {string} supabasePublishableKey
 * @property {string} supabaseSecretKey
 * @property {string} databaseUrl
 * @property {number} dbPoolMax
 * @property {string} storageBucket
 * @property {boolean} cookieSecure
 * @property {string} accessCookieName
 * @property {string} refreshCookieName
 * @property {number} maxUploadMb
 * @property {string} logLevel
 */

/**
 * Parses a comma-separated list of origins into trimmed non-empty strings.
 * @param {string} value
 * @returns {string[]}
 */
function parseCsvList(value) {
  if (!value) {
    return [];
  }
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  TZ: z.string().min(1).default('America/Guayaquil'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  APP_PUBLIC_URL: z.string().url().default('http://localhost:5173'),
  CORS_ALLOWED_ORIGINS: z.string().default('http://localhost:5173'),
  ALLOWED_EMBED_ORIGINS: z.string().default(''),
  SUPABASE_URL: z.string().url('SUPABASE_URL must be a valid URL'),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1, 'SUPABASE_PUBLISHABLE_KEY is required'),
  SUPABASE_SECRET_KEY: z.string().min(1, 'SUPABASE_SECRET_KEY is required'),
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required')
    .refine(
      (val) => val.startsWith('postgres://') || val.startsWith('postgresql://'),
      'DATABASE_URL must start with postgres:// or postgresql://',
    ),
  DB_POOL_MAX: z.coerce.number().int().min(1).max(20).default(5),
  STORAGE_BUCKET: z.string().min(1).default('documentos-originales'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((val) => val === 'true'),
  ACCESS_COOKIE_NAME: z.string().min(1).default('itsi_at'),
  REFRESH_COOKIE_NAME: z.string().min(1).default('itsi_rt'),
  MAX_UPLOAD_MB: z.coerce.number().int().min(1).max(50).default(20),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  GEMINI_API_KEY: z.string().default(''),
  GEMINI_CHAT_MODEL: z.string().default('gemini-2.5-flash-lite'),
  GEMINI_FALLBACK_MODEL: z.string().default('gemini-2.5-flash'),
  GEMINI_EMBED_MODEL: z.string().default('gemini-embedding-001'),
  EMBEDDING_DIMENSIONS: z.coerce.number().int().min(1).max(3072).default(768),
  N8N_WEBHOOK_URL: z.string().default(''),
  N8N_WEBHOOK_SECRET: z.string().default(''),
});

/**
 * Validates and normalizes environment variables. Throws an Error with a clear
 * summary of missing/invalid variables if validation fails.
 * @param {Record<string, string | undefined>} [rawEnv=process.env]
 * @returns {AppEnv}
 */
export function loadEnv(rawEnv = process.env) {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }

  const data = result.data;
  return Object.freeze({
    nodeEnv: data.NODE_ENV,
    tz: data.TZ,
    port: data.PORT,
    appPublicUrl: data.APP_PUBLIC_URL,
    corsAllowedOrigins: parseCsvList(data.CORS_ALLOWED_ORIGINS),
    allowedEmbedOrigins: parseCsvList(data.ALLOWED_EMBED_ORIGINS),
    supabaseUrl: data.SUPABASE_URL,
    supabasePublishableKey: data.SUPABASE_PUBLISHABLE_KEY,
    supabaseSecretKey: data.SUPABASE_SECRET_KEY,
    databaseUrl: data.DATABASE_URL,
    dbPoolMax: data.DB_POOL_MAX,
    storageBucket: data.STORAGE_BUCKET,
    cookieSecure: data.COOKIE_SECURE,
    accessCookieName: data.ACCESS_COOKIE_NAME,
    refreshCookieName: data.REFRESH_COOKIE_NAME,
    maxUploadMb: data.MAX_UPLOAD_MB,
    logLevel: data.LOG_LEVEL,
    geminiApiKey: data.GEMINI_API_KEY,
    geminiChatModel: data.GEMINI_CHAT_MODEL || 'gemini-2.5-flash-lite',
    geminiFallbackModel: data.GEMINI_FALLBACK_MODEL || 'gemini-2.5-flash',
    geminiEmbedModel: data.GEMINI_EMBED_MODEL || 'gemini-embedding-001',
    embeddingDimensions: data.EMBEDDING_DIMENSIONS,
    n8nWebhookUrl: data.N8N_WEBHOOK_URL,
    n8nWebhookSecret: data.N8N_WEBHOOK_SECRET,
  });
}
