import { describe, it, expect } from 'vitest';
import { loadEnv } from '../../../src/config/env.js';

const VALID_ENV = {
  NODE_ENV: 'test',
  PORT: '3000',
  APP_PUBLIC_URL: 'http://localhost:5173',
  CORS_ALLOWED_ORIGINS: 'http://localhost:5173, https://itsi.edu.ec',
  SUPABASE_URL: 'http://127.0.0.1:54321',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
  SUPABASE_SECRET_KEY: 'sb_secret_test',
  DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres',
  DB_POOL_MAX: '5',
  STORAGE_BUCKET: 'documentos-originales',
  COOKIE_SECURE: 'false',
};

describe('loadEnv', () => {
  it('parses valid environment variables and normalizes lists', () => {
    const env = loadEnv(VALID_ENV);

    expect(env.nodeEnv).toBe('test');
    expect(env.port).toBe(3000);
    expect(env.corsAllowedOrigins).toEqual(['http://localhost:5173', 'https://itsi.edu.ec']);
    expect(env.cookieSecure).toBe(false);
    expect(env.dbPoolMax).toBe(5);
  });

  it('throws a clear error listing missing required variables', () => {
    expect(() => loadEnv({})).toThrow(/Invalid environment configuration/);
    expect(() => loadEnv({})).toThrow(/SUPABASE_URL/);
    expect(() => loadEnv({})).toThrow(/DATABASE_URL/);
    expect(() => loadEnv({})).toThrow(/SUPABASE_SECRET_KEY/);
  });

  it('rejects a malformed DATABASE_URL', () => {
    expect(() =>
      loadEnv({
        ...VALID_ENV,
        DATABASE_URL: 'mysql://localhost:3306/db',
      }),
    ).toThrow(/DATABASE_URL must start with postgres/);
  });
});
