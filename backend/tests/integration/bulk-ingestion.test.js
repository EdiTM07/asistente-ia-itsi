import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import { loadEnv } from '../../src/config/env.js';
import { createContainer } from '../../src/container.js';
import { createApp } from '../../src/app.js';
import { seedAdmin } from '../../src/scripts/seed-admin.js';
import { loadLocalSupabaseTestEnv } from '../fixtures/local-env.js';
import { buildMinimalPdf } from '../fixtures/sample-files.js';

const localEnv = loadLocalSupabaseTestEnv();
const RUN_ID = Date.now();
const ADMIN_EMAIL = `admin.bulk.${RUN_ID}@itsi.edu.ec`;
const ADMIN_PASSWORD = 'AdminPassword123!';

describe('bulk ingestion integration (local Supabase)', () => {
  let container;
  let app;
  let adminUserId;
  let adminAgent;
  let shouldFailOnce = false;
  let concurrentEmbeds = 0;
  let maxConcurrentEmbeds = 0;
  const createdBatchIds = [];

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
    SEED_ADMIN_NAME: 'Admin Bulk',
  };

  beforeAll(async () => {
    const seeded = await seedAdmin(rawEnv);
    adminUserId = seeded.userId;

    const embeddingProvider = {
      dimensions: 768,
      modelName: 'test-bulk-embed-768',
      embed: vi.fn(async (texts) => {
        concurrentEmbeds += 1;
        maxConcurrentEmbeds = Math.max(maxConcurrentEmbeds, concurrentEmbeds);
        try {
          if (shouldFailOnce) {
            shouldFailOnce = false;
            throw new Error('Cuota temporal agotada');
          }
          return texts.map((_, idx) => {
            const vec = new Array(768).fill(0);
            vec[idx % 768] = 1;
            return vec;
          });
        } finally {
          concurrentEmbeds -= 1;
        }
      }),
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
    await container.jobQueue.waitForIdle();
    // Clean up all documents created by this test run
    const docsRes = await container.db.query(
      `SELECT id FROM itsi.documents WHERE doc_code LIKE $1`,
      [`BULK-${RUN_ID}-%`],
    );
    for (const row of docsRes.rows) {
      await container.modules.documents.service.remove(row.id, adminUserId).catch(() => {});
    }
    for (const batchId of createdBatchIds) {
      await container.db.query(`DELETE FROM itsi.ingestion_batches WHERE id = $1`, [batchId]);
    }
    await container.identityProvider.deleteUser(adminUserId);
    await container.close();
  });

  it('previews files + manifest without persisting anything', async () => {
    const manifestCsv = Buffer.from(
      'archivo,doc_code,titulo,tipo,version,estado\n' +
        `ok.md,BULK-${RUN_ID}-PRE1,Documento Preview,instructivo,2026-01,vigente\n` +
        `scan.pdf,BULK-${RUN_ID}-PRE2,PDF Escaneado,circular,2026-01,vigente\n`,
      'utf8',
    );

    const res = await adminAgent
      .post('/api/v1/admin/documents/bulk/preview')
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('manifest', manifestCsv, 'manifiesto.csv')
      .attach('files', Buffer.from('## Requisitos\nDocumento oficial de prueba.', 'utf8'), 'ok.md')
      .attach('files', buildMinimalPdf(''), 'scan.pdf');

    expect(res.status).toBe(200);
    expect(res.body.manifestErrors).toEqual([]);
    const okItem = res.body.items.find((i) => i.fileName === 'ok.md');
    const scanItem = res.body.items.find((i) => i.fileName === 'scan.pdf');
    expect(okItem.status).toBe('ok');
    expect(scanItem.status).toBe('error');
    expect(scanItem.reasons.join(' ')).toMatch(/OCR/);
  });

  it('processes a 20-file batch with 2 invalid files sequentially, downloads CSV report, and keeps going on errors', async () => {
    const manifestRows = ['archivo,doc_code,titulo,tipo,version,estado'];
    let reqBuilder = adminAgent
      .post('/api/v1/admin/documents/bulk')
      .set('X-Requested-With', 'XMLHttpRequest');

    // 18 valid Markdown files
    for (let i = 1; i <= 18; i += 1) {
      const name = `doc-${String(i).padStart(2, '0')}.md`;
      const code = `BULK-${RUN_ID}-D${i}`;
      manifestRows.push(`${name},${code},Trámite de prueba ${i},instructivo,2026-01,vigente`);
      reqBuilder = reqBuilder.attach(
        'files',
        Buffer.from(
          `## Trámite ${i}\nInstrucciones oficiales del trámite administrativo número ${i}.`,
          'utf8',
        ),
        name,
      );
    }

    // 2 invalid files: 1 fake PDF signature + 1 scanned PDF
    manifestRows.push(`bad-sig.pdf,BULK-${RUN_ID}-ERR1,PDF Corrupto,circular,2026-01,vigente`);
    manifestRows.push(`scanned.pdf,BULK-${RUN_ID}-ERR2,PDF Escaneado,circular,2026-01,vigente`);
    reqBuilder = reqBuilder
      .attach('files', Buffer.from('esto no es un pdf real', 'utf8'), 'bad-sig.pdf')
      .attach('files', buildMinimalPdf(''), 'scanned.pdf')
      .attach('manifest', Buffer.from(manifestRows.join('\n'), 'utf8'), 'manifiesto.csv');

    const startRes = await reqBuilder;
    expect(startRes.status).toBe(202);
    expect(startRes.body.total).toBe(20);
    const { batchId } = startRes.body;
    createdBatchIds.push(batchId);

    // Wait for sequential background queue to complete all 20 files
    await container.jobQueue.waitForIdle();

    const statusRes = await adminAgent.get(`/api/v1/admin/documents/bulk/${batchId}`);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.batch.status).toBe('con_errores');
    expect(statusRes.body.batch.summary).toEqual({
      ready: 18,
      omitted: 0,
      error: 2,
      pending: 0,
    });
    expect(maxConcurrentEmbeds).toBe(1);

    // Download CSV report
    const reportRes = await adminAgent.get(`/api/v1/admin/documents/bulk/${batchId}/report.csv`);
    expect(reportRes.status).toBe(200);
    expect(reportRes.text).toContain('Archivo,Código,Estado,Fragmentos,Mensaje');
    expect(reportRes.text).toContain('bad-sig.pdf');
    expect(reportRes.text).toContain('scanned.pdf');
  }, 30_000);

  it('retries failed items and recovers batches interrupted by a restart', async () => {
    // 1. Trigger a transient failure on first run, then retry-failed succeeds
    shouldFailOnce = true;
    const retryMd = Buffer.from(
      [
        '---',
        `doc_id: BULK-${RUN_ID}-RETRY`,
        'titulo: Documento para reintento',
        'tipo: circular',
        'version: 2026-01',
        'estado: vigente',
        '---',
        '## Contenido',
        'Texto oficial para probar el reintento de ítems fallidos en carga masiva.',
      ].join('\n'),
      'utf8',
    );

    const startRes = await adminAgent
      .post('/api/v1/admin/documents/bulk')
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('files', retryMd, 'retry.md');
    expect(startRes.status).toBe(202);
    const { batchId } = startRes.body;
    createdBatchIds.push(batchId);

    await container.jobQueue.waitForIdle();

    const afterFail = await adminAgent.get(`/api/v1/admin/documents/bulk/${batchId}`);
    expect(afterFail.body.batch.status).toBe('con_errores');
    expect(afterFail.body.batch.summary.error).toBe(1);

    const retryRes = await adminAgent
      .post(`/api/v1/admin/documents/bulk/${batchId}/retry-failed`)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(retryRes.status).toBe(202);
    expect(retryRes.body.requeuedCount).toBe(1);

    await container.jobQueue.waitForIdle();

    const afterRetry = await adminAgent.get(`/api/v1/admin/documents/bulk/${batchId}`);
    expect(afterRetry.body.batch.status).toBe('completado');
    expect(afterRetry.body.batch.summary.ready).toBe(1);

    // 2. Simulate an interrupted batch left in 'embeddings' state after a restart
    const tempPath = `temp/batches/recover-${RUN_ID}/recover.md`;
    const recoverBuf = Buffer.from(
      [
        '---',
        `doc_id: BULK-${RUN_ID}-RECOVER`,
        'titulo: Documento recuperado tras reinicio',
        'tipo: instructivo',
        'version: 2026-01',
        'estado: vigente',
        '---',
        '## Recuperación',
        'Contenido oficial recuperado automáticamente al reiniciar el backend.',
      ].join('\n'),
      'utf8',
    );
    await container.fileStorage.save(tempPath, recoverBuf, 'text/markdown');

    const batchRow = await container.db.query(
      `INSERT INTO itsi.ingestion_batches (created_by, status, total) VALUES ($1, 'procesando', 1) RETURNING id`,
      [adminUserId],
    );
    const recoverBatchId = batchRow.rows[0].id;
    createdBatchIds.push(recoverBatchId);

    await container.db.query(
      `INSERT INTO itsi.ingestion_items (batch_id, file_name, status, temp_path) VALUES ($1, 'recover.md', 'embeddings', $2)`,
      [recoverBatchId, tempPath],
    );

    const recoveredIds = await container.modules.bulkIngestion.service.recoverInterruptedBatches();
    expect(recoveredIds).toContain(recoverBatchId);

    await container.jobQueue.waitForIdle();

    const recoveredStatus = await adminAgent.get(`/api/v1/admin/documents/bulk/${recoverBatchId}`);
    expect(recoveredStatus.body.batch.status).toBe('completado');
    expect(recoveredStatus.body.batch.summary.ready).toBe(1);
  });
});
