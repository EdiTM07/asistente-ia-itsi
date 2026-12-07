import { sendOk } from '../../shared/http/responses.js';

/**
 * Creates HTTP handlers for the system module.
 * @param {{ systemService: ReturnType<import('./system.service.js').createSystemService> }} deps
 */
export function createSystemController({ systemService }) {
  return {
    /**
     * @param {import('express').Request} _req
     * @param {import('express').Response} res
     * @param {import('express').NextFunction} next
     */
    async getHealth(_req, res, next) {
      try {
        const result = await systemService.getHealth();
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },

    /**
     * @param {import('express').Request} _req
     * @param {import('express').Response} res
     * @param {import('express').NextFunction} next
     */
    async verifySystem(_req, res, next) {
      try {
        const result = await systemService.verifySystem();
        return sendOk(res, result);
      } catch (err) {
        return next(err);
      }
    },
  };
}
