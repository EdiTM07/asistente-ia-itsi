import { Router } from 'express';
import { validate } from '../../shared/http/middlewares/validate.js';
import {
  createQuestionBodySchema,
  questionIdParamsSchema,
  updateQuestionBodySchema,
} from './suggested-question.schemas.js';

/**
 * Defines admin routes for suggested questions (`/admin/suggested-questions`).
 * @param {{ suggestedQuestionController: ReturnType<import('./suggested-question.controller.js').createSuggestedQuestionController>, adminMiddlewares: import('express').RequestHandler[] }} deps
 * @returns {import('express').Router}
 */
export function createSuggestedQuestionRouter({ suggestedQuestionController, adminMiddlewares }) {
  const router = Router();

  router.get('/admin/suggested-questions', ...adminMiddlewares, suggestedQuestionController.list);
  router.post(
    '/admin/suggested-questions',
    ...adminMiddlewares,
    validate({ body: createQuestionBodySchema }),
    suggestedQuestionController.create,
  );
  router.patch(
    '/admin/suggested-questions/:id',
    ...adminMiddlewares,
    validate({ params: questionIdParamsSchema, body: updateQuestionBodySchema }),
    suggestedQuestionController.update,
  );
  router.delete(
    '/admin/suggested-questions/:id',
    ...adminMiddlewares,
    validate({ params: questionIdParamsSchema }),
    suggestedQuestionController.remove,
  );

  return router;
}
