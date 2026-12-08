import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import { loadEnv } from '../../src/config/env.js';
import { createContainer } from '../../src/container.js';
import { createApp } from '../../src/app.js';
import { seedAdmin } from '../../src/scripts/seed-admin.js';
import { loadLocalSupabaseTestEnv } from '../fixtures/local-env.js';

const localEnv = loadLocalSupabaseTestEnv();
const RUN_ID = Date.now();
const ADMIN_EMAIL = `admin.tickets.${RUN_ID}@itsi.edu.ec`;
const ADMIN_PASSWORD = 'AdminPassword123!';

describe('tickets and notifications integration (local Supabase)', () => {
  let container;
  let app;
  let adminUserId;
  let adminAgent;
  let notifierMode = 'ok';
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
    DB_POOL_MAX: '10',
    STORAGE_BUCKET: 'documentos-originales',
    COOKIE_SECURE: 'false',
    SEED_ADMIN_EMAIL: ADMIN_EMAIL,
    SEED_ADMIN_PASSWORD: ADMIN_PASSWORD,
    SEED_ADMIN_NAME: 'Admin Tickets',
  };

  beforeAll(async () => {
    const seeded = await seedAdmin(rawEnv);
    adminUserId = seeded.userId;

    const notifier = {
      send: vi.fn(async () => {
        if (notifierMode === 'down') {
          return { ok: false, error: 'n8n unreachable (ECONNREFUSED)' };
        }
        return { ok: true, status: 200 };
      }),
    };

    const env = loadEnv(rawEnv);
    container = createContainer({
      env,
      notifier,
      notificationRetryOptions: {
        maxAttempts: 3,
        baseDelayMs: 1,
        sleep: async () => {},
      },
    });
    app = createApp(container);

    adminAgent = request.agent(app);
    const loginRes = await adminAgent.post('/api/v1/auth/login').send({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });
    expect(loginRes.status).toBe(200);
  });

  afterAll(async () => {
    if (createdTicketCodes.length > 0) {
      await container.db.query(`DELETE FROM itsi.tickets WHERE ticket_code = ANY($1::text[])`, [
        createdTicketCodes,
      ]);
    }
    await container.identityProvider.deleteUser(adminUserId);
    await container.close();
  });

  it('rejects contact info without explicit LOPDP consent', async () => {
    const res = await request(app).post('/api/v1/tickets').send({
      summary: 'Necesito ayuda con un certificado de matrícula.',
      contactName: 'Juan Pérez',
      contactInfo: 'juan@itsi.edu.ec',
      consent: false,
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('generates 20 unique atomic ITSI-AAAA-NNNN codes under concurrent creation and exposes zero PII on public status', async () => {
    notifierMode = 'ok';

    const requests = Array.from({ length: 20 }, (_, idx) =>
      request(app)
        .post('/api/v1/tickets')
        .send({
          summary: `Consulta concurrente #${idx + 1} (${RUN_ID}) sobre trámites de secretaría.`,
          contactName: `Estudiante ${idx + 1}`,
          contactInfo: `est${idx + 1}@itsi.edu.ec`,
          consent: true,
        }),
    );

    const responses = await Promise.all(requests);
    const codes = responses.map((r) => {
      expect(r.status).toBe(201);
      expect(r.body.ticketCode).toMatch(/^ITSI-\d{4}-\d{4,}$/);
      return r.body.ticketCode;
    });
    createdTicketCodes.push(...codes);

    expect(new Set(codes).size).toBe(20);

    // Public status endpoint NEVER exposes personal data or summary
    const statusRes = await request(app).get(`/api/v1/tickets/${codes[0]}/status`);
    expect(statusRes.status).toBe(200);
    expect(Object.keys(statusRes.body).sort()).toEqual(['createdAt', 'status', 'updatedAt']);
    expect(statusRes.body.contactName).toBeUndefined();
    expect(statusRes.body.contactInfo).toBeUndefined();
    expect(statusRes.body.summary).toBeUndefined();
  });

  it('preserves ticket with notified=false when n8n is down, then resends manually, updates status, exports CSV, and tests webhook', async () => {
    notifierMode = 'down';

    const createRes = await request(app)
      .post('/api/v1/tickets')
      .send({
        summary: `Ticket con n8n caído (${RUN_ID}) para probar reenvío manual.`,
        contactName: 'María López',
        contactInfo: 'maria@itsi.edu.ec',
        consent: true,
      });
    expect(createRes.status).toBe(201);
    const code = createRes.body.ticketCode;
    createdTicketCodes.push(code);

    const listRes = await adminAgent.get(`/api/v1/admin/tickets?code=${encodeURIComponent(code)}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.tickets).toHaveLength(1);
    const ticket = listRes.body.tickets[0];
    expect(ticket.notified).toBe(false);
    expect(ticket.notifyAttempts).toBe(3);
    expect(ticket.notifyLastError).toContain('ECONNREFUSED');

    // Bring n8n back up -> manual resend succeeds
    notifierMode = 'ok';
    const resendRes = await adminAgent
      .post(`/api/v1/admin/tickets/${ticket.id}/notify`)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(resendRes.status).toBe(200);
    expect(resendRes.body.ok).toBe(true);
    expect(resendRes.body.ticket.notified).toBe(true);
    expect(resendRes.body.ticket.notifyAttempts).toBe(4);
    expect(resendRes.body.ticket.notifyLastError).toBeNull();

    // Update ticket status to cerrado
    const patchRes = await adminAgent
      .patch(`/api/v1/admin/tickets/${ticket.id}`)
      .set('X-Requested-With', 'XMLHttpRequest')
      .send({ status: 'cerrado', resolutionNote: 'Atendido en ventanilla.' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.ticket.status).toBe('cerrado');
    expect(patchRes.body.ticket.closedAt).toBeTruthy();

    // Export CSV
    const csvRes = await adminAgent.get(
      `/api/v1/admin/tickets/export.csv?code=${encodeURIComponent(code)}`,
    );
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain('Código,Área sugerida,Estado');
    expect(csvRes.text).toContain(code);

    // Test webhook settings endpoint
    const testWebhookRes = await adminAgent
      .post('/api/v1/admin/settings/test-webhook')
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(testWebhookRes.status).toBe(200);
    expect(testWebhookRes.body.ok).toBe(true);
  });
});
