import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { loadEnv } from '../../src/config/env.js';
import { createContainer } from '../../src/container.js';
import { createApp } from '../../src/app.js';
import { loadLocalSupabaseTestEnv } from '../fixtures/local-env.js';

const localEnv = loadLocalSupabaseTestEnv();
const RUN_ID = Date.now();

function unitVec(axis) {
  const vec = new Array(768).fill(0);
  vec[axis] = 1;
  return vec;
}

describe('chat RAG and rating integration (local Supabase)', () => {
  let container;
  let app;
  let docId;
  let chunkId;
  let llmSpy;
  const sessionId = randomUUID();
  const uncoveredSessionId = randomUUID();

  beforeAll(async () => {
    const env = loadEnv({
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
    });

    const embeddingProvider = {
      dimensions: 768,
      modelName: 'test-rag-768',
      embed: vi.fn(async (texts) =>
        texts.map((t) => (t.toLowerCase().includes('matrícula') ? unitVec(700) : unitVec(701))),
      ),
    };

    llmSpy = vi.fn(async () => ({
      json: {
        answer: 'Para la matrícula ordinaria debes presentar cédula y título de bachiller.',
        sourceIds: [chunkId],
        confidence: 'alta',
        requiresHuman: false,
        suggestedArea: 'Secretaría',
        outOfScope: false,
      },
      model: 'gemini-2.5-flash-lite',
      usedFallback: false,
      usage: { tokensIn: 90, tokensOut: 30 },
    }));

    container = createContainer({
      env,
      embeddingProvider,
      llmProvider: { generateJson: llmSpy },
    });
    app = createApp(container);

    // Seed a single vigente document + chunk on axis 0
    const docRes = await container.db.query(
      `INSERT INTO itsi.documents (doc_code, title, doc_type, version, status, valid_from, file_hash, is_sample)
       VALUES ($1, 'Instructivo Matrícula RAG', 'instructivo', '2026-01', 'vigente', '2026-01-01', 'rag-hash', true)
       RETURNING id`,
      [`RAG-${RUN_ID}`],
    );
    docId = docRes.rows[0].id;

    const vecLiteral = `[${unitVec(700).join(',')}]`;
    const chunkRes = await container.db.query(
      `INSERT INTO itsi.chunks (document_id, section, position, content, tokens, embedding, embed_model)
       VALUES ($1, 'Requisitos', 1, '[Instructivo Matrícula RAG] > [Requisitos]\nPresentar cédula y título de bachiller.', 20, $2::extensions.vector(768), 'test-rag-768')
       RETURNING id`,
      [docId, vecLiteral],
    );
    chunkId = chunkRes.rows[0].id;
  });

  afterAll(async () => {
    await container.db.query(`DELETE FROM itsi.conversations WHERE session_id = ANY($1::text[])`, [
      [sessionId, uncoveredSessionId],
    ]);
    if (docId) {
      await container.db.query(`DELETE FROM itsi.documents WHERE id = $1`, [docId]);
    }
    await container.close();
  });

  it('answers a covered question with verified sources, masks PII in DB, and saves rating', async () => {
    const res = await request(app).post('/api/v1/chat').send({
      sessionId,
      question: 'Soy 1002345678 (ana@itsi.edu.ec), ¿requisitos de matrícula ordinaria?',
      channel: 'web',
    });

    expect(res.status).toBe(200);
    expect(res.body.confidence).toBe('alta');
    expect(res.body.requiresHuman).toBe(false);
    expect(res.body.sources).toHaveLength(1);
    expect(res.body.sources[0].chunkId).toBe(chunkId);

    // Verify stored user message has masked PII
    const msgRes = await container.db.query(
      `SELECT m.content FROM itsi.messages m
       JOIN itsi.conversations c ON c.id = m.conversation_id
       WHERE c.session_id = $1 AND m.role = 'user'
       ORDER BY m.created_at DESC LIMIT 1`,
      [sessionId],
    );
    expect(msgRes.rows[0].content).toContain('[cédula oculta]');
    expect(msgRes.rows[0].content).toContain('[correo oculto]');
    expect(msgRes.rows[0].content).not.toContain('1002345678');

    // Rate assistant message
    const rateRes = await request(app)
      .post(`/api/v1/chat/${res.body.messageId}/rating`)
      .send({ rating: 1 });
    expect(rateRes.status).toBe(200);
    expect(rateRes.body).toEqual({ ok: true });
  });

  it('abstains WITHOUT calling the LLM when no chunk exceeds similarity threshold', async () => {
    llmSpy.mockClear();

    const res = await request(app).post('/api/v1/chat').send({
      sessionId: uncoveredSessionId,
      question: '¿Puedo pagar en bitcoins?',
      channel: 'embed',
    });

    expect(res.status).toBe(200);
    expect(llmSpy).not.toHaveBeenCalled();
    expect(res.body.answer).toBe('No encontré esa información en los documentos oficiales.');
    expect(res.body.confidence).toBe('baja');
    expect(res.body.requiresHuman).toBe(true);
    expect(res.body.sources).toEqual([]);
  });
});
