import { Router } from 'express';
import { validate } from '../../shared/http/middlewares/validate.js';
import { loginBodySchema } from './auth.schemas.js';

/**
 * Defines HTTP routes for authentication (`/auth/*`).
 * Public signup is intentionally absent.
 * @param {{
 *   authController: ReturnType<import('./auth.controller.js').createAuthController>,
 *   authGuard: import('express').RequestHandler
 * }} deps
 * @returns {import('express').Router}
 */
export function createAuthRouter({ authController, authGuard }) {
  const router = Router();

  router.post('/auth/login', validate({ body: loginBodySchema }), authController.login);
  router.post('/auth/refresh', authController.refresh);
  router.post('/auth/logout', authController.logout);
  router.get('/auth/me', authGuard, authController.getMe);

  return router;
}
