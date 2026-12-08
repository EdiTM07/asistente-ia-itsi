import { Router } from 'express';
import { validate } from '../../shared/http/middlewares/validate.js';
import { chatBodySchema, ratingBodySchema, ratingParamsSchema } from './chat.schemas.js';

/**
 * Defines public routes for chat and message ratings.
 * @param {{
 *   chatController: ReturnType<import('./chat.controller.js').createChatController>,
 *   chatRateLimiterMiddleware: import('express').RequestHandler
 * }} deps
 * @returns {import('express').Router}
 */
export function createChatRouter({ chatController, chatRateLimiterMiddleware }) {
  const router = Router();

  router.post(
    '/chat',
    chatRateLimiterMiddleware,
    validate({ body: chatBodySchema }),
    chatController.ask,
  );
  router.post(
    '/chat/:messageId/rating',
    validate({ params: ratingParamsSchema, body: ratingBodySchema }),
    chatController.rate,
  );

  return router;
}
