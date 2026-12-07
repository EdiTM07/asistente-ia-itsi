import { createSuggestedQuestionRepository } from './suggested-question.repository.js';
import { createSuggestedQuestionService } from './suggested-question.service.js';
import { createSuggestedQuestionController } from './suggested-question.controller.js';
import { createSuggestedQuestionRouter } from './suggested-question.routes.js';

/**
 * Public factory for the `suggested-questions` module.
 * @param {{ db: import('pg').Pool, auditService: { record: (entry: object) => Promise<void> }, adminMiddlewares?: import('express').RequestHandler[] }} deps
 */
export function createSuggestedQuestionsModule({ db, auditService, adminMiddlewares = [] }) {
  const suggestedQuestionRepository = createSuggestedQuestionRepository({ db });
  const service = createSuggestedQuestionService({ suggestedQuestionRepository, auditService });
  const controller = createSuggestedQuestionController({ suggestedQuestionService: service });
  const router = createSuggestedQuestionRouter({
    suggestedQuestionController: controller,
    adminMiddlewares,
  });

  return { router, service };
}
