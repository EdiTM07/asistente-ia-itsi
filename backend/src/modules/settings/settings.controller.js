import { sendOk } from '../../shared/http/responses.js';

/**
 * Creates HTTP handlers for settings and public configuration.
 * @param {{ settingsService: ReturnType<import('./settings.service.js').createSettingsService> }} deps
 */
export function createSettingsController({ settingsService, testWebhook, aiInfo = null }) {
  return {
    async getPublicConfig(_req, res, next) {
      try {
        const config = await settingsService.getPublicConfig();
        return sendOk(res, config);
      } catch (err) {
        return next(err);
      }
    },

    async getSettings(_req, res, next) {
      try {
        const settings = await settingsService.getAll();
        return sendOk(res, { settings, aiInfo });
      } catch (err) {
        return next(err);
      }
    },

    async updateSettings(req, res, next) {
      try {
        const settings = await settingsService.update(req.validated.body, req.user.id);
        return sendOk(res, { settings });
      } catch (err) {
        return next(err);
      }
    },

    async testAi(_req, res, next) {
      try {
        const result = await settingsService.testAiConnection();
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },

    async testWebhook(_req, res, next) {
      try {
        const result = await testWebhook();
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },
  };
}
