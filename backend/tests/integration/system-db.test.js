import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import { loadEnv } from '../../src/config/env.js';
import { createContainer } from '../../src/container.js';
import { createApp } from '../../src/app.js';
import { ITSI_TABLES } from '../../src/config/constants.js';

const LOCAL_DB_URL =
  process.env.TEST_DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

describe('system routes integration (local Supabase)', () => {
  let container;
  let app;

  beforeAll(() => {
    const env = loadEnv({
      NODE_ENV: 'test',
      PORT: '3000',
      APP_PUBLIC_URL: 'http://localhost:5173',
      CORS_ALLOWED_ORIGINS: 'http://localhost:5173',
      SUPABASE_URL: 'http://127.0.0.1:54321',
      SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
      SUPABASE_SECRET_KEY: 'sb_secret_test',
      DATABASE_URL: LOCAL_DB_URL,
      DB_POOL_MAX: '5',
      STORAGE_BUCKET: 'documentos-originales',
    });

    const mockIdentity = {
      verify: vi.fn().mockRejectedValue(new Error('invalid')),
      signIn: vi.fn(),
      refresh: vi.fn(),
      createUser: vi.fn(),
      updateUser: vi.fn(),
      deleteUser: vi.fn(),
      signOut: vi.fn(),
    };

    container = createContainer({ env, identityProvider: mockIdentity });
    app = createApp(container);
  });

  afterAll(async () => {
    await container.close();
  });

  it('GET /api/v1/health succeeds against local Supabase', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', db: 'ok' });
  });

  it('GET /api/v1/admin/system/verify rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/v1/admin/system/verify');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('system.service.verifySystem returns all 13 tables, pgvector active, and private bucket', async () => {
    const result = await container.modules.system.service.verifySystem();

    for (const table of ITSI_TABLES) {
      expect(typeof result.tables[table]).toBe('number');
    }
    expect(result.vectorExtension).toEqual({ active: true, schema: 'extensions' });
    expect(result.vectorDimensions.expected).toBe(768);
    expect(result.storage).toMatchObject({
      bucket: 'documentos-originales',
      exists: true,
      isPrivate: true,
    });
  });
});
