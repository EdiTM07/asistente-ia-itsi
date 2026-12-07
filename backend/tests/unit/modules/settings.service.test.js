import { describe, it, expect, vi } from 'vitest';
import { createSettingsService } from '../../../src/modules/settings/settings.service.js';
import { ValidationError } from '../../../src/core/errors/index.js';

describe('settings.service', () => {
  function buildService() {
    const store = {};
    const settingsRepository = {
      seedMissingDefaults: vi.fn(async (defaults) => {
        for (const [k, v] of Object.entries(defaults)) {
          if (!(k in store)) {
            store[k] = v;
          }
        }
      }),
      findAll: vi.fn(async () => ({ ...store })),
      upsertMany: vi.fn(async (entries) => {
        Object.assign(store, entries);
      }),
    };
    const suggestedQuestionsService = {
      listActive: vi.fn().mockResolvedValue([{ id: 'q-1', text: '¿Requisitos?', position: 1 }]),
    };
    const llmProvider = {
      generateJson: vi.fn().mockResolvedValue({
        json: { ok: true, message: 'listo' },
        model: 'gemini-2.5-flash-lite',
        usedFallback: false,
      }),
    };
    const embeddingProvider = {
      modelName: 'gemini-embedding-001',
      dimensions: 768,
      embed: vi.fn().mockResolvedValue([new Array(768).fill(0.1)]),
    };
    const auditService = { record: vi.fn().mockResolvedValue(undefined) };

    const service = createSettingsService({
      settingsRepository,
      suggestedQuestionsService,
      llmProvider,
      embeddingProvider,
      auditService,
    });

    return { service, settingsRepository, auditService, llmProvider, embeddingProvider };
  }

  it('caches getAll and invalidates cache on update', async () => {
    const { service, settingsRepository, auditService } = buildService();

    const first = await service.getAll();
    const second = await service.getAll();
    expect(first.similarity_threshold).toBe(0.55);
    expect(second.similarity_threshold).toBe(0.55);
    expect(settingsRepository.findAll).toHaveBeenCalledTimes(1);

    const updated = await service.update({ similarity_threshold: 0.6 }, 'admin-1');
    expect(updated.similarity_threshold).toBe(0.6);
    expect(settingsRepository.findAll).toHaveBeenCalledTimes(2);
    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'settings.update', userId: 'admin-1' }),
    );
  });

  it('rejects similarity_high lower than similarity_threshold', async () => {
    const { service } = buildService();
    await expect(
      service.update({ similarity_threshold: 0.8, similarity_high: 0.6 }, 'admin-1'),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('tests both embedding and LLM providers in testAiConnection', async () => {
    const { service, llmProvider, embeddingProvider } = buildService();
    const res = await service.testAiConnection();

    expect(res).toMatchObject({
      ok: true,
      chatModel: 'gemini-2.5-flash-lite',
      usedFallback: false,
      embedModel: 'gemini-embedding-001',
      dimensions: 768,
    });
    expect(embeddingProvider.embed).toHaveBeenCalledTimes(1);
    expect(llmProvider.generateJson).toHaveBeenCalledTimes(1);
  });
});
