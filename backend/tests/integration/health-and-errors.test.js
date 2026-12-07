import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import { z } from 'zod';
import { loadEnv } from '../../src/config/env.js';
import { createContainer } from '../../src/container.js';
import { createApp } from '../../src/app.js';
import { createLogger } from '../../src/infrastructure/logger/logger.js';
import { requestIdMiddleware } from '../../src/shared/http/middlewares/request-id.js';
import { validate } from '../../src/shared/http/middlewares/validate.js';
import { createErrorHandler } from '../../src/shared/http/middlewares/error-handler.js';

const TEST_ENV = loadEnv({
  NODE_ENV: 'test',
  PORT: '3000',
  APP_PUBLIC_URL: 'http://localhost:5173',
  CORS_ALLOWED_ORIGINS: 'http://localhost:5173',
  SUPABASE_URL: 'http://127.0.0.1:54321',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
  SUPABASE_SECRET_KEY: 'sb_secret_test',
  DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:54322/postgres',
});

describe('HTTP health and error handler integration', () => {
  it('returns 200 and x-request-id on GET /api/v1/health', async () => {
    const mockDb = {
      query: vi.fn().mockResolvedValue({ rows: [{ ok: 1 }] }),
      end: vi.fn(),
    };
    const app = createApp(createContainer({ env: TEST_ENV, db: mockDb }));

    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', db: 'ok' });
    expect(res.headers['x-request-id']).toBeTruthy();
  });

  it('returns 503 in standard error format when database fails', async () => {
    const mockDb = {
      query: vi.fn().mockRejectedValue(new Error('db down')),
      end: vi.fn(),
    };
    const app = createApp(createContainer({ env: TEST_ENV, db: mockDb }));

    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      error: {
        code: 'UPSTREAM_UNAVAILABLE',
        message: 'La base de datos no se encuentra disponible.',
        requestId: res.headers['x-request-id'],
      },
    });
  });

  it('returns 404 in standard error format for unknown routes', async () => {
    const mockDb = { query: vi.fn(), end: vi.fn() };
    const app = createApp(createContainer({ env: TEST_ENV, db: mockDb }));

    const res = await request(app).get('/api/v1/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(res.body.error.requestId).toBe(res.headers['x-request-id']);
  });

  it('returns 400 with field details on Zod validation errors and malformed JSON', async () => {
    const logger = createLogger({ nodeEnv: 'test' });
    const app = express();
    app.use(requestIdMiddleware);
    app.use(express.json());
    app.post(
      '/test',
      validate({
        body: z.object({
          question: z
            .string()
            .min(1, 'La pregunta es obligatoria')
            .max(500, 'Máximo 500 caracteres'),
        }),
      }),
      (req, res) => res.status(200).json(req.validated.body),
    );
    app.get('/boom', () => {
      throw new Error('sensitive internal detail');
    });
    app.use(createErrorHandler(logger));

    const validationRes = await request(app).post('/test').send({ question: '' });
    expect(validationRes.status).toBe(400);
    expect(validationRes.body.error).toMatchObject({
      code: 'VALIDATION_ERROR',
      details: [{ field: 'question', issue: 'La pregunta es obligatoria' }],
      requestId: validationRes.headers['x-request-id'],
    });

    const malformedRes = await request(app)
      .post('/test')
      .set('Content-Type', 'application/json')
      .send('{"broken":');
    expect(malformedRes.status).toBe(400);
    expect(malformedRes.body.error.code).toBe('VALIDATION_ERROR');

    const internalRes = await request(app).get('/boom');
    expect(internalRes.status).toBe(500);
    expect(internalRes.body.error).toEqual({
      code: 'INTERNAL',
      message: 'Ocurrió un error interno en el servidor.',
      requestId: internalRes.headers['x-request-id'],
    });
  });
});
