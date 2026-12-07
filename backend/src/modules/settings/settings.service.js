import { ValidationError } from '../../core/errors/index.js';
import { DEFAULT_SETTINGS } from './settings.defaults.js';

const CACHE_TTL_MS = 30_000;

const TEST_AI_SCHEMA = {
  type: 'object',
  properties: {
    ok: { type: 'boolean' },
    message: { type: 'string' },
  },
  required: ['ok', 'message'],
};

/**
 * Creates the settings service with short-lived caching, default seeding, public config, and AI test.
 * @param {{
 *   settingsRepository: ReturnType<import('./settings.repository.js').createSettingsRepository>,
 *   suggestedQuestionsService: { listActive: () => Promise<Array<{ id: string, text: string, position: number }>> },
 *   llmProvider: import('../../core/ports/llm-provider.port.js').LlmProvider,
 *   embeddingProvider: import('../../core/ports/embedding-provider.port.js').EmbeddingProvider,
 *   auditService: { record: (entry: object) => Promise<void> },
 *   cacheTtlMs?: number
 * }} deps
 */
export function createSettingsService({
  settingsRepository,
  suggestedQuestionsService,
  llmProvider,
  embeddingProvider,
  auditService,
  cacheTtlMs = CACHE_TTL_MS,
}) {
  /** @type {{ data: Record<string, unknown>, expiresAt: number } | null} */
  let cache = null;
  let defaultsSeeded = false;

  async function ensureDefaultsSeeded() {
    if (defaultsSeeded) {
      return;
    }
    await settingsRepository.seedMissingDefaults(DEFAULT_SETTINGS);
    defaultsSeeded = true;
  }

  return {
    /**
     * Returns all settings merged with defaults (cached for `cacheTtlMs`).
     * @returns {Promise<Record<string, unknown>>}
     */
    async getAll() {
      if (cache && cache.expiresAt > Date.now()) {
        return { ...cache.data };
      }
      await ensureDefaultsSeeded();
      const stored = await settingsRepository.findAll();
      const merged = { ...DEFAULT_SETTINGS, ...stored };
      cache = { data: merged, expiresAt: Date.now() + cacheTtlMs };
      return { ...merged };
    },

    /**
     * Returns a single setting value by key.
     * @param {string} key
     * @returns {Promise<unknown>}
     */
    async get(key) {
      const all = await this.getAll();
      return all[key];
    },

    /**
     * Updates one or more settings, invalidates cache, and records an audit entry.
     * @param {Record<string, unknown>} partial
     * @param {string | null} actorId
     * @returns {Promise<Record<string, unknown>>}
     */
    async update(partial, actorId) {
      const current = await this.getAll();
      const nextThreshold =
        partial.similarity_threshold !== undefined
          ? Number(partial.similarity_threshold)
          : Number(current.similarity_threshold);
      const nextHigh =
        partial.similarity_high !== undefined
          ? Number(partial.similarity_high)
          : Number(current.similarity_high);

      if (nextHigh < nextThreshold) {
        throw new ValidationError(
          'El umbral de confianza alta debe ser mayor o igual al umbral mínimo de similitud.',
          [
            {
              field: 'similarity_high',
              issue: 'Debe ser mayor o igual a similarity_threshold',
            },
          ],
        );
      }

      await settingsRepository.upsertMany(partial, actorId);
      cache = null;

      await auditService.record({
        userId: actorId,
        action: 'settings.update',
        entity: 'app_settings',
        detail: { keys: Object.keys(partial) },
      });

      return this.getAll();
    },

    /**
     * Returns public configuration for the chat UI (`GET /public/config`).
     */
    async getPublicConfig() {
      const [settings, suggestedQuestions] = await Promise.all([
        this.getAll(),
        suggestedQuestionsService.listActive(),
      ]);

      return {
        welcomeMessage: settings.welcome_message,
        legalNotice: settings.legal_notice,
        consentText: settings.consent_text,
        suggestedQuestions: suggestedQuestions.map((q) => ({ id: q.id, text: q.text })),
        showDemoNotice: Boolean(settings.show_demo_notice),
        maxQuestionChars: Number(settings.max_question_chars),
      };
    },

    /**
     * Tests both EmbeddingProvider and LlmProvider connectivity.
     */
    async testAiConnection() {
      const startedAt = Date.now();
      const vectors = await embeddingProvider.embed(['Prueba de conexión con la IA del ITSI'], {
        taskType: 'RETRIEVAL_QUERY',
      });

      const llmRes = await llmProvider.generateJson({
        systemPrompt: 'Responde únicamente con el JSON solicitado.',
        userPrompt: 'Confirma conectividad devolviendo ok=true y un mensaje breve en español.',
        temperature: 0,
        jsonSchema: TEST_AI_SCHEMA,
      });

      return {
        ok: true,
        chatModel: llmRes.model,
        usedFallback: Boolean(llmRes.usedFallback),
        embedModel: embeddingProvider.modelName,
        dimensions: vectors[0]?.length ?? embeddingProvider.dimensions,
        responseMs: Date.now() - startedAt,
      };
    },

    /**
     * Clears the in-memory cache (for tests or external updates).
     */
    clearCache() {
      cache = null;
    },
  };
}
