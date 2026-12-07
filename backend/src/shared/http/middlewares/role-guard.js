import { ForbiddenError, UnauthenticatedError } from '../../../core/errors/index.js';

/**
 * Express middleware factory that restricts access to specific roles (`admin`, `staff`).
 * Must be placed after `authGuard`.
 * @param {...('admin'|'staff')} allowedRoles
 * @returns {import('express').RequestHandler}
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new UnauthenticatedError());
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ForbiddenError('No tiene permisos suficientes para acceder a este recurso.'));
    }
    return next();
  };
}
