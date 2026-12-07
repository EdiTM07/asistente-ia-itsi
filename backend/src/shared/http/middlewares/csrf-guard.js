import { ForbiddenError } from '../../../core/errors/index.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF protection middleware for cookie-authenticated administrative routes.
 * Requires the custom `X-Requested-With` header on state-changing requests.
 * @param {import('express').Request} req
 * @param {import('express').Response} _res
 * @param {import('express').NextFunction} next
 */
export function csrfGuard(req, _res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }
  const headerValue = req.get('x-requested-with');
  if (!headerValue || !headerValue.trim()) {
    return next(
      new ForbiddenError('Solicitud rechazada por protección CSRF (encabezado requerido ausente).'),
    );
  }
  return next();
}
