import { createChatRepository } from './chat.repository.js';
import { createChatService } from './chat.service.js';
import { createChatController } from './chat.controller.js';
import { createChatRouter } from './chat.routes.js';

/**
 * Public factory for the `chat` module.
 * @param {{
 *   db: import('pg').Pool,
 *   retrievalService: ReturnType<import('../retrieval/index.js').createRetrievalModule>['service'],
 *   llmProvider: import('../../core/ports/llm-provider.port.js').LlmProvider,
 *   settingsService: { getAll: () => Promise<Record<string, unknown>> },
 *   chatRateLimiterMiddleware: import('express').RequestHandler,
 *   logger: import('pino').Logger
 * }} deps
 */
export function createChatModule({
  db,
  retrievalService,
  llmProvider,
  settingsService,
  chatRateLimiterMiddleware,
  logger,
}) {
  const chatRepository = createChatRepository({ db });
  const service = createChatService({
    chatRepository,
    retrievalService,
    llmProvider,
    settingsService,
    logger,
  });
  const controller = createChatController({ chatService: service });
  const router = createChatRouter({ chatController: controller, chatRateLimiterMiddleware });

  return { router, service };
}
