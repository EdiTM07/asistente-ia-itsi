import { sendOk } from '../../shared/http/responses.js';

/**
 * Creates HTTP handlers for the system module.
 * @param {{ systemService: ReturnType<import('./system.service.js').createSystemService> }} deps
 */
export function createSystemController({ systemService }) {
  return {
    async getHealth(_req, res, next) {
      try {
        const result = await systemService.getHealth();
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },

    async verifySystem(_req, res, next) {
      try {
        const result = await systemService.verifySystem();
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },

    async loadSampleData(req, res, next) {
      try {
        const result = await systemService.loadSampleData(req.user.id);
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },

    async clearSampleData(req, res, next) {
      try {
        const result = await systemService.clearSampleData(req.user.id);
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },
  };
}
