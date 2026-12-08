import { Router } from 'express';
import { validate } from '../../shared/http/middlewares/validate.js';
import { updateSettingsBodySchema } from './settings.schemas.js';

/**
 * Defines public config and admin settings routes.
 * @param {{ settingsController: ReturnType<import('./settings.controller.js').createSettingsController>, adminMiddlewares: import('express').RequestHandler[] }} deps
 * @returns {import('express').Router}
 */
export function createSettingsRouter({ settingsController, adminMiddlewares }) {
  const router = Router();

  router.get('/public/config', settingsController.getPublicConfig);
  router.get('/admin/settings', ...adminMiddlewares, settingsController.getSettings);
  router.put(
    '/admin/settings',
    ...adminMiddlewares,
    validate({ body: updateSettingsBodySchema }),
    settingsController.updateSettings,
  );
  router.post('/admin/settings/test-ai', ...adminMiddlewares, settingsController.testAi);
  router.post('/admin/settings/test-webhook', ...adminMiddlewares, settingsController.testWebhook);

  return router;
}
