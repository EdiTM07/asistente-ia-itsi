import { NotFoundError } from '../../../core/errors/index.js';

/**
 * Catch-all middleware for unmatched routes.
 * @param {import('express').Request} _req
 * @param {import('express').Response} _res
 * @param {import('express').NextFunction} next
 */
export function notFoundMiddleware(_req, _res, next) {
  next(new NotFoundError('La ruta solicitada no existe.'));
}
