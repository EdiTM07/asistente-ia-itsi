import { describe, it, expect, beforeAll, afterAll } from 'vitest';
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
    container = createContainer({ env });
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

  it('GET /api/v1/admin/system/verify returns all 13 tables, pgvector active, and private bucket', async () => {
    const res = await request(app).get('/api/v1/admin/system/verify');
    expect(res.status).toBe(200);

    for (const table of ITSI_TABLES) {
      expect(typeof res.body.tables[table]).toBe('number');
    }
    expect(res.body.vectorExtension).toEqual({ active: true, schema: 'extensions' });
    expect(res.body.vectorDimensions.expected).toBe(768);
    expect(res.body.storage).toMatchObject({
      bucket: 'documentos-originales',
      exists: true,
      isPrivate: true,
    });
  });
});
