import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import { loadEnv } from '../../src/config/env.js';
import { createContainer } from '../../src/container.js';
import { createApp } from '../../src/app.js';
import { loadLocalSupabaseTestEnv } from '../fixtures/local-env.js';
import { seedAdmin } from '../../src/scripts/seed-admin.js';

const localEnv = loadLocalSupabaseTestEnv();
const RUN_ID = Date.now();
const ADMIN_EMAIL = `admin.settings.${RUN_ID}@itsi.edu.ec`;
const ADMIN_PASSWORD = 'AdminPassword123!';

describe('settings and suggested-questions integration (local Supabase)', () => {
  let container;
  let app;
  let adminUserId;
  let adminAgent;

  const rawEnv = {
    NODE_ENV: 'test',
    PORT: '3000',
    APP_PUBLIC_URL: 'http://localhost:5173',
    CORS_ALLOWED_ORIGINS: 'http://localhost:5173',
    SUPABASE_URL: localEnv.supabaseUrl,
    SUPABASE_PUBLISHABLE_KEY: localEnv.publishableKey,
    SUPABASE_SECRET_KEY: localEnv.secretKey,
    DATABASE_URL: localEnv.databaseUrl,
    DB_POOL_MAX: '5',
    STORAGE_BUCKET: 'documentos-originales',
    COOKIE_SECURE: 'false',
    GEMINI_API_KEY: '',
    SEED_ADMIN_EMAIL: ADMIN_EMAIL,
    SEED_ADMIN_PASSWORD: ADMIN_PASSWORD,
    SEED_ADMIN_NAME: 'Admin Settings',
  };

  beforeAll(async () => {
    const seeded = await seedAdmin(rawEnv);
    adminUserId = seeded.userId;

    const env = loadEnv(rawEnv);
    container = createContainer({ env });
    app = createApp(container);

    adminAgent = request.agent(app);
    const loginRes = await adminAgent.post('/api/v1/auth/login').send({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });
    expect(loginRes.status).toBe(200);
  });

  afterAll(async () => {
    // Restore default threshold in case test modified it
    await container.modules.settings.service.update({ similarity_threshold: 0.55 }, adminUserId);
    await container.identityProvider.deleteUser(adminUserId);
    await container.close();
  });

  it('GET /api/v1/public/config returns defaults and 4 suggested questions', async () => {
    const res = await request(app).get('/api/v1/public/config');
    expect(res.status).toBe(200);
    expect(res.body.welcomeMessage).toBeTruthy();
    expect(res.body.legalNotice).toBeTruthy();
    expect(res.body.consentText).toBeTruthy();
    expect(res.body.maxQuestionChars).toBe(500);
    expect(Array.isArray(res.body.suggestedQuestions)).toBe(true);
    expect(res.body.suggestedQuestions.length).toBeGreaterThanOrEqual(4);
  });

  it('GET/PUT /api/v1/admin/settings reads and updates settings with audit', async () => {
    const getRes = await adminAgent.get('/api/v1/admin/settings');
    expect(getRes.status).toBe(200);
    expect(getRes.body.settings.similarity_threshold).toBe(0.55);

    const putRes = await adminAgent
      .put('/api/v1/admin/settings')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ similarity_threshold: 0.62 });
    expect(putRes.status).toBe(200);
    expect(putRes.body.settings.similarity_threshold).toBe(0.62);
  });

  it('POST /api/v1/admin/settings/test-ai returns clear 503 when GEMINI_API_KEY is absent and 200 with valid AI providers', async () => {
    // 1. Without API key -> clear 503 UPSTREAM_UNAVAILABLE
    const failRes = await adminAgent
      .post('/api/v1/admin/settings/test-ai')
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(failRes.status).toBe(503);
    expect(failRes.body.error.code).toBe('UPSTREAM_UNAVAILABLE');
    expect(failRes.body.error.message).toMatch(/GEMINI_API_KEY/);

    // 2. With mocked working AI providers -> 200 ok
    const okContainer = createContainer({
      env: loadEnv(rawEnv),
      db: container.db,
      identityProvider: container.identityProvider,
      llmProvider: {
        generateJson: vi.fn().mockResolvedValue({
          json: { ok: true, message: 'ok' },
          model: 'gemini-2.5-flash-lite',
          usedFallback: false,
        }),
      },
      embeddingProvider: {
        modelName: 'gemini-embedding-001',
        dimensions: 768,
        embed: vi.fn().mockResolvedValue([new Array(768).fill(0.1)]),
      },
    });
    const okApp = createApp(okContainer);
    const okAgent = request.agent(okApp);
    await okAgent.post('/api/v1/auth/login').send({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });

    const okRes = await okAgent
      .post('/api/v1/admin/settings/test-ai')
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(okRes.status).toBe(200);
    expect(okRes.body).toMatchObject({
      ok: true,
      chatModel: 'gemini-2.5-flash-lite',
      embedModel: 'gemini-embedding-001',
      dimensions: 768,
    });
  });

  it('supports full CRUD for /api/v1/admin/suggested-questions', async () => {
    const createRes = await adminAgent
      .post('/api/v1/admin/suggested-questions')
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ text: '¿Cómo solicito una beca institucional?', position: 99 });
    expect(createRes.status).toBe(201);
    const questionId = createRes.body.question.id;

    const patchRes = await adminAgent
      .patch(`/api/v1/admin/suggested-questions/${questionId}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ isActive: false });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.question.isActive).toBe(false);

    const deleteRes = await adminAgent
      .delete(`/api/v1/admin/suggested-questions/${questionId}`)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(deleteRes.status).toBe(204);
  });
});
