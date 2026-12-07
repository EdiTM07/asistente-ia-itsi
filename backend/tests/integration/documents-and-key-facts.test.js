import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import { loadEnv } from '../../src/config/env.js';
import { createContainer } from '../../src/container.js';
import { createApp } from '../../src/app.js';
import { NotFoundError } from '../../src/core/errors/index.js';
import { seedAdmin } from '../../src/scripts/seed-admin.js';
import { loadLocalSupabaseTestEnv } from '../fixtures/local-env.js';
import { buildMinimalDocx, buildMinimalPdf } from '../fixtures/sample-files.js';

const localEnv = loadLocalSupabaseTestEnv();
const RUN_ID = Date.now();
const ADMIN_EMAIL = `admin.docs.${RUN_ID}@itsi.edu.ec`;
const ADMIN_PASSWORD = 'AdminPassword123!';

/**
 * Deterministic 768-dim unit vector for integration tests (no external AI quota used).
 */
function buildDeterministicEmbeddingProvider() {
  return {
    dimensions: 768,
    modelName: 'test-embedding-768',
    embed: vi.fn(async (texts) =>
      texts.map((_, idx) => {
        const vec = new Array(768).fill(0);
        vec[idx % 768] = 1;
        return vec;
      }),
    ),
  };
}

describe('documents, storage, and key-facts integration (local Supabase)', () => {
  let container;
  let app;
  let adminUserId;
  let adminAgent;
  const createdDocIds = [];
  const createdKeyFactIds = [];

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
    SEED_ADMIN_NAME: 'Admin Docs',
  };

  beforeAll(async () => {
    const seeded = await seedAdmin(rawEnv);
    adminUserId = seeded.userId;

    const env = loadEnv(rawEnv);
    container = createContainer({
      env,
      embeddingProvider: buildDeterministicEmbeddingProvider(),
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
    for (const id of createdKeyFactIds) {
      await container.db.query('DELETE FROM itsi.key_facts WHERE id = $1', [id]);
    }
    for (const id of createdDocIds) {
      try {
        await container.modules.documents.service.remove(id, adminUserId);
      } catch {
        // Already deleted by test
      }
    }
    await container.identityProvider.deleteUser(adminUserId);
    await container.close();
  });

  it('uploads .md, skips exact duplicate, supersedes prior version, reprocesses, and deletes BD + Storage', async () => {
    const docCode = `TEST-MD-${RUN_ID}`;
    const mdV1 = Buffer.from(
      [
        '---',
        `doc_id: ${docCode}`,
        'titulo: Instructivo de Matrícula Prueba',
        'tipo: instructivo',
        'version: 2026-01',
        'vigencia_desde: 2026-01-15',
        'estado: vigente',
        '---',
        '## Requisitos',
        'Presentar cédula original, título de bachiller refrendado y comprobante de pago en Secretaría General del ITSI.',
      ].join('\n'),
      'utf8',
    );

    // 1. Upload v1
    const uploadV1 = await adminAgent
      .post('/api/v1/admin/documents')
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', mdV1, 'matricula-v1.md');
    expect(uploadV1.status).toBe(201);
    expect(uploadV1.body.status).toBe('listo');
    expect(uploadV1.body.chunksCreated).toBeGreaterThanOrEqual(1);
    const docV1 = uploadV1.body.document;
    createdDocIds.push(docV1.id);

    // Verify original file exists in private Supabase Storage
    const storedBuf = await container.fileStorage.read(docV1.filePath);
    expect(storedBuf.equals(mdV1)).toBe(true);

    // Verify 768-dim embedding in DB
    const dimRes = await container.db.query(
      'SELECT extensions.vector_dims(embedding) AS dims FROM itsi.chunks WHERE document_id = $1 LIMIT 1',
      [docV1.id],
    );
    expect(dimRes.rows[0].dims).toBe(768);

    // 2. Upload exact duplicate -> omitido
    const dupRes = await adminAgent
      .post('/api/v1/admin/documents')
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', mdV1, 'matricula-v1.md');
    expect(dupRes.status).toBe(200);
    expect(dupRes.body.status).toBe('omitido');
    expect(dupRes.body.reason).toBe('duplicate_hash');

    // 3. Upload v2 -> supersedes v1 to 'derogado' in the same transaction
    const mdV2 = Buffer.from(
      [
        '---',
        `doc_id: ${docCode}`,
        'titulo: Instructivo de Matrícula Prueba',
        'tipo: instructivo',
        'version: 2026-02',
        'vigencia_desde: 2026-02-01',
        'estado: vigente',
        '---',
        '## Requisitos actualizados',
        'Presentar cédula, título de bachiller y formulario digital firmado.',
      ].join('\n'),
      'utf8',
    );

    const uploadV2 = await adminAgent
      .post('/api/v1/admin/documents')
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', mdV2, 'matricula-v2.md');
    expect(uploadV2.status).toBe(201);
    expect(uploadV2.body.supersededCount).toBe(1);
    const docV2 = uploadV2.body.document;
    createdDocIds.push(docV2.id);

    const v1After = await adminAgent.get(`/api/v1/admin/documents/${docV1.id}`);
    expect(v1After.status).toBe(200);
    expect(v1After.body.document.status).toBe('derogado');

    // 4. Reprocess v2
    const reprocessRes = await adminAgent
      .post(`/api/v1/admin/documents/${docV2.id}/reprocess`)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(reprocessRes.status).toBe(200);
    expect(reprocessRes.body.status).toBe('listo');

    // 5. Delete v1 -> removes from DB AND from Supabase Storage
    const delRes = await adminAgent
      .delete(`/api/v1/admin/documents/${docV1.id}`)
      .set('X-Requested-With', 'XMLHttpRequest');
    expect(delRes.status).toBe(204);

    await expect(container.fileStorage.read(docV1.filePath)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('uploads selectable .pdf and .docx, and marks scanned .pdf as requiere_ocr without saving', async () => {
    const pdfBuf = buildMinimalPdf(
      'Calendario academico oficial del Instituto Tecnologico Superior Ibarra para matriculas ordinarias.',
    );
    const pdfRes = await adminAgent
      .post('/api/v1/admin/documents')
      .set('X-Requested-With', 'XMLHttpRequest')
      .field('doc_code', `TEST-PDF-${RUN_ID}`)
      .field('titulo', 'Calendario PDF')
      .field('tipo', 'calendario')
      .field('version', '2026-01')
      .attach('file', pdfBuf, 'calendario.pdf');
    expect(pdfRes.status).toBe(201);
    expect(pdfRes.body.status).toBe('listo');
    createdDocIds.push(pdfRes.body.document.id);

    const docxBuf = buildMinimalDocx([
      'Circular de Aranceles',
      'El certificado de matrícula tiene un costo de 5 dólares americanos.',
    ]);
    const docxRes = await adminAgent
      .post('/api/v1/admin/documents')
      .set('X-Requested-With', 'XMLHttpRequest')
      .field('doc_code', `TEST-DOCX-${RUN_ID}`)
      .field('titulo', 'Circular DOCX')
      .field('tipo', 'circular')
      .field('version', '2026-01')
      .attach('file', docxBuf, 'circular.docx');
    expect(docxRes.status).toBe(201);
    expect(docxRes.body.status).toBe('listo');
    createdDocIds.push(docxRes.body.document.id);

    const scannedPdf = buildMinimalPdf('');
    const ocrRes = await adminAgent
      .post('/api/v1/admin/documents')
      .set('X-Requested-With', 'XMLHttpRequest')
      .field('doc_code', `TEST-SCAN-${RUN_ID}`)
      .field('titulo', 'Escaneado')
      .field('tipo', 'circular')
      .field('version', '2026-01')
      .attach('file', scannedPdf, 'escaneado.pdf');
    expect(ocrRes.status).toBe(200);
    expect(ocrRes.body.status).toBe('requiere_ocr');
    expect(ocrRes.body.requiresOcr).toBe(true);
    expect(ocrRes.body.document).toBeNull();
  });

  it('serves downloadable templates and imports key_facts from CSV', async () => {
    const mdTpl = await adminAgent.get('/api/v1/admin/templates/document.md');
    expect(mdTpl.status).toBe(200);
    expect(mdTpl.text).toContain('doc_id:');

    const csvTpl = await adminAgent.get('/api/v1/admin/templates/manifest.csv');
    expect(csvTpl.status).toBe(200);
    expect(csvTpl.text).toContain('archivo,doc_code,titulo');

    const csvContent = Buffer.from(
      'doc_code,tema,etiqueta,valor,vigencia_desde,vigencia_hasta\n' +
        `,matrícula prueba ${RUN_ID},fecha límite,2026-03-15,2026-02-01,\n`,
      'utf8',
    );
    const importRes = await adminAgent
      .post('/api/v1/admin/key-facts/import')
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', csvContent, 'key_facts.csv');
    expect(importRes.status).toBe(201);
    expect(importRes.body.importedCount).toBe(1);
    createdKeyFactIds.push(importRes.body.keyFacts[0].id);
  });
});
