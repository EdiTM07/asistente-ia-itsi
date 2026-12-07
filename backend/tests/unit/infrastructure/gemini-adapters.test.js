import { describe, it, expect, vi } from 'vitest';
import { createGeminiLlmAdapter } from '../../../src/infrastructure/ai/gemini-llm.adapter.js';
import {
  createGeminiEmbeddingAdapter,
  validateAndNormalizeVector,
} from '../../../src/infrastructure/ai/gemini-embedding.adapter.js';
import { UpstreamError } from '../../../src/core/errors/index.js';

describe('gemini-llm.adapter', () => {
  it('retries 429/503 on primary model and falls back to secondary model', async () => {
    const generateContent = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error('429'), { status: 429 }))
      .mockRejectedValueOnce(Object.assign(new Error('503'), { status: 503 }))
      .mockRejectedValueOnce(Object.assign(new Error('503 again'), { status: 503 }))
      .mockResolvedValueOnce({
        text: JSON.stringify({ ok: true, message: 'conectado' }),
        usageMetadata: { promptTokenCount: 12, candidatesTokenCount: 8 },
      });

    const adapter = createGeminiLlmAdapter({
      client: { models: { generateContent } },
      primaryModel: 'gemini-2.5-flash-lite',
      fallbackModel: 'gemini-2.5-flash',
      retryOptions: { retries: 2, baseDelayMs: 1, sleep: async () => {} },
    });

    const result = await adapter.generateJson({
      systemPrompt: 'sys',
      userPrompt: 'usr',
      temperature: 0.2,
      jsonSchema: { type: 'object' },
    });

    expect(result).toEqual({
      json: { ok: true, message: 'conectado' },
      model: 'gemini-2.5-flash',
      usedFallback: true,
      usage: { tokensIn: 12, tokensOut: 8 },
    });
    expect(generateContent).toHaveBeenCalledTimes(4);
  });

  it('throws UpstreamError with a clear message when API key/client is missing', async () => {
    const adapter = createGeminiLlmAdapter({
      client: null,
      primaryModel: 'gemini-2.5-flash-lite',
    });

    await expect(
      adapter.generateJson({
        systemPrompt: 'sys',
        userPrompt: 'usr',
        temperature: 0.2,
        jsonSchema: {},
      }),
    ).rejects.toThrow(/GEMINI_API_KEY/);
  });
});

describe('gemini-embedding.adapter', () => {
  it('normalizes valid 768-dimension vectors to unit L2 norm', async () => {
    const rawVector = Array.from({ length: 768 }, (_, i) => (i === 0 ? 3 : i === 1 ? 4 : 0));
    const embedContent = vi.fn().mockResolvedValue({
      embeddings: [{ values: rawVector }],
    });

    const adapter = createGeminiEmbeddingAdapter({
      client: { models: { embedContent } },
      modelName: 'gemini-embedding-001',
      dimensions: 768,
      retryOptions: { retries: 1, baseDelayMs: 1, sleep: async () => {} },
    });

    const vectors = await adapter.embed(['hola'], { taskType: 'RETRIEVAL_QUERY' });

    expect(vectors).toHaveLength(1);
    expect(vectors[0]).toHaveLength(768);
    expect(vectors[0][0]).toBeCloseTo(0.6, 5);
    expect(vectors[0][1]).toBeCloseTo(0.8, 5);
    const norm = Math.sqrt(vectors[0].reduce((acc, v) => acc + v * v, 0));
    expect(norm).toBeCloseTo(1.0, 5);
  });

  it('rejects vectors that do not have exactly 768 dimensions', async () => {
    const wrongVector = Array.from({ length: 512 }, () => 0.1);
    const embedContent = vi.fn().mockResolvedValue({
      embeddings: [{ values: wrongVector }],
    });

    const adapter = createGeminiEmbeddingAdapter({
      client: { models: { embedContent } },
      modelName: 'gemini-embedding-001',
      dimensions: 768,
    });

    await expect(adapter.embed(['hola'], { taskType: 'RETRIEVAL_DOCUMENT' })).rejects.toThrow(
      /se esperaban 768 valores y se recibieron 512/,
    );
  });

  it('rejects zero-norm vectors and non-finite numbers', () => {
    expect(() => validateAndNormalizeVector(new Array(768).fill(0), 768)).toThrow(UpstreamError);
    const bad = new Array(768).fill(1);
    bad[10] = Number.NaN;
    expect(() => validateAndNormalizeVector(bad, 768)).toThrow(UpstreamError);
  });
});
