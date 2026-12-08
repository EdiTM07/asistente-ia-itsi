import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { loadEnv } from '../../src/config/env.js';
import { createContainer } from '../../src/container.js';
import { createApp } from '../../src/app.js';
import { seedAdmin } from '../../src/scripts/seed-admin.js';
import { purgeOldData } from '../../src/scripts/purge-old-data.js';
import { loadLocalSupabaseTestEnv } from '../fixtures/local-env.js';

const localEnv = loadLocalSupabaseTestEnv();
const RUN_ID = Date.now();
const ADMIN_EMAIL = `admin.phase10.${RUN_ID}@itsi.edu.ec`;
const ADMIN_PASSWORD = 'AdminPassword123!';

describe('metrics, audit, sample-data, and retention purge integration (local Supabase)', () => {
  let container;
  let app;
  let adminUserId;
  let adminAgent;
  const testSessionId = randomUUID();
  const oldSessionId = randomUUID();
  const createdTicketCodes = [];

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
    SEED_ADMIN_EMAIL: ADMIN_EMAIL,
    SEED_ADMIN_PASSWORD: ADMIN_PASSWORD,
    SEED_ADMIN_NAME: 'Admin Phase 10',
  };

  beforeAll(async () => {
    const seeded = await seedAdmin(rawEnv);
    adminUserId = seeded.userId;

    const embeddingProvider = {
      dimensions: 768,
      modelName: 'test-sample-768',
      embed: vi.fn(async (texts) =>
        texts.map((_, idx) => {
          const vec = new Array(768).fill(0);
          vec[(idx + 200) % 768] = 1;
          return vec;
        }),
      ),
    };

    const env = loadEnv(rawEnv);
    container = createContainer({ env, embeddingProvider });
    app = createApp(container);

    adminAgent = request.agent(app);
    const loginRes = await adminAgent.post('/api/v1/auth/login').send({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });
    expect(loginRes.status).toBe(200);
  });

  afterAll(async () => {
    await container.db.query(`DELETE FROM itsi.conversations WHERE session_id = ANY($1::text[])`, [
      [testSessionId, oldSessionId],
    ]);
    if (createdTicketCodes.length > 0) {
      await container.db.query(`DELETE FROM itsi.tickets WHERE ticket_code = ANY($1::text[])`, [
        createdTicketCodes,
      ]);
    }
    await container.identityProvider.deleteUser(adminUserId);
    await container.close();
  });

  it('loads and clears sample data, toggles showDemoNotice, and verifies vector dims 768', async () => {
    const loadRes = await adminAgent
      .post('/api/v1/admin/system/sample-data')
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(loadRes.status).toBe(200);
    expect(loadRes.body.uploaded + loadRes.body.omitted).toBe(8);
    expect(loadRes.body.keyFactsImported).toBe(8);
    expect(loadRes.body.showDemoNotice).toBe(true);

    const cfgAfterLoad = await request(app).get('/api/v1/public/config');
    expect(cfgAfterLoad.body.showDemoNotice).toBe(true);

    const verifyRes = await adminAgent.get('/api/v1/admin/system/verify');
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.tables.documents).toBeGreaterThanOrEqual(8);
    expect(verifyRes.body.tables.chunks).toBeGreaterThan(0);
    expect(verifyRes.body.vectorDimensions.sample).toBe(768);
    expect(verifyRes.body.storage).toMatchObject({ exists: true, isPrivate: true });

    const clearRes = await adminAgent
      .delete('/api/v1/admin/system/sample-data')
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(clearRes.status).toBe(200);
    expect(clearRes.body.deletedDocuments).toBeGreaterThanOrEqual(8);
    expect(clearRes.body.showDemoNotice).toBe(false);

    const cfgAfterClear = await request(app).get('/api/v1/public/config');
    expect(cfgAfterClear.body.showDemoNotice).toBe(false);
  }, 30_000);

  it('computes metrics summary/timeseries, groups unanswered questions, marks handled, and lists audit log', async () => {
    const convRes = await container.db.query(
      `INSERT INTO itsi.conversations (session_id, channel) VALUES ($1, 'web') RETURNING id`,
      [testSessionId],
    );
    const convId = convRes.rows[0].id;
    const uniqueQuestion = `¿Pregunta sin cobertura ${RUN_ID}?`;

    // Two repeated unanswered questions
    const assistantIds = [];
    for (let i = 0; i < 2; i += 1) {
      await container.db.query(
        `INSERT INTO itsi.messages (conversation_id, role, content) VALUES ($1, 'user', $2)`,
        [convId, uniqueQuestion],
      );
      const aRes = await container.db.query(
        `INSERT INTO itsi.messages (conversation_id, role, content, confidence, requires_human, suggested_area)
         VALUES ($1, 'assistant', 'No encontré esa información.', 'baja', true, 'Secretaría')
         RETURNING id`,
        [convId],
      );
      assistantIds.push(aRes.rows[0].id);
    }

    const summaryRes = await adminAgent.get('/api/v1/admin/metrics/summary');
    expect(summaryRes.status).toBe(200);
    expect(summaryRes.body.summary.queriesToday).toBeGreaterThanOrEqual(2);

    const tsRes = await adminAgent.get('/api/v1/admin/metrics/timeseries?range=7d');
    expect(tsRes.status).toBe(200);
    expect(tsRes.body.series).toHaveLength(7);

    const unansRes = await adminAgent.get('/api/v1/admin/questions/unanswered');
    expect(unansRes.status).toBe(200);
    const grouped = unansRes.body.questions.find(
      (q) => q.normalizedQuestion === uniqueQuestion.toLowerCase(),
    );
    expect(grouped).toBeTruthy();
    expect(grouped.count).toBe(2);

    const handleRes = await adminAgent
      .patch(`/api/v1/admin/questions/${assistantIds[0]}/handled`)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(handleRes.status).toBe(200);
    expect(handleRes.body).toEqual({ ok: true });

    const auditRes = await adminAgent.get('/api/v1/admin/audit?action=question.handled');
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.entries.some((e) => e.entityId === assistantIds[0])).toBe(true);
  });

  it('purges expired messages and anonymizes old closed tickets via purgeOldData', async () => {
    const oldConv = await container.db.query(
      `INSERT INTO itsi.conversations (session_id, channel, created_at)
       VALUES ($1, 'web', now() - INTERVAL '120 days')
       RETURNING id`,
      [oldSessionId],
    );
    const oldConvId = oldConv.rows[0].id;
    await container.db.query(
      `INSERT INTO itsi.messages (conversation_id, role, content, created_at)
       VALUES ($1, 'user', 'Mensaje antiguo', now() - INTERVAL '120 days')`,
      [oldConvId],
    );

    const oldCode = `ITSI-2025-${String(RUN_ID).slice(-4)}`;
    createdTicketCodes.push(oldCode);
    await container.db.query(
      `INSERT INTO itsi.tickets (ticket_code, suggested_area, summary, contact_name, contact_info, consent, status, closed_at)
       VALUES ($1, 'Otro', 'Ticket antiguo cerrado', 'Persona Antigua', 'antiguo@itsi.edu.ec', true, 'cerrado', now() - INTERVAL '120 days')`,
      [oldCode],
    );

    const result = await purgeOldData({ db: container.db, retentionDays: 90, dryRun: false });
    expect(result.deletedMessages).toBeGreaterThanOrEqual(1);
    expect(result.anonymizedTickets).toBeGreaterThanOrEqual(1);

    const ticketAfter = await container.db.query(
      `SELECT contact_name, contact_info FROM itsi.tickets WHERE ticket_code = $1`,
      [oldCode],
    );
    expect(ticketAfter.rows[0].contact_name).toBeNull();
    expect(ticketAfter.rows[0].contact_info).toBeNull();
  });
});
