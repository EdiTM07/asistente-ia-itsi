import { createSettingsRepository } from './settings.repository.js';
import { createSettingsService } from './settings.service.js';
import { createSettingsController } from './settings.controller.js';
import { createSettingsRouter } from './settings.routes.js';

/**
 * Public factory for the `settings` module.
 * @param {{
 *   db: import('pg').Pool,
 *   suggestedQuestionsService: ReturnType<import('../suggested-questions/index.js').createSuggestedQuestionsModule>['service'],
 *   llmProvider: import('../../core/ports/llm-provider.port.js').LlmProvider,
 *   embeddingProvider: import('../../core/ports/embedding-provider.port.js').EmbeddingProvider,
 *   auditService: { record: (entry: object) => Promise<void> },
 *   adminMiddlewares?: import('express').RequestHandler[]
 * }} deps
 */
export function createSettingsModule({
  db,
  suggestedQuestionsService,
  llmProvider,
  embeddingProvider,
  auditService,
  adminMiddlewares = [],
  testWebhook = async () => ({ ok: false, error: 'Servicio de notificaciones no configurado.' }),
  aiInfo = null,
}) {
  const settingsRepository = createSettingsRepository({ db });
  const service = createSettingsService({
    settingsRepository,
    suggestedQuestionsService,
    llmProvider,
    embeddingProvider,
    auditService,
  });
  const controller = createSettingsController({ settingsService: service, testWebhook, aiInfo });
  const router = createSettingsRouter({ settingsController: controller, adminMiddlewares });

  return { router, service };
}
